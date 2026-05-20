# Onboarding can finish before deployment health is enforced

## Summary

**Context:** Onboarding is expected to leave durable session state that accurately reflects whether a sandbox is usable.

**Problem:** The flow records the session as complete before running deployment verification, and the verification result is only printed as diagnostics.

**Impact:** A broken gateway or dashboard can be inherited as a successful setup, which makes the next operator diagnose stale success state instead of resuming from a clear partial failure.

**Recommendation:** Move durable completion behind the health gate, and persist an explicit partial-failure state when gateway or dashboard verification fails.

## Evidence

- `src/lib/onboard.ts` records completion before deployment verification runs.
- `src/lib/verify-deployment.ts` can return an unhealthy result, but the caller does not branch on that result before printing final access guidance.

## What I Found

The verification helper already distinguishes healthy and unhealthy deployment states. The missing control is in the caller: durable success is written before that signal is enforced.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Run verification before `completeSession`, and fail/resume when required health checks fail. | Smallest change and matches existing verification semantics. | Needs careful ordering with credential cleanup. |
| B | Keep completion but add a separate degraded deployment status. | Preserves current CLI success behavior. | Continues to make success state ambiguous for automation. |

## Recommended Plan

1. Run deployment verification before marking the onboarding session complete.
2. Treat gateway/dashboard failures as a resumable partial failure with clear recovery text.
3. Keep inference and messaging warnings non-fatal only if the CLI explicitly records them as warnings, not success evidence.
4. Add regression coverage for an unhealthy verification result.

## Acceptance Criteria

- [ ] The issue is linked to this PR.
- [ ] A failed gateway/dashboard verification cannot leave the session marked complete.
- [ ] The CLI prints a concrete recovery path for partial deployment.
- [ ] Tests cover healthy and unhealthy verification outcomes.
