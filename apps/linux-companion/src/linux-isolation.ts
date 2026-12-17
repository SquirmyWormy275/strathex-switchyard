import { spawn } from "node:child_process";
import { realpath } from "node:fs/promises";

import type { BrokerOutcome, IsolationRequest, IsolationRuntime } from "../../../packages/control-plane/src/brokers.ts";

const fixedBubblewrapPath = "/usr/bin/bwrap";
const successMarker = "sxsy-b122-linux-sandbox-ok\n";

// Only recognize explicit kernel/host refusals. Failed exec or mount setup
// for the payload must remain a failed diagnostic, even outside strict mode.
function namespaceRefused(stderr: string): boolean {
  return /^bwrap: No permissions to create (?:a )?new namespace\b/.test(stderr)
    || /^bwrap: (?:Creating new namespace failed|setting up [ug]id map|error writing to setgroups): (?:Permission denied|Operation not permitted)\n?$/.test(stderr);
}

export interface BubblewrapProbeRequest { readonly executable: string; readonly args: readonly string[]; readonly timeoutMs: number; }
export type BubblewrapProbeRunner = (request: BubblewrapProbeRequest) => Promise<Readonly<{ exitCode: number; stdout: string; stderr: string }>>;

export interface LinuxBubblewrapIsolationOptions {
  readonly executable?: string;
  readonly runner?: BubblewrapProbeRunner;
  readonly canonicalize?: (path: string) => Promise<string>;
}

/** A transient capability check cannot implement a sandbox or quarantine lifecycle. */
export class LinuxBubblewrapIsolationRuntime implements IsolationRuntime {
  private readonly executable: string;
  private readonly runner: BubblewrapProbeRunner;
  private readonly canonicalize: (path: string) => Promise<string>;

  constructor(options: LinuxBubblewrapIsolationOptions = {}) {
    this.executable = options.executable ?? fixedBubblewrapPath;
    if (this.executable !== fixedBubblewrapPath) throw new Error("Linux isolation requires the fixed /usr/bin/bwrap executable.");
    this.runner = options.runner ?? runBubblewrapProbe;
    this.canonicalize = options.canonicalize ?? realpath;
  }

  async start(request: IsolationRequest): Promise<BrokerOutcome> {
    const { permit } = request;
    const expiry = permit && typeof permit.expiresAt === "string" ? Date.parse(permit.expiresAt) : NaN;
    if (!permit || !Number.isFinite(expiry) || expiry <= Date.now()
        || permit.operationId !== request.operationId || permit.action !== request.action
        || request.action !== request.profile || permit.targetSnapshotId !== request.target.id) {
      return blocked("The Linux isolation request has no current matching permit.");
    }
    // No lifecycle backend or authenticated release record exists here. Do not
    // launch a diagnostic on a broker request or return receipt-eligible data.
    return {
      status: "unavailable",
      summary: "Linux has only a one-shot Bubblewrap diagnostic. No sandbox or quarantine was started.",
      effectDisposition: "not_started"
    };
  }

  /** Host diagnostic only. This cannot produce a BrokerOutcome or a gate receipt. */
  async probeCapability(repositoryRoot: string): Promise<"marker_observed" | "target_rejected" | "probe_failed" | "host_unavailable" | "loopback_denied"> {
    let first: string;
    try { first = await this.canonicalize(repositoryRoot); }
    catch { return "target_rejected"; }
    if (first !== repositoryRoot) return "target_rejected";
    const args = [
      "--unshare-user", "--unshare-pid", "--unshare-ipc", "--unshare-uts", "--unshare-cgroup-try", "--unshare-net",
      "--die-with-parent", "--new-session", "--clearenv", "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp",
      "--ro-bind", "/usr", "/usr", "--ro-bind", "/bin", "/bin", "--ro-bind", "/lib", "/lib",
      // The fixed x86-64 printf can request this ELF interpreter even on a
      // merged /usr system. Do not bind the entire host /lib64 directory.
      "--ro-bind-try", "/lib64/ld-linux-x86-64.so.2", "/lib64/ld-linux-x86-64.so.2",
      "--ro-bind", "/etc", "/etc", "--ro-bind", first, "/workspace", "--chdir", "/workspace",
      "/usr/bin/printf", successMarker
    ] as const;
    let second: string;
    try { second = await this.canonicalize(repositoryRoot); }
    catch { return "target_rejected"; }
    if (second !== first) return "target_rejected";
    try {
      const result = await this.runner({ executable: this.executable, args, timeoutMs: 10_000 });
      if (result.exitCode === 1 && !result.stdout &&
          /^bwrap: loopback: Failed RTM_NEWADDR: Operation not permitted\n?$/.test(result.stderr)) {
        return "loopback_denied";
      }
      if (result.exitCode !== 0 && !result.stdout && namespaceRefused(result.stderr)) {
        return "host_unavailable";
      }
      return result.exitCode === 0 && !result.stderr && result.stdout === successMarker ? "marker_observed" : "probe_failed";
    } catch (error) {
      return (error as NodeJS.ErrnoException | null)?.code === "ENOENT" ? "host_unavailable" : "probe_failed";
    }
  }
}

function runBubblewrapProbe(request: BubblewrapProbeRequest): Promise<Readonly<{ exitCode: number; stdout: string; stderr: string }>> {
  if (process.platform !== "linux" || request.executable !== fixedBubblewrapPath || request.timeoutMs !== 10_000) throw new Error("The Linux Bubblewrap probe request is invalid.");
  return new Promise((resolve, reject) => {
    const child = spawn(request.executable, request.args, { shell: false, env: { PATH: "/usr/bin:/bin" }, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = ""; let stderr = ""; let bytes = 0; let overflow = false;
    const collect = (target: "stdout" | "stderr") => (chunk: Buffer): void => { bytes += chunk.length; if (bytes > 4096) { overflow = true; child.kill("SIGKILL"); return; } if (target === "stdout") stdout += chunk.toString("utf8"); else stderr += chunk.toString("utf8"); };
    child.stdout.on("data", collect("stdout")); child.stderr.on("data", collect("stderr"));
    child.once("error", reject);
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, request.timeoutMs);
    child.once("close", (code) => { clearTimeout(timer); if (overflow || timedOut) reject(new Error("Bubblewrap probe exceeded its bound.")); else resolve({ exitCode: code ?? -1, stdout, stderr }); });
  });
}

function blocked(summary: string): BrokerOutcome { return { status: "blocked", summary, effectDisposition: "not_started" }; }
