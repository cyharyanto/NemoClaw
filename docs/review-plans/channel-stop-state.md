# Pause messaging channel only after the live bridge is inactive

## Summary

**Context:** `channels stop` and `channels start` let operators pause and resume Telegram, Discord, or Slack bridges for a sandbox.

**Problem:** The stop path records the channel as disabled before the running bridge has actually stopped. If the user defers the rebuild, local conflict checks treat the credential as free while the original bridge may still be consuming it.

**Impact:** Another sandbox can be allowed to claim the same messaging token even though the first sandbox is still connected, creating duplicate consumers and broken message delivery.

**Recommendation:** Treat channel pause/resume as a state transition with a pending state, or make the live bridge action/rebuild complete before conflict checks treat the credential as inactive.

## Evidence

- The stop/start path updates the disabled-channel registry state and then prompts for a rebuild.
- Conflict detection excludes disabled channels because it assumes the bridge is already paused.
- Channel add/remove already use stronger gateway-before-registry patterns for comparable credential-backed side effects.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Add a `pendingDisabledChannels` or equivalent state and keep pending channels active for conflict detection until rebuild succeeds | Preserves deferred rebuild UX while avoiding false-free credentials | Requires registry/state migration and status messaging |
| B | Make `channels stop` perform the live bridge stop or rebuild before writing disabled state | Simple mental model: disabled means inactive | More disruptive for users who expect deferred rebuilds |
| C | Keep current registry write but make conflict detection treat disabled channels as active until a verified rebuild timestamp advances | Smaller state change | Requires reliable rebuild proof and timestamp comparison |

## Recommended Plan

1. Pick Option A unless product strongly prefers synchronous rebuild semantics.
2. Update conflict detection to count configured-but-pending channels as active.
3. Have rebuild completion promote pending changes into final disabled/enabled state.
4. Add CLI tests covering deferred stop followed by conflict detection for the same token.

## Acceptance Criteria

- [ ] Issue is linked to this PR.
- [ ] A stopped-but-not-rebuilt channel is not treated as credential-free.
- [ ] Successful rebuild makes the final disabled/enabled state visible.
- [ ] User-facing status distinguishes pending and applied channel changes.
