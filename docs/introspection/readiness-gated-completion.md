# Onboarding can complete with selected capabilities degraded

## Summary

**Context:** Onboarding is the acceptance path that tells users a sandboxed agent is ready to use.

**Problem:** The session is marked complete before post-deployment verification runs, and selected inference or messaging failures are downgraded to warnings.

**Impact:** A sandbox can appear successfully onboarded even when the selected agent cannot answer through inference or receive messages through the chosen bridge.

**Recommendation:** Gate completion on selected core capabilities, or persist a degraded state with specific recovery guidance and avoid presenting the run as fully complete.

## Evidence

- [The session is completed before deployment verification runs](https://github.com/cyharyanto/NemoClaw/blob/main/src/lib/onboard.ts#L10893-L10960).
- [Inference and messaging diagnostics are warning-level](https://github.com/cyharyanto/NemoClaw/blob/main/src/lib/verify-deployment.ts#L226-L259).
- [Tests assert inference and messaging failures remain non-blocking](https://github.com/cyharyanto/NemoClaw/blob/main/src/lib/verify-deployment.test.ts#L75-L100).

## What I Found

The verification helper identifies degraded inference and messaging states, but the result does not decide whether onboarding completed successfully. That makes readiness diagnostics informative rather than authoritative.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Move `completeSession` after verification and fail onboarding when selected core capabilities fail. | Clear success semantics; broken capabilities remain resumable. | Needs careful messaging for transient inference warmup. |
| B | Keep the sandbox but mark the session/registry as degraded when selected checks fail. | Preserves created resources and gives a recovery path. | Requires status/list/recovery commands to surface degraded state consistently. |
| C | Keep current completion semantics but make final output explicitly say setup is incomplete. | Minimal change. | Still leaves durable state saying complete and can mislead automation. |

## Recommended Plan

1. Treat the inference route as required for all onboarded agents unless the selected provider explicitly opts out of live probing.
2. Treat messaging bridge health as required only for channels selected during the current onboarding run.
3. Move session completion after required checks, or persist a `degraded` status with failed checks and recovery commands.
4. Update tests so required inference and selected messaging failures no longer leave the final result in a fully healthy/completed state.

## Acceptance Criteria

- [ ] Issue is linked to this PR.
- [ ] Onboarding cannot silently record full success when required selected capabilities fail.
- [ ] Recovery guidance remains actionable for transient readiness failures.
