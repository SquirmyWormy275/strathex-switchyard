import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFile, link, mkdtemp, readFile, rm, stat, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { defaultControlPlaneStorePath, ProtectedJsonStore, StoreBusyError, StoreIntegrityError, type JournalAuthenticator } from "../src/store.ts";
import { ReceiptLedger } from "../src/receipts.ts";

async function withStore(run: (store: ProtectedJsonStore, directory: string) => Promise<void>): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), "sxsy-b122-control-plane-test-"));
  try {
    await run(new ProtectedJsonStore({ filePath: join(directory, "protected-audit.jsonl") }), directory);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test("the default protected store location is outside the current repository", () => {
  const defaultPath = defaultControlPlaneStorePath({ LOCALAPPDATA: join(tmpdir(), "b122-store") });
  assert.notEqual(defaultPath.startsWith(process.cwd()), true);
  assert.match(defaultPath, /switchyard/i);
});

// Run a different Node process with its own store instance. No shell, host
// credentials, production store or companion service is involved.
function separateWriter(filePath: string, mode: "interrupt" | "contend") {
  const child = spawnSync(process.execPath, ["--experimental-transform-types", "--input-type=module", "-", filePath, mode], {
    env: {}, timeout: 15_000, encoding: "utf8",
    input: `
      import { ProtectedJsonStore, StoreBusyError } from ${JSON.stringify(new URL("../src/store.ts", import.meta.url).href)};
      const store = new ProtectedJsonStore({ filePath: process.argv[2], lockTimeoutMs: 80 });
      try {
        await store.transaction(async (tx) => {
          await tx.append("test.child", { effect: "staged" });
          if (process.argv[3] === "interrupt") process.exit(73);
        });
      } catch (error) {
        if (error instanceof StoreBusyError) process.exit(74);
        throw error;
      }
    `
  });
  if (child.error) throw child.error;
  assert.equal(child.signal, null, child.stderr);
  return child.status;
}

async function ageMarker(filePath: string) {
  // Advance only the private fixture marker beyond the normal 120 s grace.
  const old = new Date(Date.now() - 180_000);
  await utimes(`${filePath}.lock`, old, old);
}

test("an aged marker cannot displace a live writer or lose an acknowledged append", async () => {
  await withStore(async (store) => {
    await store.append("test.base", {});
    await store.transaction(async (transaction) => {
      await transaction.append("test.parent", {});
      await ageMarker(store.filePath);
      assert.equal(separateWriter(store.filePath, "contend"), 74);
      const contender = new ProtectedJsonStore({ filePath: store.filePath, lockTimeoutMs: 60 });
      await assert.rejects(contender.append("test.other", {}), StoreBusyError);
      // Closing a second local connection must not release the first connection's OS lock.
      assert.equal(separateWriter(store.filePath, "contend"), 74);
    });
    assert.equal(separateWriter(store.filePath, "contend"), 0);
    assert.deepEqual((await store.readEntries()).map(({ kind }) => kind), ["test.base", "test.parent", "test.child"]);
    assert.equal(await store.verifyChain(), true);
  });
});

test("a second handle can wait for a live owner without blocking its event loop", async () => {
  await withStore(async (store) => {
    const contender = new ProtectedJsonStore({ filePath: store.filePath });
    let pending: Promise<unknown> | undefined;
    await store.transaction(async (tx) => {
      await tx.append("test.first", {});
      await ageMarker(store.filePath);
      pending = contender.append("test.second", {});
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
    await pending;
    assert.deepEqual((await store.readEntries()).map(({ kind }) => kind), ["test.first", "test.second"]);
  });
});

test("writer coordination refuses aliased or nonempty guard files without changing them", async () => {
  await withStore(async (store, directory) => {
    const guard = `${store.filePath}.lock.sqlite`;
    const alias = join(directory, "other-file");
    await writeFile(alias, "", { mode: 0o600 });
    await link(alias, guard);
    await assert.rejects(store.append("test.refused", {}), StoreIntegrityError);
    assert.equal((await stat(alias)).nlink, 2);
    await rm(guard);
    await writeFile(guard, "unrelated content");
    await assert.rejects(store.readEntries(), StoreIntegrityError);
    assert.equal(await readFile(guard, "utf8"), "unrelated content");
    await assert.rejects(stat(store.filePath), { code: "ENOENT" });
  });
});

test("an unexpected stale marker is preserved and a failed acquisition releases the OS lock", async () => {
  await withStore(async (store) => {
    const marker = `${store.filePath}.lock`;
    await writeFile(marker, "other owner", { mode: 0o600 });
    await ageMarker(store.filePath);
    await assert.rejects(store.readEntries(), StoreIntegrityError);
    assert.equal(await readFile(marker, "utf8"), "other owner");
    await rm(marker);
    assert.equal(separateWriter(store.filePath, "contend"), 0);
    assert.equal(await store.verifyChain(), true);
  });
});

test("an abrupt writer exit retains the old journal and allows one append after stale-marker recovery", async () => {
  await withStore(async (store) => {
    const base = await store.append("test.base", {});
    const original = await readFile(store.filePath);
    assert.equal(separateWriter(store.filePath, "interrupt"), 73);
    assert.deepEqual(await readFile(store.filePath), original);
    const contender = new ProtectedJsonStore({ filePath: store.filePath, lockTimeoutMs: 60 });
    await assert.rejects(contender.readEntries(), StoreBusyError);
    await ageMarker(store.filePath);
    assert.equal(separateWriter(store.filePath, "contend"), 0);
    const entries = await store.readEntries();
    assert.deepEqual(entries.map(({ kind }) => kind), ["test.base", "test.child"]);
    assert.equal(entries[1]?.previousHash, base.hash);
    assert.equal(await store.verifyChain(), true);
  });
});

test("append-only records are sequence-numbered and hash chained", async () => {
  await withStore(async (store) => {
    const first = await store.append("test.first", { message: "one", nested: { b: 2, a: 1 } });
    const second = await store.append("test.second", { message: "two" });

    assert.equal(first.sequence, 1);
    assert.equal(second.sequence, 2);
    assert.equal(second.previousHash, first.hash);
    assert.equal((await store.readEntries()).length, 2);
    assert.equal(await store.verifyChain(), true);
  });
});

test("a multi-record protected transaction commits all records or none", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "sxsy-b122-atomic-store-"));
  context.after(async () => { await rm(directory, { recursive: true, force: true }); });
  let seals = 0;
  let failSecondSeal = true;
  const authenticator: JournalAuthenticator = {
    provider: "isolated-failing-host-key",
    async seal(hash) {
      seals += 1;
      if (failSecondSeal && seals === 2) throw new Error("simulated second-record seal failure");
      return `isolated-secret:${hash}`;
    },
    async verify(hash, tag) { return tag === `isolated-secret:${hash}`; }
  };
  const path = join(directory, "protected.jsonl");
  const store = new ProtectedJsonStore({ filePath: path, authenticator, requireAuthenticatedProtection: true });

  await assert.rejects(store.transaction(async (transaction) => {
    await transaction.append("test.first", { message: "must roll back" });
    await transaction.append("test.second", { message: "seal fails" });
  }), /authenticator/i);

  assert.deepEqual(await store.readEntries(), []);
  seals = 0;
  failSecondSeal = false;
  await store.transaction(async (transaction) => {
    await transaction.append("test.first", { message: "one" });
    await transaction.append("test.second", { message: "two" });
  });
  const committed = await store.readEntries();
  assert.equal(committed.length, 2);
  assert.equal(committed[1]?.previousHash, committed[0]?.hash);
});

