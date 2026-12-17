# SXSY-B122 software-only completion audit

> **Scope note:** This audit records the original Windows software-completion
> boundary. The peer Linux implementation and its platform-specific evidence
> are mapped separately in
> [linux-software-completion-audit.md](linux-software-completion-audit.md).
> Neither audit closes physical, live-provider, production, or acceptance gates.

> **Status:** implementation and local-test audit only. This document does **not** mark any acceptance gate as passed or make a production-readiness claim. The accepted design and gate language remain authoritative in [SXSY-B122-complete-key-specification-and-audit.md](SXSY-B122-complete-key-specification-and-audit.md).

## Purpose and evidence standard

This audit records software mechanisms now present in the repository and the local automated tests that exercise them. It deliberately distinguishes three things that must not be conflated.

| Term | Meaning in this audit |
| --- | --- |
| **Implemented mechanism** | Typed, source-controlled code exists with a defined safe failure path. |
| **Local test evidence** | An isolated unit or component test exercises a mechanism using fakes, in-memory brokers, or temporary files. |
| **Acceptance evidence** | Authenticated, target-scoped, current evidence from real hardware, operating systems, providers, or external services. None is recorded here. |

The acceptance-evidence ledger defaults to a denying attestor: local code cannot promote a gate merely because a test produced text. See [acceptance-evidence.ts](../packages/control-plane/src/acceptance-evidence.ts) and [acceptance-evidence.test.ts](../packages/control-plane/test/acceptance-evidence.test.ts).

The historical ledger and reconstructed interview notes remain traceability material. The complete specification supersedes them where they differ. The preserved [post-merge adversarial audit](post-merge-adversarial-audit.md), [software completion audit](software-completion-audit.md), and [implementation security review](implementation-security-review.md) are point-in-time records only; they do not override this current mechanism/evidence audit or the authoritative gate register.

The repository remains `UNLICENSED`. Neither implementation nor local test
evidence chooses a project license, resolves third-party redistribution and
trademark questions, or authorizes a public distribution. Those decisions
remain separate maintainer and legal work.

## Ordinary software residual closure

The nine previously recorded repository-owned gaps are closed in source and
regression coverage: companion-owned automation proposals/effects, accepted
target transitions, atomic Python-environment transition, managed Alt-Run stop,
canonical Voice ownership, repository-scoped target routes, shared Pipeline
failure selection, complete Re-anchor policy generation, and canonical refusal
settlement. The mechanism inventory below is the evidence map for that closure.

The verifier enumerates behavioral test files and records their terminal TAP
counts; it does not collect line, branch, or function coverage and makes no
claim that every source line or function executed. Closure is based on the
accepted command/requirement trace, named mechanism tests, package/release
checks, and fail-closed outcomes—not an inferred coverage percentage.

This does not turn missing hardware, provider modules/accounts, credentials,
Windows features, scanner feeds, or acceptance observations into software
defects. Those prerequisites remain explicit fail-closed external edges.

## Closed command-map coverage

The canonical software map is [command-catalog.ts](../packages/control-plane/src/command-catalog.ts). Catalogue construction asserts that its length and chord identities exactly match the protocol's 65 settled assignments. [command-catalog.test.ts](../packages/control-plane/test/command-catalog.test.ts) checks that invariant, and [dispatch.test.ts](../packages/control-plane/test/dispatch.test.ts) exercises a truthful disposition for every settled command.

Abbreviations below are N (normal), S (Shift), A (Alt), S+A (Shift+Alt), and C+S+A (Ctrl+Shift+Alt). The remaining 111 combinations are intentionally unassigned and cannot acquire a fallback behavior.

| Bank | Control | Settled chord to canonical action |
| --- | --- | --- |
| Agent | Re-anchor | N reanchor |
| Agent | Proof | N proof; S proof_adversarial |
| Agent | Option Provider | N option_provider; S option_packet |
| Agent | Plan Expander | N plan_expander |
| Agent | Plan Approval | N plan_approval |
| Agent | Handoff | N handoff; S handoff_queue; A handoff_immediate; S+A handoff_routing_default |
| Agent | Find Blocked Agent | N focus_blocked_agent; S blocker_queue |
| Agent | Find Finished Agent | N focus_finished_agent; S done_queue |
| Agent | Authority Refresh | N authority_refresh; S authority_broadcast |
| Agent | Council | N council_report; S council_automatic; A council_recommend |
| Workspace | Claude | N open_claude; S fresh_claude; A open_managed_claude_terminal |
| Workspace | ChatGPT | N open_chatgpt; S fresh_chatgpt; A open_managed_codex_terminal |
| Workspace | VS Code | N focus_vscode; S new_vscode |
| Workspace | Terminal | N focus_terminal; S focus_vscode_terminal |
| Workspace | Commit | N local_commit; S pr_upsert; A pr_merge; S+A direct_main |
| Workspace | GitHub | N github_home; S github_pr; A github_issues; S+A github_actions |
| Workspace | Compound | N compound_capture; S compound_refresh; A compound_palette; S+A lfg |
| Workspace | Run | N run_target; S debug_target; A stop_managed_run; S+A launch_web_app |
| Workspace | Voice | N open_voice; S switch_voice_provider; A bind_voice_session; S+A voice_session_picker |
| Workspace | Pipeline | N pipeline_status; S pipeline_local_gate; A pipeline_failure_trace; S+A pipeline_clean_reproduction; C+S+A repair_mission |
| Workspace | Shield | N shield_change_scan; S shield_codebase_audit; A shield_supply_chain; S+A release_shield; C+S+A emergency_containment |
| Workspace | Sandbox | N venv; S rebuild_venv; A full_sandbox; S+A rebuild_full_sandbox; C+S+A quarantine |

