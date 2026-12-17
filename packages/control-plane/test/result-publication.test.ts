import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { DurableOperationCoordinator, OperationSagaStore } from "../src/operations.ts";
import { ReceiptLedger } from "../src/receipts.ts";
import { ProtectedJsonStore, type JournalAuthenticator } from "../src/store.ts";

const result = {
  action: "pr_upsert", targetSnapshotId: "snapshot-1", status: "completed",
  summary: "Isolated broker observed the reviewed revision.", policyVersion: "policy-1",
  evidenceDigest: "digest-1", toolVersions: { fixture: "1" }
} as const;

function fixtureAuthenticator(provider: string): JournalAuthenticator {
  return {
    provider,
    async seal(hash) { return `fixture:${hash}`; },
    async verify(hash, tag) { return tag === `fixture:${hash}`; }
  };
}

function reopen(filePath: string, authenticator: JournalAuthenticator, clock = () => new Date().toISOString()) {
  const store = new ProtectedJsonStore({ filePath, authenticator, requireAuthenticatedProtection: true });
  const operations = new OperationSagaStore(store, { clock });
  const receipts = new ReceiptLedger(store, { clock });
  return { store, operations, receipts, coordinator: new DurableOperationCoordinator(operations, receipts) };
}

test("concurrent completions publish one result and cached receipts respect later invalidation", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "sxsy-b122-result-race-"));
  context.after(async () => { await rm(directory, { recursive: true, force: true }); });
  const path = join(directory, "operations.jsonl");
  const authenticator = fixtureAuthenticator("isolated-race-test");
  const first = reopen(path, authenticator);
  const second = reopen(path, authenticator);
  const lease = await first.coordinator.claim(result);
  await first.coordinator.markExternalCommitted(lease);
  await Promise.all([first.coordinator.recordResult(lease, result), second.coordinator.recordResult(lease, result)]);
  const issued = await first.receipts.list();
  assert.equal(issued.length, 1);
  assert.equal((await first.receipts.audits()).length, 1);
  assert.equal((await second.operations.get(lease.operationId))?.details.receiptId, issued[0]!.id);
  assert.equal(await second.receipts.isFresh(issued[0]!, result.targetSnapshotId), true);
  await first.receipts.invalidate(issued[0]!.id, "snapshot-changed");
  assert.equal(await second.receipts.isFresh(issued[0]!, result.targetSnapshotId), false);
});

test("a legacy interrupted receipt stays unavailable until exact evidence is committed", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "sxsy-b122-result-prefix-"));
  context.after(async () => { await rm(directory, { recursive: true, force: true }); });
  const path = join(directory, "original.jsonl");
  const authenticator = fixtureAuthenticator("isolated-prefix-test");
  const issuedAt = "2026-12-17T00:00:00.000Z";
  const expiring = { ...result, expiresAt: "2026-12-17T00:01:00.000Z" };
  const first = reopen(path, authenticator, () => issuedAt);
  const lease = await first.coordinator.claim(expiring);
  const { receiptId } = await first.coordinator.recordResult(lease, expiring);
  assert.ok(receiptId);
  const entries = (await readFile(path, "utf8")).trimEnd().split("\n");
  const index = entries.findIndex((line) => JSON.parse(line).kind === "receipt.issued");
  assert.ok(index > 0);
  // Reproduce the valid journal prefixes written by the old three-transaction path.
  for (const count of [1, 2]) {
    const prefix = join(directory, `interrupted-${count}.jsonl`);
    await writeFile(prefix, entries.slice(0, index + count).join("\n") + "\n", { mode: 0o600 });
    const legacy = reopen(prefix, authenticator, () => "2026-12-17T00:02:00.000Z");
    assert.equal(await legacy.store.verifyChain(), true);
    assert.equal(await legacy.receipts.get(receiptId), undefined);
    assert.deepEqual(await legacy.receipts.list(), []);
    await assert.rejects(legacy.coordinator.recordResult(lease, { ...expiring, evidenceDigest: "different" }), /already exists/i);
    assert.deepEqual(await legacy.receipts.list(), []);
    if (count === 2) {
      await assert.rejects(legacy.coordinator.recordResult(lease, { ...expiring, summary: "A different audit." }), /different operation result/i);
      assert.deepEqual(await legacy.receipts.list(), []);
    }
    assert.equal((await legacy.coordinator.recordResult(lease, expiring)).receiptId, receiptId);
    const recovered = await legacy.receipts.get(receiptId);
    assert.ok(recovered);
    assert.equal(recovered.createdAt, issuedAt);
    assert.equal(recovered.expiresAt, expiring.expiresAt);
    assert.equal(await legacy.receipts.isFresh(recovered, result.targetSnapshotId), false);
    assert.equal((await legacy.receipts.list()).length, 1);
    assert.equal((await legacy.receipts.audits()).length, 1);
    assert.equal((await legacy.operations.get(lease.operationId))?.state, "recorded");
    assert.equal(await legacy.store.verifyChain(), true);
  }
});