test("tampering with a protected journal fails closed", async () => {
  await withStore(async (store) => {
    await store.append("test.first", { message: "one" });
    await appendFile(store.filePath, '{"not":"a valid chained entry"}\n', "utf8");
    await assert.rejects(store.readEntries(), StoreIntegrityError);
  });
});

test("required host authentication rejects a journal whose chain could otherwise be recomputed", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "sxsy-b122-authenticated-store-"));
  context.after(async () => { await rm(directory, { recursive: true, force: true }); });
  const authenticator: JournalAuthenticator = {
    provider: "isolated-host-key",
    async seal(hash) { return `isolated-secret:${hash}`; },
    async verify(hash, tag) { return tag === `isolated-secret:${hash}`; }
  };
  const path = join(directory, "protected.jsonl");
  const store = new ProtectedJsonStore({ filePath: path, authenticator, requireAuthenticatedProtection: true });
  await store.append("test.authenticated", { value: "one" });
  const raw = await readFile(path, "utf8");
  await writeFile(path, raw.replace("isolated-secret:", "forged:"), "utf8");
  await assert.rejects(new ProtectedJsonStore({ filePath: path, authenticator, requireAuthenticatedProtection: true }).readEntries(), /authenticator/i);
  assert.throws(() => new ProtectedJsonStore({ filePath: join(directory, "missing.jsonl"), requireAuthenticatedProtection: true }), /authenticator/i);
});

test("receipts and audits share the protected chain and invalidation is append-only", async () => {
  await withStore(async (store) => {
    const ledger = new ReceiptLedger(store, {
      clock: () => "2026-08-23T10:00:00.000Z",
      idFactory: (() => {
        let index = 0;
        return () => `id-${++index}`;
      })()
    });

    const receipt = await ledger.issue({
      operationId: "op-1",
      action: "shield.release",
      targetSnapshotId: "snapshot-1",
      authorityId: "authority-1",
      result: "passed",
      completeness: "complete",
      evidenceDigest: "evidence-digest",
      policyVersion: "policy-v1",
      toolVersions: { scanner: "1.0.0" },
      expiresAt: "2026-08-23T11:00:00.000Z"
    });
    const audit = await ledger.audit({
      action: "shield.release",
      status: "completed",
      operationId: "op-1",
      targetSnapshotId: "snapshot-1",
      detail: "Sanitized completion record."
    });

    assert.equal(audit.previousHash, receipt.hash);
    assert.equal(await ledger.isFresh(receipt, "snapshot-1", "2026-08-23T10:30:00.000Z"), true);
    await ledger.invalidate(receipt.id, "snapshot-changed");
    const invalidated = await ledger.get(receipt.id);
    assert.equal(invalidated?.invalidatedBy, "snapshot-changed");
    assert.equal(await ledger.isFresh(invalidated!, "snapshot-1", "2026-08-23T10:30:00.000Z"), false);
    assert.equal(await ledger.verify(), true);
  });
});