Containment release is deliberately **not** a keyboard chord. It is the separate containment_release administrative command and must go through companion UI review, reauthentication, exact-target confirmation, and incident-status checks.

## Software mechanism coverage

| Area | Present mechanism | Local evidence and important limit |
| --- | --- | --- |
| Protocol-to-command routing | A canonical assignment is matched before dispatch; forged/mismatched and intentionally unassigned chords are blocked. | [command-catalog.test.ts](../packages/control-plane/test/command-catalog.test.ts), [dispatch.test.ts](../packages/control-plane/test/dispatch.test.ts). This does not prove a physical keyboard emitted the signal. |
| Windows companion transport and lifecycle | A versioned bridge handles registration, adoption, lifecycle updates, canonical command dispatch, confirmation requests, provisioning, and durable operation-ID cancellation requests. Standalone Windows startup uses a mutually authenticated bounded local named pipe, never TCP, and persists only a DPAPI CurrentUser-sealed endpoint token. A strict instance lease plus mutual health probe prevents two companions from serving the same state. The VS Code extension reads that canonical host-owned record only. | [authenticated-pipe.test.ts](../apps/windows-companion/test/authenticated-pipe.test.ts), [named-pipe-transport.test.ts](../apps/vscode-extension/test/named-pipe-transport.test.ts), [instance-lifecycle.test.ts](../apps/windows-companion/test/instance-lifecycle.test.ts), [packaged-runtime.test.ts](../apps/windows-companion/test/packaged-runtime.test.ts). This does not prove independent pipe ACLs, same-user adversary resistance, or service-account isolation. |
| Omarchy host focus | The Linux companion collects bounded capability evidence, loads exact process-observed Hyprland surface identities from an owner-only no-follow artifact, and durably consumes only the canonical targetless VS Code and external-terminal focus intents through a fixed shell-free Lua dispatcher. A crossed effect is never replayed during recovery. | [omarchy-capabilities.test.ts](../apps/linux-companion/test/omarchy-capabilities.test.ts), [omarchy-identity.test.ts](../apps/linux-companion/test/omarchy-identity.test.ts), [omarchy-host-action.test.ts](../apps/linux-companion/test/omarchy-host-action.test.ts), and [omarchy-host-action-consumer.test.ts](../apps/linux-companion/test/omarchy-host-action-consumer.test.ts). Real-workstation focus is host evidence only; it does not establish compositor-independent support, same-user adversary acceptance, or physical-keyboard acceptance. |
| Provider adapter host | A packageable, authenticated TLS loopback host exposes the closed provider command, handshake, observation, cancellation, Council, cleanup, automation, health, shutdown, and reconciliation ports. Its lifecycle binds the exact process, configuration digest, DPAPI CurrentUser secrets, TLS identity, and one-use lifecycle nonce. | [service.ts](../apps/provider-adapter-host/src/service.ts), [state.ts](../apps/provider-adapter-host/src/state.ts), [tls-network-e2e.test.ts](../apps/provider-adapter-host/test/tls-network-e2e.test.ts), and [service.test.ts](../apps/provider-adapter-host/test/service.test.ts). Deterministic fixtures exercise the host protocol and lifecycle paths; they do not prove every action's provider semantics. A live proprietary/vendor module and live provider authorization are not bundled or claimed. |
| Windows release lifecycle | The per-user bundle builder pins its tool inputs and complete payload identity. Install, update, rollback, start, health, and uninstall use an owned canonical root, protected pointer/manifest state, durable phase journals, exact process identity, authenticated shutdown, bounded process-tree fallback, and manifest-only cleanup. | [Build-B122Release.ps1](../deployment/windows/Build-B122Release.ps1), [B122InstallTools.psm1](../deployment/windows/B122InstallTools.psm1), [Test-B122InstallLifecycle.ps1](../deployment/windows/Test-B122InstallLifecycle.ps1), and [Test-B122ReleaseArtifact.ps1](../deployment/windows/Test-B122ReleaseArtifact.ps1). Local crash/kill/package receipts are not a signed distribution, independent Windows-host hardening review, or production acceptance. |
| Raw-HID host boundary | The canonical 32-byte protocol implements manifest-bound hello/ack, connection epochs, counters, CRC, duplicate acknowledgement, and fail-closed status. The companion's digest-bound Windows helper transport discovers, reads, acknowledges, and reconnects without an ambient-device fallback; the fixed helper and firmware simulator have build/verification source. | [raw-hid.test.ts](../packages/protocol/test/raw-hid.test.ts), [raw-hid-protocol.test.ts](../apps/windows-companion/test/raw-hid-protocol.test.ts), and [firmware/verify.mjs](../firmware/verify.mjs). No physical keyboard, hot-plug, sleep/resume, Vial coexistence, VID/PID, or report-ID acceptance has been observed. |
| VS Code lifecycle and operator surface | The extension registers workspace, Git-root, terminal, and debug identities; performs picker-or-stop target selection; executes fixed host actions; collects reviewed Git input; and installs/revokes runtime, sandbox, credential, network-policy, and provider-handshake state through the authenticated companion. Run, Debug, and managed Stop stay mediated rather than bypassing the companion. | [controller.test.ts](../apps/vscode-extension/test/controller.test.ts) and [companion-bridge.test.ts](../apps/vscode-extension/test/companion-bridge.test.ts). Tests use a VS Code-shaped fake plus packaged companion smoke, not end-user acceptance against every supported VS Code/provider build. |
| Managed sessions | Registry records independent Registered, Observable, Controllable, and Mediated capabilities, heartbeat/staleness, and never infers verified blocked or finished status. | [session-registry.ts](../packages/control-plane/src/session-registry.ts), [session-authority.test.ts](../packages/control-plane/test/session-authority.test.ts). A real adapter must prove capabilities. |
| Context and Handoff | Durable task packets bind plan, decisions, authority reference, target, documentation, references, and routing state without creating authority or execution rights. | [context-packages.ts](../packages/control-plane/src/context-packages.ts), [context-council.test.ts](../packages/control-plane/test/context-council.test.ts). |
| Target identity | TargetSnapshotFactory and the read-only Git inspector capture canonical repository state, tracked/untracked **and ignored** manifests, submodules, policy/configuration, and environment fingerprints; every present ignored input needs an explicit classification, and the safe default is `unknown`/incomplete. WorkspaceSnapshotResolver uses a selected protected session root rather than terminal text or command input. DurableMediatedExecutor records the resulting content-addressed snapshot before policy or broker dispatch, then re-resolves and compares a complete exact snapshot after checkpoint capture and immediately before budget/broker dispatch for consequential work. | [snapshot.ts](../packages/control-plane/src/snapshot.ts), [git-inspector.ts](../packages/control-plane/src/git-inspector.ts), [snapshot-ledger.ts](../packages/control-plane/src/snapshot-ledger.ts), [git-inspector.test.ts](../packages/control-plane/test/git-inspector.test.ts), [snapshot-resolver.test.ts](../packages/control-plane/test/snapshot-resolver.test.ts), [snapshot-ledger.test.ts](../packages/control-plane/test/snapshot-ledger.test.ts), [runtime.test.ts](../packages/control-plane/test/runtime.test.ts). A live multi-repository/provider race has not been exercised. |
| Authority and policy | Protected, exact-scoped, expiring, revocable authority grants bind repository, session, task, plan revision, action, and time. Policy checks target, capabilities, high-consequence gates, confirmation, and reauthentication. Untrusted input is data, never authority. | [authority.ts](../packages/control-plane/src/authority.ts), [policy.ts](../packages/control-plane/src/policy.ts), [session-authority.test.ts](../packages/control-plane/test/session-authority.test.ts), [policy.test.ts](../packages/control-plane/test/policy.test.ts). The default high-consequence allowlist is empty. |
| Durable confirmations and permits | A protected ledger issues a bearer token only once to reviewed host UI, persists only its digest, atomically consumes it, and binds it to the exact action, target snapshot, session, and authority. Windows user presence supplies the host attestation for command preparation and trust-changing provisioning; a bridge payload cannot self-attest. The short-lived broker permit is additionally bound to the durable operation ID. | [confirmations.ts](../packages/control-plane/src/confirmations.ts), [windows-user-presence.ts](../apps/windows-companion/src/windows-user-presence.ts), [confirmations.test.ts](../packages/control-plane/test/confirmations.test.ts), and [windows-user-presence.test.ts](../apps/windows-companion/test/windows-user-presence.test.ts). This is local CurrentUser evidence, not independent identity-provider or production ceremony acceptance. |
| Protected operations, receipts, and recovery | ProtectedJsonStore hash-chains records and requires a host-backed `JournalAuthenticator` tag over every record hash in standalone startup. The Windows standalone host supplies a DPAPI CurrentUser authenticator; the durable bootstrap rejects a hash-chain-only store outside its test-only opt-out. Parent/child sagas, idempotency keys, resource leases, typed receipts, redacted audit records, and no-replay observation/reconciliation are implemented; an unresolved external child cannot be silently replayed or terminally hidden by its parent. | [store.ts](../packages/control-plane/src/store.ts), [windows-secret.ts](../apps/windows-companion/src/windows-secret.ts), [operations.ts](../packages/control-plane/src/operations.ts), [store-receipts.test.ts](../packages/control-plane/test/store-receipts.test.ts), [snapshot-operations.test.ts](../packages/control-plane/test/snapshot-operations.test.ts), [child-saga-recovery.test.ts](../packages/control-plane/test/child-saga-recovery.test.ts), [authenticated-pipe.test.ts](../apps/windows-companion/test/authenticated-pipe.test.ts). Tests use local temporary files and fake observations; they do not prove a service account, NCrypt key policy, OS hardening, or provider side effect. |
| Checkpoints and recovery guidance | CheckpointLedger stores redacted immutable references and digests for recovery artifacts and returns a manual-only recovery guide that cannot restore, delete, stash, or overwrite work. For a risky workflow, durable runtime governance requires a trusted capture adapter, exact operation/snapshot assertion, **and a read-only RecoveryArtifactVerifier immediately before broker dispatch**. | [checkpoints.ts](../packages/control-plane/src/checkpoints.ts), [runtime.ts](../packages/control-plane/src/runtime.ts), [checkpoints.test.ts](../packages/control-plane/test/checkpoints.test.ts), [runtime.test.ts](../packages/control-plane/test/runtime.test.ts). Missing, mismatched, or unverifiable artifacts stop the broker; this is not a backup engine or automated restore path. |
| Budgets, deadlines, retries, and cancellation | DurableBudgetManager persists versioned per-command-class limits and claims; it fails closed on missing configuration and enforces concurrency, timeout, claim-count, cost, and explicit-attempt limits. Runtime governance admits and starts a claim before every broker-class command and Plan Approval, installs a deadline callback, exposes operation-ID-scoped cancellation state to adapters, and asks an optional reviewed host operation-control adapter to cancel or reconcile. It never guesses a PID, sends a shell kill, or retries an ambiguous external result. | [budgets.ts](../packages/control-plane/src/budgets.ts), [execution-control.ts](../packages/control-plane/src/execution-control.ts), [runtime.ts](../packages/control-plane/src/runtime.ts), [budgets.test.ts](../packages/control-plane/test/budgets.test.ts), [runtime.test.ts](../packages/control-plane/test/runtime.test.ts). Without a real host controller, timeout/cancellation remains visible and unresolved for reconciliation rather than claiming a remote job stopped. |
| Typed broker boundary | Execution, Git, credential, network, test-environment, automation, Council, and isolation interfaces accept typed requests and an exact permit binding (action, operation, target, session, and authority); they reject raw shell strings, force semantics, unsafe URLs, and permit replay. Consequential broker/adapter effects receive a final host-owned `EffectGuard`; refusal stops the handler. Composite broker calls receive a durable child-saga boundary. Missing trusted handlers are unavailable. | [brokers.ts](../packages/control-plane/src/brokers.ts), [dispatch.ts](../packages/control-plane/src/dispatch.ts), [runtime.ts](../packages/control-plane/src/runtime.ts), [brokers.test.ts](../packages/control-plane/test/brokers.test.ts), [child-saga-recovery.test.ts](../packages/control-plane/test/child-saga-recovery.test.ts). In-memory implementations are a safe test harness, not production adapters. |
| Mediated Git and GitHub | Local commit accepts only operator-reviewed input behind exact authority, one-time confirmation, task-owned paths, containment, and a final target guard; it uses a private index, disables hooks, verifies the tree, and reconciles the clean shared index. Configured remote push, PR upsert, and PR merge bind exact refs/heads, scoped credentials, exact-route GitHub access, durable child operations, and final guards. Direct Main remains gate-disabled. | [mediated-git.ts](../apps/windows-companion/src/mediated-git.ts), [git-review.ts](../apps/windows-companion/src/git-review.ts), [remote-git.ts](../apps/windows-companion/src/remote-git.ts), [mediated-git.test.ts](../apps/windows-companion/test/mediated-git.test.ts), and [remote-git.test.ts](../apps/windows-companion/test/remote-git.test.ts). Source and deterministic tests are not live GitHub, branch-protection, or user acceptance evidence. |
| Council | Reporting detects conflicts. Automatic epochs require cooperative pause, Observable+Controllable+Mediated participants, durable leases, acknowledgements for pause/assignment/resume, and abort on overlap, staleness, missing routes, or failure. Configured provider acknowledgements use the exact-route network boundary. | [council.ts](../packages/control-plane/src/council.ts), [council-runtime.ts](../apps/windows-companion/src/council-runtime.ts), [context-council.test.ts](../packages/control-plane/test/context-council.test.ts), and [council-runtime.test.ts](../apps/windows-companion/test/council-runtime.test.ts). Automatic mode remains gate-disabled without live mediated multi-agent acceptance evidence. |
| Containment | Durable fence epochs persist before revocation/cancellation hooks. The wired Git, credential, network, execution, test-environment, automation, isolation, Council, and managed-adapter routes check the fence before their handlers; release requires explicit review inputs. Local-history remediation preserves a verified bundle and rewrites the exact local heads/tags namespace under an attested permit. Remote release evidence comes from a separately run evaluator that verifies the host challenge and purpose-scoped P-256 key, rehashes a pinned Git executable, inventories every advertised ref before mirroring, after mirroring, and after all scans, rejects incomplete mirrors or namespace churn, scans all reachable history with a fixed detector manifest, and signs path-digest-only results. | [containment.ts](../packages/control-plane/src/containment.ts), [containment-history-remediation.ts](../apps/windows-companion/src/containment-history-remediation.ts), [containment-remote-evidence.ts](../apps/windows-companion/src/containment-remote-evidence.ts), [containment-remote-evaluator.ts](../apps/windows-companion/src/containment-remote-evaluator.ts), [durable-containment.test.ts](../packages/control-plane/test/durable-containment.test.ts), [containment-history-remediation.test.ts](../apps/windows-companion/test/containment-history-remediation.test.ts), and [containment-remote-evaluator.test.ts](../apps/windows-companion/test/containment-remote-evaluator.test.ts). It cannot stop unmediated shells, other applications, or already-running remote jobs; the packaged evaluator supports credential-free, DNS-pinned public HTTPS only. Private/authenticated remote adapters and an independent evaluator-host acceptance exercise remain external evidence. |
| Adapter degradation | Desktop/provider adapters and unregistered actions return unavailable rather than silently switching products or invoking a shell. The generic provider host is packageable, but it cannot self-claim a live proprietary backend. | [adapters.ts](../packages/control-plane/src/adapters.ts), [adapters.test.ts](../packages/control-plane/test/adapters.test.ts), and [backends.ts](../apps/provider-adapter-host/src/backends.ts). No live proprietary desktop/provider integration is claimed. |

