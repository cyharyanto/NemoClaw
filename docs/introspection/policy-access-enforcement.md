# Policy access mode selection is not enforced

## Summary

**Context:** NemoClaw lets operators choose policy presets during onboarding and presents each selected preset with a read/read-write access mode.

**Problem:** The selected access mode is passed through onboarding but is not consumed when the policy YAML is generated, so presets keep their embedded access values.

**Impact:** Operators can believe they selected a narrower sandbox network boundary while the sandbox receives broader access than the UI implies.

**Recommendation:** Remove the access toggle from the selector until OpenShell policy generation can enforce it, then reintroduce it with explicit read-only policy fixtures.

## Evidence

- [The selector advertises per-preset access toggling](https://github.com/cyharyanto/NemoClaw/blob/main/src/lib/onboard.ts#L8727-L8739).
- [Onboarding passes the selected access mode into policy application](https://github.com/cyharyanto/NemoClaw/blob/main/src/lib/onboard.ts#L9277-L9324).
- [Policy application merges preset YAML without using the access option](https://github.com/cyharyanto/NemoClaw/blob/main/src/lib/policy/index.ts#L572-L615).
- [Some presets encode full access directly](https://github.com/cyharyanto/NemoClaw/blob/main/nemoclaw-blueprint/policies/presets/github.yaml#L25-L34).

## What I Found

The onboarding UI and comments describe an enforceable access mode, but the policy layer currently treats a preset as an opaque YAML fragment. That makes the read/read-write control a presentation-only choice.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Remove or hide the read/read-write toggle and make all displayed presets match the current preset YAML. | Smallest safe change; prevents misleading least-privilege claims. | Does not add read-only policy support. |
| B | Transform preset endpoint access based on the selected mode before writing the policy file. | Preserves the intended UX and gives real narrowing. | Needs confirmation of OpenShell's accepted read-only access schema and test fixtures for each preset class. |
| C | Split each preset into explicit read and read-write variants. | Makes policy behavior inspectable in YAML. | More preset maintenance and migration work. |

## Recommended Plan

1. Take Option A first: remove the `r` toggle, access badges, and comments that imply read-only enforcement.
2. Add a regression test that selecting presets does not pass or display unsupported access modes.
3. Open a follow-up implementation only if OpenShell read-only endpoint semantics are confirmed and fixtures can prove GET-only behavior.

## Acceptance Criteria

- [ ] Issue is linked to this PR.
- [ ] The UI no longer implies read-only policy enforcement unless it is implemented.
- [ ] A regression test covers the selected behavior.
