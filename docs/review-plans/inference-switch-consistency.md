# Keep inference switch state consistent across gateway, sandbox, and registry

## Summary

**Context:** `inference set` changes the provider/model route for an existing OpenClaw or Hermes sandbox and updates agent config plus NemoClaw registry state.

**Problem:** The current flow commits the OpenShell route before sandbox config, config hash, and registry/session persistence have succeeded. If a later local step fails, the live gateway route can advance while local records still show the previous model.

**Impact:** Operators can see one provider/model in NemoClaw state while the sandbox actually calls another route, making recovery and debugging unreliable after a partial failure.

**Recommendation:** Make the switch a staged transition with rollback or reconciliation so a failure leaves a clear, recoverable state instead of split-brain provider/model records.

## Evidence

- The action calls the gateway route update before reading/writing the sandbox agent config.
- Registry and session updates happen after the sandbox config write and config hash recompute.
- There is no rollback path that restores the previous gateway route if a local persistence step fails.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Preflight every local persistence target, save previous route, update gateway, then roll back gateway on any later failure | Minimal user-facing change and preserves existing command shape | Rollback can also fail, so recovery messaging must handle that |
| B | Write local config and registry pending state first, update gateway, then promote pending to active after verification | Strong state model for retries and status | More state schema and migration work |
| C | Keep order but add post-failure reconciliation command and mark registry as uncertain when later steps fail | Smaller patch | Leaves a temporary split state and depends on operator follow-up |

## Recommended Plan

1. Implement Option A as the first hardening step: capture the previous provider/model route and add rollback on failure after the gateway update.
2. Wrap config write, hash recompute, and registry/session persistence in one error boundary that reports whether rollback succeeded.
3. Add tests that force sandbox config write and registry update failures after a successful gateway update.
4. Consider Option B later if inference switching becomes more complex or async.

## Acceptance Criteria

- [ ] Issue is linked to this PR.
- [ ] A failure after gateway update either restores the prior route or records an explicit uncertain/reconcile state.
- [ ] Registry, session, sandbox config, and gateway route cannot silently disagree after command exit.
- [ ] Tests cover at least one post-gateway failure and the expected recovery behavior.