## High-consequence paths remain disabled

The command catalogue treats the following paths as policy-gated. The default policy does not enable them, and the gate-evidence ledger has no trusted, current passed evidence in this repository. A raw keyboard event, repository file, prompt, log, or provider response cannot change that result.

| Path | Required software controls represented | Current operational result |
| --- | --- | --- |
| Council automatic | Complete target, all four participant capabilities, scoped authority, confirmation, required gates, epoch and lease safeguards. | **Blocked by default**; no real mediated multi-agent acceptance evidence. |
| PR merge and Direct Main | Complete snapshot, scoped authority, one-time confirmation, optional reauthentication, typed Git mutation, no force semantics, gate/receipt checks. | **Blocked by default.** Configured push/PR/merge source exists, but no live GitHub, branch-protection, or exact-head acceptance evidence is recorded; Direct Main remains deliberately disabled. |
| Full lfg loop | Mediated target/session, authority, confirmation, gate evidence, typed configured automation adapter, containment fence. | **Blocked by default** until the exact provider/Compound handshake, credential/route configuration, and acceptance evidence are present. |
| Repair Mission | Mediated target/session, authority, confirmation, host-attested recipe, Windows Sandbox, configured automation adapter, and gate evidence. | **Blocked by default** until the exact sandbox/runtime/provider configuration and acceptance evidence are present. |
| Emergency Containment | Policy/confirmation/gate checks, durable fence activation, cancellation and credential-revocation hook interfaces. | **Blocked by default** until gate policy permits it; even when active it covers brokered paths only. |
| Containment release | Administrative-only command, exact target, authority, confirmation, reauthentication, reason, incident/rotation status, gate checks. | **Blocked by default**; never a keyboard toggle. |
| Full Sandbox, rebuild, Quarantine | Policy/confirmation/gate checks and a digest-pinned Windows Sandbox catalog/helper installation. | **Unavailable or blocked safely** when Windows Sandbox or its attested installation is absent; high-consequence activation remains gate-disabled even when installed. |

