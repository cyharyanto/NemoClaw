# Validate E2E Advisor output before publishing

## Summary

**Context:** The E2E Advisor asks Pi for JSON recommendations, then writes final artifacts used by PR comments and optional E2E dispatch.

**Problem:** The analyzer parses JSON but then normalizes the model response by dropping invalid entries and defaulting fields before publishing final artifacts.

**Impact:** A malformed or invented recommendation can look actionable, or required tests can disappear without a visible repair attempt or failure.

**Recommendation:** Add strict schema validation after normalization, semantic validation against dispatchable E2E jobs, and one retry with concrete validation feedback before failing visibly.

## Evidence

- [Analyzer parsing and normalization](https://github.com/cyharyanto/NemoClaw/blob/main/tools/e2e-advisor/pi-analyze.mjs#L302-L412)
- [Final artifact write](https://github.com/cyharyanto/NemoClaw/blob/main/tools/e2e-advisor/pi-analyze.mjs#L116-L118)
- [Declared output schema](https://github.com/cyharyanto/NemoClaw/blob/main/tools/e2e-advisor/schema.json)
- Related issue: https://platform.introspection.dev/p/nemo-claw/issues/019e2ddb-8dd6-7746-b380-784c581f6d46

## What I Found

The schema is included in the prompt, but the runtime does not use it as an acceptance gate. Parse errors fail, but schema-invalid or semantically weak outputs can be coerced into a plausible result.

## Recommended Plan

1. Compile `tools/e2e-advisor/schema.json` in the analyzer and validate the normalized object before writing final artifacts.
2. Add semantic validation that required/optional existing tests either map to dispatchable workflow jobs or are clearly represented as non-dispatchable recommendations.
3. When validation fails for repairable model output, rerun Pi once with a compact error list and the original prompt context.
4. If the retry still fails, write a low-confidence failure result and summary that clearly says recommendations were not published.
5. Add analyzer tests covering schema-invalid output, invalid test IDs, successful repair, and visible failure after retry exhaustion.

## Acceptance Criteria

- [ ] Issue is linked to this PR.
- [ ] Invalid model output cannot be silently published as a successful recommendation.
- [ ] Repairable output gets one feedback-driven retry.
- [ ] Irreparable output produces a visible failure artifact and does not drive dispatch.