test("a committed effect with incomplete evidence stays non-passing and cannot be replayed as a success", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "sxsy-b122-result-committed-"));
  context.after(async () => { await rm(directory, { recursive: true, force: true }); });
  const file = join(directory, "operations.jsonl");
  const authenticator = fixtureAuthenticator("isolated-commit-test");
  const first = reopen(file, authenticator);
  const lease = await first.coordinator.claim(result);
  const { receiptId } = await first.coordinator.recordResult(lease, {
    ...result, status: "incomplete", effectDisposition: "committed", summary: "The effect landed but verification was interrupted."
  });
  assert.ok(receiptId);
  const restarted = reopen(file, authenticator);
  const operation = await restarted.operations.get(lease.operationId);
  assert.equal(operation?.state, "recorded");
  assert.equal(operation?.details.noReplay, "true");
  assert.equal(operation?.details.commandStatus, "incomplete");
  const receipt = await restarted.receipts.get(receiptId);
  assert.equal(receipt?.result, "incomplete");
  assert.equal(await restarted.receipts.isFresh(receipt!, result.targetSnapshotId), false);
  const before = await restarted.store.readEntries();
  assert.deepEqual(await restarted.coordinator.recordResult(lease, result), {});
  assert.deepEqual(await restarted.store.readEntries(), before);
  assert.equal(await restarted.store.verifyChain(), true);
});

test("a different journal or conflicting final audit cannot publish a receipt", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "sxsy-b122-result-mismatch-"));
  context.after(async () => { await rm(directory, { recursive: true, force: true }); });
  const authenticator = fixtureAuthenticator("isolated-binding-test");
  const first = reopen(join(directory, "operations.jsonl"), authenticator);
  const other = reopen(join(directory, "unrelated.jsonl"), authenticator);
  const lease = await first.coordinator.claim(result);
  await first.coordinator.markExternalCommitted(lease);
  await assert.rejects(first.operations.recordTerminalResult(lease.operationId, result, other.receipts), /same protected/i);
  assert.deepEqual(await other.store.readEntries(), []);
  await first.receipts.audit({
    id: `audit:${lease.operationId}:completed`, operationId: lease.operationId, action: result.action,
    targetSnapshotId: "a-different-target", status: "completed", detail: "Conflicting legacy observation."
  });
  const before = await first.store.readEntries();
  await assert.rejects(first.coordinator.recordResult(lease, result), /different operation result/i);
  assert.deepEqual(await first.store.readEntries(), before);
  assert.deepEqual(await first.receipts.list(), []);
  assert.equal((await first.operations.get(lease.operationId))?.state, "external_committed");
  assert.equal(await first.store.verifyChain(), true);
});

for (const [index, stage] of ["receipt", "audit", "terminal operation"].entries()) {
  test(`a failed ${stage} seal cannot leave a usable result after restart`, async (context) => {
    const directory = await mkdtemp(join(tmpdir(), "sxsy-b122-result-seal-"));
    context.after(async () => { await rm(directory, { recursive: true, force: true }); });
    let untilFailure = 0;
    const authenticator: JournalAuthenticator = {
      provider: "isolated-fault-injection",
      async seal(hash) {
        if (untilFailure > 0 && --untilFailure === 0) throw new Error("simulated seal failure");
        return `fixture:${hash}`;
      },
      async verify(hash, tag) { return tag === `fixture:${hash}`; }
    };
    const path = join(directory, "operations.jsonl");
    const first = reopen(path, authenticator);
    const parent = await first.coordinator.claim(result);
    await first.coordinator.markExecuting(parent);
    const saga = first.coordinator.childSaga(parent);
    const child = await saga.begin({ action: "fixture.write", idempotencyScope: "one-effect" });
    await saga.markExecuting(child);
    await saga.markExternalCommitted(child);
    await saga.settle(child, "completed");
    await first.coordinator.markExternalCommitted(parent);
    const before = await first.store.readEntries();

    untilFailure = index + 1;
    await assert.rejects(first.coordinator.recordResult(parent, result), /authenticator/i);
    const restarted = reopen(path, authenticator);
    assert.deepEqual(await restarted.receipts.list(), []);
    assert.deepEqual(await restarted.receipts.audits(), []);
    assert.deepEqual(await restarted.store.readEntries(), before);
    assert.equal((await restarted.coordinator.claim(result)).existing, true);
    await restarted.coordinator.createNoReplayRecovery().recoverPending();
    assert.equal((await restarted.operations.get(parent.operationId))?.details.commandStatus, "incomplete");
    assert.equal((await restarted.operations.get(child.operationId))?.state, "recorded");
    assert.deepEqual(await restarted.coordinator.recordResult(parent, result), {});
    assert.deepEqual(await restarted.receipts.list(), []);
    assert.equal(await restarted.store.verifyChain(), true);
  });
}