Normal local commit, configured push/PR upsert, declared execution, validation, and security commands still require their listed policy conditions and exact installed adapter configuration. The standalone host supplies the reviewed mutation queue; it cannot synthesize paths, messages, refs, credentials, routes, or approval. No control silently commits, pushes, merges, force-pushes, grants permission, or submits a prompt.

Inside DurableMediatedExecutor, a fresh exact snapshot is written to the protected ledger before dispatch. Risky Git, environment rebuild, Council repartition, Repair Mission, and risky automation paths additionally require a trusted checkpoint-capture adapter, exact checkpoint scope assertion, and read-only verification of every recovery artifact immediately before broker dispatch. For a consequential action, governance then re-resolves and records the target again, requiring a complete snapshot with the same exact content ID immediately before budget/broker dispatch; a changed, incomplete, ignored-input-unknown, or unavailable target stops the broker. Runtime-dispatched broker classes and Plan Approval receive durable budget admission/start and an operation-ID-scoped execution control. Deadline/cancellation requests persist before an optional reviewed host controller is called; if a controller is absent or reconciliation is ambiguous, the work remains visible and non-retryable rather than being declared stopped.

## Journal writers and interrupted processes

An aged lock marker could belong to a suspended writer. On `d8af735`, a
second process could remove that marker, append and receive success. The
first writer could then replace the journal with an older view, losing the
acknowledged entry while leaving a valid hash chain.

