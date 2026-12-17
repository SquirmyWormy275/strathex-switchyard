# B122 Linux software completion audit

**Scope:** repository-owned Linux software that can be built and verified
without the physical keyboard or proprietary provider/account credentials.
This is not acceptance evidence. All 27 gates remain **NOT ACCEPTED**.

## Implemented boundary

| Area | Linux implementation | Fail-closed edge |
| --- | --- | --- |
| Protected state | Secret Service stores one random 256-bit current-user master key; cross-process `flock` serializes first-use creation; B122 values use authenticated AES-256-GCM envelopes. | Locked/missing `/usr/bin/secret-tool`, invalid output, unsafe XDG bases, or authentication failure stops startup. No plaintext fallback. |
| Local IPC | Mutual challenge/proof protocol over a mode-`0600` Unix-domain socket below private `XDG_RUNTIME_DIR`; endpoint metadata contains only a sealed token. | No TCP, workspace-selected endpoint, clear token, unsafe stale path replacement, or swapped-path unlink. |
| Single instance | Current PID, `/proc` start ticks, and executable identity are held in a private lease. | A live exact owner blocks a second process; stale/unsafe records are not trusted. |
| Repository processes | Protected reservation/start/terminal records, private verified-executable staging for mutable tools, persisted deadlines, cwd/execution-root validation, process-group termination, and systemd `KillMode=control-group`. | Missing terminal evidence remains ambiguous and is not replayed; duplicate or expired work is terminated rather than relaunched. |
| Repository recipes | Fixed `/usr/bin/bwrap`, deny-network namespaces, clear environment, read-only target or private quota/time-bounded disposable copy, bounded output, typed report, and authenticated host receipt. | Missing namespace support, runtime pin, typed coverage, or signed scanner/advisory fixture is unavailable/incomplete. |
| User presence | Fixed `/usr/bin/pkcheck` with exact PID/start-time/UID tuple and the reviewed `auth_self` policy. | Refusal, output, identity drift, or unavailable polkit denies trust-changing work. |
| Git | Exact `/usr/bin/git`, canonical target checks, private-index local commit, final TargetSnapshot guard, and reviewed remote routes shared with Windows. | PATH lookup, hooks, default-branch mutation, stale target, unreviewed push/PR/merge, or missing credentials fails closed. |
| Voice | Fixed PipeWire `pw-record`/`pw-play`, 16 kHz mono PCM capture starting at sequence zero, and fixed local `espeak-ng` synthesis of gateway-redacted response text; audio stays bounded and in memory. | Provider audio is discarded, helper shutdown is deadline-bounded, and no audio persistence or cross-binding use exists. Live microphone/provider acceptance remains external. |
| Raw HID | Exact `/dev/hidrawN`, character-device/VID/PID/serial/report-descriptor pin, canonical 32-byte handshake, connection epochs/counters/CRC, journal-before-ACK. | No broad device glob or `0666` rule. Physical identity, hot-plug, suspend/resume, and firmware acceptance remain external. |
| Provider host | Linux Secret Service envelopes, current-UID mode-`0700` path proof, exact TLS/module digests, mediated final-current callback, and an optional separate systemd unit. | The unit is not enabled without reviewed configuration. Proprietary modules, accounts, routes, and credentials are not bundled. |
| Packaging | Digest-pinned official Node x64 archive, compiled companion/provider host, real VSIX, complete SHA-256 manifest, versioned install/update/rollback, recoverable uninstall, systemd hardening. | Local build is not a signed distribution; hosted Linux workflow is required for release evidence. |

## What the Linux containment test proves

A successful one-shot process has already exited. It cannot supply a live
sandbox lease, rebuild a session or release a quarantined workspace. Earlier
code treated the exact output of `printf` as a completed, committed operation
for all three commands. The regression test reproduced those three false
successes using an injected runner. The broker now refuses those commands
without starting the diagnostic. A missing, expired or mismatched permit is
blocked. A matching envelope still returns `unavailable` and `not_started`,
with no success data. No gate or permit is granted by this check.

Run the native software check from the repository root on Linux using Node
24.14.0, Bubblewrap and GNU coreutils. This strict invocation fails when the
host cannot create a namespace.

```bash
npm ci --ignore-scripts
npm run typecheck
SXSY_REQUIRE_BWRAP=1 node --experimental-transform-types --test apps/linux-companion/test/linux-isolation.test.ts
```

On December 17, 2026, Linux x86-64 with Bubblewrap 0.13.1 passed seven tests
with zero skips. The old real-host case skipped here because the loader
requested by `/usr/bin/printf` was missing inside the namespace. The probe now
includes just that optional read-only ELF interpreter. A missing payload,
unexpected stderr, timeout or altered marker fails the check. With strict
mode off, a missing Bubblewrap executable or a known namespace policy refusal
can skip the native case. A hosted Ubuntu 24.04 runner explicitly denied
loopback setup (`RTM_NEWADDR: Operation not permitted`). This exact refusal
is reported separately as a skipped native check and still fails in strict
mode. Neither a skip nor a non-Linux run can supply native evidence. The
test never changes host policy or retries with network sharing.

The real-host test checks the exact marker, then substitutes fixed observation
tools **in the test only**. Separate short-lived processes using the same
namespace flags compare network, PID, IPC, UTS and user namespace IDs with
the host, match the device and inode of a temporary fixture, and verify that
a write returns a read-only filesystem error. It does not test egress,
persistent containment, adversarial isolation, or authenticated release.
The independent Pipeline and Shield recipe runner is unchanged. Gates 12
and 20 and all other acceptance gates remain **NOT ACCEPTED**.

## Platform-specific nonclaims

- Desktop foreground activation differs across X11 and Wayland compositors.
  The VS Code-hosted actions work inside the extension; no universal ambient
  Linux window-forcing fallback is claimed.
- A repository supplies an explicitly reviewed, current-user-attested runtime
  manifest. Linux Pipeline/Shield recipes must emit the exact typed report
  documented in `linux-release-and-installation.md`. Signed scanner/advisory
  fixtures and their freshness remain required for complete Shield receipts.
- Bubblewrap policy source and hosted tests do not prove adversarial isolation
  on every distribution/kernel. Actual target-host behavior remains gate 12
  evidence.
- The udev and polkit files require a separately reviewed administrator install.
  The release installer does not silently elevate or install them.
- Physical keyboard, provider/account behavior, cloud authorization, scanner
  feeds, signed distribution, licensing, and high-consequence activation remain
  genuine external or governance work.

## Verification authority

The authoritative hosted check is `.github/workflows/b122-linux.yml` on the
exact commit. It runs the full isolated suite, TypeScript typecheck, all package
builds/dry-runs, ShellCheck, official Node digest verification, release
structure/manifest tests, install-update-rollback-uninstall lifecycle tests,
and an installed companion smoke inside a real D-Bus Secret Service session.
Windows-local skips are not Linux evidence; a merged Linux completion claim
requires the exact Linux workflow to pass on `main`.
