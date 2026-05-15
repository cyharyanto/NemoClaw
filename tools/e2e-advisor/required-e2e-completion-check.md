# Add a completion check for required E2E recommendations

## Summary

**Context:** The E2E Advisor can mark E2E jobs as required and auto-dispatch selected jobs for an internal PR.

**Problem:** The current dispatcher creates a workflow-dispatch request and records that request, but no advisor-owned check confirms the selected jobs finished successfully for the PR head SHA.

**Impact:** Reviewers can see required E2E guidance without a machine-checked signal that the recommended coverage actually completed.

**Recommendation:** Add a dynamic check that reads the final advisor result and dispatch result, then reports pending, success, or failure for the selected jobs at the PR head.

## Evidence

- [Best-effort advisor workflow steps](https://github.com/cyharyanto/NemoClaw/blob/main/.github/workflows/e2e-advisor.yaml#L162-L250)
- [Workflow dispatch request path](https://github.com/cyharyanto/NemoClaw/blob/main/tools/e2e-advisor/dispatch.mts#L113-L142)
- [README future enforcement note](https://github.com/cyharyanto/NemoClaw/blob/main/tools/e2e-advisor/README.md#L89-L93)
- Related issue: https://platform.introspection.dev/p/nemo-claw/issues/019e2ddb-8ecb-719f-a2e5-75fb2f3ae8f1

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Add a follow-up check step in the advisor workflow that queries the dispatched workflow runs and reports a neutral/pending/failure status. | Keeps ownership inside the advisor. | Needs careful handling for long-running E2E jobs that outlive the advisor job. |
| B | Add a separate reusable workflow or scheduled reconciliation job keyed by PR number and head SHA. | Handles long E2E runtimes more naturally. | More moving parts and state coordination. |
| C | Make the selective E2E workflow post its own per-PR status for the advisor-selected jobs. | Lets the workflow that owns E2E results publish the final truth. | Requires changes across advisor and nightly E2E workflow contracts. |

## Recommended Plan

1. Start with option C if the nightly workflow can reliably identify advisor-selected jobs from dispatch inputs and PR number; otherwise use option B.
2. Key every completion result by PR number, head SHA, workflow name, and selected job list.
3. Treat skipped dispatch, missing workflow runs, failed selected jobs, or mismatched head SHA as non-success states with explicit messages.
4. Keep the advisor comment informational, but make the completion check the durable signal reviewers can rely on.
5. Document expected states: no required E2E, pending, passed, failed, skipped/unavailable.

## Acceptance Criteria

- [ ] Issue is linked to this PR.
- [ ] Required recommendations have a machine-readable completion state for the same PR head SHA.
- [ ] Skipped or failed dispatch cannot look equivalent to passed required coverage.
- [ ] The chosen option is documented before implementation begins.