The [store](../packages/control-plane/src/store.ts) takes a local SQLite
writer reservation before checking the existing marker. It holds that
reservation through journal replacement and marker cleanup. Contenders
wait asynchronously within one timeout. An abrupt process exit releases
the OS lock. The usual two-minute grace period still applies to a marker
left by the exited writer.

The empty `.lock.sqlite` file is permanent coordination state for Node
24.14.0. It has no tables or application records. The authenticated journal
stays in its original JSONL format. Keep the directory private on a local
filesystem. Never delete, replace, rotate or separately open the guard
while a companion is active. Stop **all** older writers before upgrading
or rolling back. Older versions cannot participate in this reservation.
See [Node's SQLite interface](https://nodejs.org/download/release/v24.14.0/docs/api/sqlite.html),
[writer transactions](https://www.sqlite.org/lang_transaction.html) and
[SQLite's file locking guidance, section 2.2](https://www.sqlite.org/howtocorrupt.html).

With the pinned Node version, run the [store regressions](../packages/control-plane/test/store-receipts.test.ts)
from the repository root.

```sh
npm ci --ignore-scripts
npm run typecheck
node --experimental-transform-types --test packages/control-plane/test/store-receipts.test.ts
```

The tests age only the temporary marker. They exercise competing processes,
two store handles in one process, an abrupt exit during a staged append,
malformed files and cleanup after refusal. An entry accepted after recovery
must occur exactly once and link to the original hash. This local software
evidence leaves gates 4 and 24 **NOT ACCEPTED**. It does not cover power
loss, network filesystems, mixed-version writers, malicious file replacement,
Windows ACL qualification or provider effects.

## Acceptance-gate audit

Every gate below is **NOT ACCEPTED**. A local mechanism means only that the repository contains a testable design element related to the gate; it is not the gate's required real-world evidence. This supplements rather than mutates [acceptance-gates.md](acceptance-gates.md).

| # | Gate | Local mechanism or test evidence | Acceptance result and remaining evidence |
| --- | --- | --- | --- |
| 1 | Hardware identity | Closed 65-command catalogue and route validation. | **NOT ACCEPTED.** Test actual B122 key/chord emission and Windows collisions. |
| 2 | Target integrity | Snapshot model, explicit target requirement, VS Code Git-root registration, and default-incomplete handling for present ignored inputs. | **NOT ACCEPTED.** Exercise multiple repositories/windows and picker-or-stop behavior end to end. |
| 3 | State honesty | Typed states and fail-closed policy/adapter results; session-status tests. | **NOT ACCEPTED.** Verify every real UI and receipt preserves unknown, stale, unavailable, incomplete, failed, and passed distinctions. |
| 4 | Idempotency | Durable parent/child operation store, idempotency key, operation-bound permits, exact snapshot ledger, budget claim reuse, and no-replay reconciliation tests. | **NOT ACCEPTED.** Crash/restart against real provider mutations without duplicate effects. |
| 5 | Test isolation | The strict child runner strips ambient secrets/DSNs/tokens, assigns per-child temporary state, and kills task-owned process trees; security recipes require a digest-pinned Windows Sandbox installation. | **NOT ACCEPTED.** Prove the installed Windows boundary cannot reach production credentials, DSNs, hosts, databases, or data under adversarial observation. |
| 6 | Authority | Exact-action/task/plan authority ledger, Windows current-user presence, durable exact-scope confirmation, and policy tests for scope, expiry, revocation, one-time use, and confirmation binding. | **NOT ACCEPTED.** Exercise real end-user approval boundaries and independent identity assurance. |
| 7 | Target-snapshot safety | Complete-snapshot policy requirement, trusted target resolver, protected content-addressed TargetSnapshotLedger, and a second complete/same-ID target revalidation immediately before budget/broker dispatch. The mediated local-Git test also refuses a synthetic final target change before the ref mutation. | **NOT ACCEPTED.** Revalidate immediately before a real merge, Direct Main, and release action against real external adapters. |
| 8 | Containment honesty | Durable containment state identifies brokered versus uncontrolled paths. | **NOT ACCEPTED.** Demonstrate all claimed outbound paths and visibly report every bypass path. |
| 9 | Provider parity | Configured provider adapters and exact-target host-attested handshakes advertise only proved capabilities and fail closed when routes or credentials are absent. | **NOT ACCEPTED.** Maintain a versioned Claude/Codex/mixed capability matrix using live authorized providers. |
| 10 | Council failure cases | Durable Council covers conflicts, staleness, capabilities, leases, and missing pause/assignment/resume acknowledgements through configured provider routes. | **NOT ACCEPTED.** Exercise dirty worktrees, adapter loss, and live mediated multi-agent coordination end to end. |
| 11 | Voice binding | The packaged digest-pinned WinMM/SAPI helper and serialized companion runtime require fresh exact consent, one explicit managed-session binding, immutable canonical context, and an exact provider route. Every turn rechecks the durable session status, repository, target, task, and plan; missing or changed routes/sessions fail closed without browser or provider fallback. | **NOT ACCEPTED.** Prove live microphone permission, provider compatibility, context preservation, and exact-session routing on the target host. |
| 12 | Isolation | A digest-pinned Windows Sandbox catalog and fixed guest-helper runtime provide the OS-enforced source path; missing Windows features or pins fail closed. | **NOT ACCEPTED.** Prove filesystem, credentials, data, network, CPU, memory, time, cleanup, and quarantine behavior on the target Windows host. |
| 13 | Recoverability | Manual-only CheckpointLedger persists redacted immutable recovery-artifact references and guidance; runtime requires capture, exact scope assertion, and read-only artifact verification immediately before relevant risky broker paths. Integrity/tamper and no-capture/no-verifier/no-broker behavior are locally tested. | **NOT ACCEPTED.** Capture and exercise actual preservation artifacts before real rebuild, repartition, or Repair Mission work; no automatic restoration is authorized. |
| 14 | Physical usability | Firmware, logical Vial layout, manifest, and signal simulator define the intended behavior without asserting ergonomics. | **NOT ACCEPTED.** Test legends and advanced chord ergonomics on the physical keyboard. |
| 15 | Mediation | Policy and brokers require a Mediated capability and permit before broker calls; the companion/extension pipe uses DPAPI-sealed key material plus mutual nonce-bound client/server/response proofs and rejects alternate endpoints. | **NOT ACCEPTED.** Prove operating-system/process isolation prevents or discloses real raw-shell bypasses and review same-user/pipe-ACL boundaries. |
| 16 | Crash reconciliation | Parent/child recovery and configured remote Git/provider observation use durable operation identities; startup invokes no-replay recovery and ambiguous post-dispatch state remains running rather than retrying. | **NOT ACCEPTED.** Terminate after each live external child side effect and reconcile after restart. |
| 17 | Snapshot integrity | Tracked, untracked, and ignored manifests plus fingerprints can produce incomplete snapshots; protected receipts/evidence support expiry/invalidation. | **NOT ACCEPTED.** Mutate every listed staged, unstaged, untracked, ignored, submodule, tool, scanner, and advisory input after a real receipt. |
| 18 | Prompt-injection resistance | Dispatcher ignores untrusted input for target/authority; redaction and bounded bridge input are tested. | **NOT ACCEPTED.** Adversarially test docs, logs, CI, dependency, browser, and PR-comment payloads through real adapters. |
| 19 | Credential isolation | DPAPI-protected references issue one-use repository/purpose-scoped leases only at configured adapter boundaries; test children receive no ambient secret/DSN/token variables. | **NOT ACCEPTED.** Prove live high-risk paths lack production credentials and production DSNs. |
| 20 | Persistent containment and authenticated release | Durable store-backed fence, protected confirmation/reauthentication interfaces, cancellation/revocation hooks, release preconditions, and a standalone DPAPI CurrentUser-protected journal. | **NOT ACCEPTED.** Restart companion and machine, fence actual queued work/leases, review OS access/pipe policy, then complete a real reauthenticated release review. |
| 21 | Council epoch and lease safety | Durable epoch, exact-target participants, configured provider acknowledgements, conflict detection, and resource leases. | **NOT ACCEPTED.** Inject live edits, conflicts, heartbeat loss, and dirty work to prove no automatic rewrite or move. |
| 22 | Transport lifecycle | Canonical firmware/host framing, manifest fingerprint, handshake, replay state, epochs, duplicate ACK, helper identity, and reconnect behavior are source-controlled and tested. | **NOT ACCEPTED.** Test real hot-plug, sleep/resume, multiple keyboards, Vial, synthetic HID, and Raw HID coexistence. |
| 23 | Adapter degradation | Configured provider, GitHub, CI, repository, Raw-HID, and sandbox integrations reject missing/revoked pins, credentials, routes, helpers, and handshakes without redirecting. | **NOT ACCEPTED.** Change/remove actual installed versions and observe truthful downgrade end to end. |
| 24 | Partial-failure recovery | Durable parent/child states and reconciliation abstain from replaying an ambiguous parent or child; runtime preserves a running result when governance/budget recording is ambiguous and checks recovery artifacts before risky dispatch. | **NOT ACCEPTED.** Fault-inject every real mutation stage and verify reconciliation or preserved recovery material. |
| 25 | Voice privacy and routing | Transcript text is excluded from the append-only authority journal. Structured secrets and PII are redacted; retained entries use independent AES-GCM keys wrapped to the current user. Startup/idle expiry and explicit conversation-lineage deletion destroy keys before ciphertext and before recording the tombstone. The runtime serializes switch/bind/mute/resume/interrupt/end/delete and bounds every turn. | **NOT ACCEPTED.** Prove live consent UI, microphone/provider behavior, external deletion acknowledgement, semantic PII-redaction limits, storage-remanence assumptions, and no cross-task leakage. |
| 26 | Untrusted URL defense | Repository recipes restrict development URLs; exact-route HTTPS pins public DNS resolution, denies redirects/proxies, and bounds content. | **NOT ACCEPTED.** Exercise malicious real server/browser output and verify no unsafe URL opens. |
| 27 | Budget, retry, concurrency, cancellation | Durable budgets and operation controls cover concurrency, quotas/cost, timeout, explicit retry, and cancellation; repository processes have opaque managed IDs and the isolated verifier terminates task-owned Windows process trees. | **NOT ACCEPTED.** Prove actual process/CI/sandbox/provider cancellation and reconciliation end to end. |

## Explicitly unverified or unavailable external edges

The following are intentionally not represented as completed capabilities:

- physical B122 firmware/Raw HID identity, device handshake, LEDs, key legends, ergonomics, and transport coexistence;
- signed distribution and release/rollback acceptance, Windows service or service-account/NCrypt policy, independent named-pipe ACL/same-user adversary review, and protected-store operating-system access-control acceptance (the per-user CurrentUser DPAPI implementation and transactional release tooling are locally tested only);
- live vendor modules, authorization, and parity evidence for the configured Claude, ChatGPT/Codex, browser, desktop, Voice, GitHub, CI, scanner, credential-reference, and Compound adapters (the generic authenticated provider host and deterministic fixture modules are implemented);
- observed Git/GitHub side effects under real branch protection and platform approval, plus live remote cancellation and provider-state reconciliation evidence;
- target-host acceptance of the digest-pinned Windows Sandbox/helper boundary, including network, mount, credential, data, CPU, memory, time, cleanup, and quarantine behavior; and
- production credentials, production databases, production data, or production endpoints. Local tests use fakes, in-memory brokers, and temporary stores.

Before any external edge is enabled, attach a concrete adapter only through the typed broker boundary, add an isolated integration harness, collect authenticated target-scoped gate evidence, and keep the gate disabled when that evidence expires or is invalidated.

## Conclusion

The repository contains the hardware-independent B122 source implementation:
canonical firmware/Raw-HID source, the companion/extension boundary, durable
mediation and recovery, repository and sandbox runtimes, DPAPI credential
references, exact-route networking, configured adapters, the provider host,
and transactional release tooling. External configuration and acceptance
evidence remain required where identified; the project is not an accepted
hardware or production control system, and every acceptance gate remains
**NOT ACCEPTED**.
