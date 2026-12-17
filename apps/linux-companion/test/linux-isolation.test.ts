import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readlink, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { LinuxBubblewrapIsolationRuntime, type BubblewrapProbeRunner } from "../src/linux-isolation.ts";

function request(root: string) {
  return {
    operationId: "op-linux-sandbox",
    action: "full_sandbox" as const,
    target: { id: "target-linux", repositoryRoot: root, branch: "feature", head: "a".repeat(40), trackedManifest: "b".repeat(64), untrackedManifest: "c".repeat(64), submodules: {}, policyVersion: "b122-local-v1", environmentFingerprint: "d".repeat(64), capturedAt: new Date().toISOString(), completeness: "complete" as const, reasons: [] },
    profile: "full_sandbox" as const,
    permit: { id: "permit-linux", operationId: "op-linux-sandbox", action: "full_sandbox" as const, targetSnapshotId: "target-linux", policyVersion: "b122-local-v1", issuedAt: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString(), authorityId: "authority", authorityVersion: 1, sessionId: "session", signature: "test" }
  };
}

for (const profile of ["full_sandbox", "rebuild_full_sandbox", "quarantine"] as const) {
  test("a short-lived marker cannot complete " + profile, async (context) => {
    const root = await mkdtemp(join(tmpdir(), "sxsy-no-sandbox-"));
    context.after(() => rm(root, { recursive: true, force: true }));
    const base = request(await realpath(root));
    const bound = { ...base, action: profile, profile, permit: { ...base.permit, action: profile } };
    let calls = 0;
    const runtime = new LinuxBubblewrapIsolationRuntime({ runner: async () => {
      calls++;
      return { exitCode: 0, stdout: "sxsy-b122-linux-sandbox-ok\n", stderr: "" };
    } });
    const result = await runtime.start(bound);
    assert.equal(result.status, "unavailable");
    assert.equal(result.effectDisposition, "not_started");
    assert.equal(result.data, undefined);
    assert.equal(calls, 0);
    for (const permit of [undefined, { ...bound.permit, expiresAt: "malformed" },
        { ...bound.permit, expiresAt: new Date(0).toISOString() },
        { ...bound.permit, action: "venv" as const },
        { ...bound.permit, operationId: "another-operation" },
        { ...bound.permit, targetSnapshotId: "another-target" }]) {
      const blocked = await runtime.start({ ...bound, permit });
      assert.equal(blocked.status, "blocked");
      assert.equal(blocked.effectDisposition, "not_started");
    }
    const wrongProfile = profile === "quarantine" ? "full_sandbox" : "quarantine";
    assert.equal((await runtime.start({ ...bound, profile: wrongProfile })).status, "blocked");
    assert.equal(calls, 0);
  });
}

const marker = "sxsy-b122-linux-sandbox-ok\n";

async function diagnosticArgs(root: string) {
  const calls: Parameters<BubblewrapProbeRunner>[0][] = [];
  const runner: BubblewrapProbeRunner = async (input) => {
    calls.push(input);
    return { exitCode: 0, stdout: marker, stderr: "" };
  };
  const runtime = new LinuxBubblewrapIsolationRuntime({ runner });
  assert.equal(await runtime.probeCapability(root), "marker_observed");
  assert.equal(calls.length, 1);
  return calls[0]!;
}

