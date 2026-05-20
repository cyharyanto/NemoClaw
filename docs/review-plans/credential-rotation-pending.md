# Messaging credential rotation can suppress required rebuilds after backup failure

## Summary

**Context:** Messaging token rotation requires the running sandbox to pick up the new credential state.

**Problem:** When a rebuild is aborted because state backup fails, the registry can still store the new credential hashes and return the old sandbox.

**Impact:** Future onboarding runs may believe the rotated credentials are already current while the sandbox continues using stale Telegram, Discord, or Slack credentials.

**Recommendation:** Treat backup failure as a pending rotation, not a successful credential propagation.

## Evidence

- The rotation path logs that it is rebuilding to propagate new credentials to the L7 proxy.
- In the backup-failure and exception branches, the code upserts gateway providers, writes new `providerCredentialHashes`, and returns the existing sandbox without a rebuild.

## What I Found

The non-secret credential hash is being used both as conflict metadata and as proof that the sandbox consumed the new credential. Those are different states. Updating the hash before a successful rebuild hides the fact that propagation is still pending.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Do not update stored credential hashes when backup/rebuild aborts. | Small, safe, preserves retry detection. | Status may continue warning until rebuild succeeds. |
| B | Add an explicit pending-rotation field in registry state. | More expressive and user-friendly. | Larger migration and UI/status changes. |

## Recommended Plan

1. Keep the old credential hashes when backup or restore prevents rebuild.
2. Surface a clear pending-rotation message telling the user to resolve backup and rerun rebuild.
3. Update hashes only after the sandbox is recreated or another verified propagation path is added.
4. Add regression coverage for backup failure and thrown backup paths.

## Acceptance Criteria

- [ ] The issue is linked to this PR.
- [ ] Backup failure does not suppress later credential-rotation detection.
- [ ] The user sees a clear pending rebuild/recovery path.
- [ ] Tests cover both unsuccessful backup branches.