test("the host diagnostic has a fixed executable, read-only mounts and one exact payload", async (context) => {
  const root = await mkdtemp(join(tmpdir(), "sxsy diagnostic-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  const canonical = await realpath(root);
  const probe = await diagnosticArgs(canonical);
  assert.equal(probe.executable, "/usr/bin/bwrap");
  assert.equal(probe.timeoutMs, 10_000);
  assert.deepEqual(probe.args, [
    "--unshare-user", "--unshare-pid", "--unshare-ipc", "--unshare-uts", "--unshare-cgroup-try", "--unshare-net",
    "--die-with-parent", "--new-session", "--clearenv", "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp",
    "--ro-bind", "/usr", "/usr", "--ro-bind", "/bin", "/bin", "--ro-bind", "/lib", "/lib",
    "--ro-bind-try", "/lib64/ld-linux-x86-64.so.2", "/lib64/ld-linux-x86-64.so.2",
    "--ro-bind", "/etc", "/etc", "--ro-bind", canonical, "/workspace", "--chdir", "/workspace",
    "/usr/bin/printf", marker
  ]);
  assert.throws(() => new LinuxBubblewrapIsolationRuntime({ executable: "/tmp/bwrap" }), /fixed/);
});

test("neither a replaced target nor a failed canonicalization launches a diagnostic", async () => {
  let calls = 0;
  for (const changeAt of [1, 2]) {
    for (const absent of [true, false]) {
      let checks = 0;
      const runtime = new LinuxBubblewrapIsolationRuntime({
        canonicalize: async (path) => {
          if (++checks !== changeAt) return path;
          if (absent) throw new Error("disappeared");
          return path + "-changed";
        },
        runner: async () => { calls++; return { exitCode: 0, stdout: marker, stderr: "" }; }
      });
      assert.equal(await runtime.probeCapability("/fixture"), "target_rejected");
      assert.equal(checks, changeAt);
    }
  }
  assert.equal(calls, 0);
});

test("a missing host is distinct from a broken runtime or contaminated marker", async () => {
  const check = (runner: BubblewrapProbeRunner) =>
    new LinuxBubblewrapIsolationRuntime({ canonicalize: async (path) => path, runner }).probeCapability("/fixture");
  assert.equal(await check(async () => { throw Object.assign(new Error("absent"), { code: "ENOENT" }); }), "host_unavailable");
  assert.equal(await check(async () => { throw new Error("timeout"); }), "probe_failed");
  assert.equal(await check(async () => ({ exitCode: 1, stdout: "", stderr: "bwrap: setting up uid map: Permission denied\n" })), "host_unavailable");
  for (const reason of [
    "bwrap: No permissions to create a new namespace, likely because the kernel does not allow non-privileged user namespaces.",
    "bwrap: error writing to setgroups: Operation not permitted"
  ]) assert.equal(await check(async () => ({ exitCode: 1, stdout: "", stderr: reason })), "host_unavailable");
  const denied = { exitCode: 1, stdout: "", stderr: "bwrap: loopback: Failed RTM_NEWADDR: Operation not permitted\n" };
  assert.equal(await check(async () => denied), "loopback_denied");
  for (const result of [
    { ...denied, exitCode: 0 },
    { ...denied, stdout: marker },
    { ...denied, stderr: denied.stderr + "unexpected failure" },
    { ...denied, stderr: "bwrap: loopback: Failed RTM_NEWADDR: Invalid argument" },
    { exitCode: 0, stdout: marker, stderr: "warning" },
    { exitCode: 0, stdout: marker + marker, stderr: "" },
    { exitCode: 0, stdout: "", stderr: "" },
    { exitCode: 1, stdout: marker, stderr: "" },
    { exitCode: 1, stdout: "", stderr: "bwrap: execvp /usr/bin/printf: No such file or directory\n" }
  ]) assert.equal(await check(async () => result), "probe_failed");
});

test("installed Bubblewrap runs the marker and independent read-only namespace checks", {
  skip: process.platform !== "linux"
}, async (context) => {
  const temp = await mkdtemp(join(tmpdir(), "sxsy-linux-bwrap-real-"));
  context.after(() => rm(temp, { recursive: true, force: true }));
  const root = await realpath(temp);
  const source = join(root, "bound");
  await writeFile(source, "fixture", { flag: "wx" });
  const result = await new LinuxBubblewrapIsolationRuntime().probeCapability(root);
  if (process.env.SXSY_REQUIRE_BWRAP !== "1") {
    if (result === "host_unavailable") return context.skip("Bubblewrap is absent or the host denied namespace creation");
    if (result === "loopback_denied") return context.skip("The host denied Bubblewrap loopback setup (RTM_NEWADDR). No isolation evidence.");
  }
  const { executable, args } = await diagnosticArgs(root);
  if (result !== "marker_observed") {
    // An unusable marker is a failure. Repeating the exact, fixed invocation
    // once gives the operator a bounded error without changing the outcome.
    const trace = spawnSync(executable, args, {
      shell: false, env: { PATH: "/usr/bin:/bin" }, timeout: 10_000, maxBuffer: 4096, encoding: "utf8"
    });
    const reason = (trace.stderr ?? "").split("\n", 1)[0]!.slice(0, 200)
      .replaceAll(root, "[fixture]").replace(/[^\x20-\x7e]/g, "?");
    assert.fail("Bubblewrap " + result + ", repeat status " + trace.status + ", " + reason);
  }

  // Test-only observations in separate short-lived namespaces with the same
  // arguments. Never infer a live sandbox or network filtering from a marker.
  assert.deepEqual(args.slice(-2), ["/usr/bin/printf", marker]);
  const run = (command: string, ...parameters: string[]) => {
    const child = spawnSync(executable, [...args.slice(0, -2), command, ...parameters], {
      shell: false, env: { PATH: "/usr/bin:/bin" }, timeout: 10_000, maxBuffer: 4096, encoding: "utf8"
    });
    assert.ifError(child.error);
    return child;
  };
  const paths = ["net", "pid", "ipc", "uts", "user"].map((name) => "/proc/self/ns/" + name);
  const host = await Promise.all(paths.map((path) => readlink(path)));
  const links = run("/usr/bin/readlink", ...paths);
  assert.equal(links.status, 0, links.stderr);
  const observed = links.stdout.trim().split("\n");
  assert.equal(observed.length, host.length);
  for (const [index, value] of observed.entries()) {
    assert.match(value, /^[a-z]+:\[\d+\]$/);
    assert.equal(value.split(":")[0], host[index]!.split(":")[0]);
    assert.notEqual(value, host[index]);
  }
  const file = await stat(source, { bigint: true });
  const mounted = run("/usr/bin/stat", "--format=%d:%i", "/workspace/bound");
  assert.equal(mounted.status, 0, mounted.stderr);
  assert.equal(mounted.stdout.trim(), String(file.dev) + ":" + String(file.ino));
  const write = run("/usr/bin/touch", "/workspace/denied");
  assert.equal(write.status, 1);
  assert.match(write.stderr, /Read-only file system/);
  await assert.rejects(stat(join(root, "denied")), { code: "ENOENT" });
});
