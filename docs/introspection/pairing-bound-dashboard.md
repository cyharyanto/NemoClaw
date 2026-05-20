# Pairing-bound dashboard plan

## Summary

**Context:** NemoClaw builds the OpenClaw dashboard configuration during onboarding and can also expose it through remote URLs such as Brev launchables or reverse proxies.

**Problem:** Generated images currently disable OpenClaw device identity for onboard builds, and non-loopback dashboard URLs also force device auth off. That makes remote dashboard reachability equivalent to operator access.

**Impact:** A dashboard origin that is reachable from a shared network or public route can let unintended users control the same tool-enabled assistant and shared OpenClaw state without the normal pairing boundary.

**Recommendation:** Keep device identity enabled by default, and require an explicit remote-access mode that documents the downgrade and is protected by a gateway token, trusted proxy, tailnet, or another operator-selected boundary.

## Evidence

- [Onboard Dockerfile patch](https://github.com/cyharyanto/NemoClaw/blob/main/src/lib/onboard/dockerfile-patch.ts#L198-L203) forces the device-auth build argument to `1` for generated images.
- [OpenClaw config generation](https://github.com/cyharyanto/NemoClaw/blob/main/scripts/generate-openclaw-config.py#L520-L528) also disables device auth whenever `CHAT_UI_URL` is non-loopback.
- [Remote deployment docs](https://github.com/cyharyanto/NemoClaw/blob/main/docs/deployment/deploy-to-remote-gpu.md#L120-L128) already warn that any device reaching the configured dashboard origin can connect without pairing.
- Official OpenClaw gateway security docs describe `dangerouslyDisableDeviceAuth` as disabling device identity checks entirely and as a severe security downgrade.

## What I Found

The local Dockerfile comments say the default is secure for local deployments, but the onboarding patch overrides that default for generated images. The config generator also prevents re-enabling device identity for non-loopback URLs. The result is easy first access, but it makes the security posture depend on the operator never exposing the dashboard origin beyond a trusted private boundary.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Stop forcing `NEMOCLAW_DISABLE_DEVICE_AUTH=1` during onboarding and keep pairing enabled unless the operator opts out. | Safer default; matches Dockerfile comments and OpenClaw guidance. | Some remote/browser-only flows need a separate pairing or bootstrap path. |
| B | Add an explicit `--remote-dashboard-mode` or env flag that permits disabling device auth only with a strong warning and required protected origin mode. | Preserves current remote UX when intentionally selected. | Adds another setup choice and docs surface. |
| C | Keep the current default but add louder docs and status warnings. | Lowest implementation cost. | Does not reduce the practical control-surface risk. |

## Recommended Plan

1. Implement Option A as the default: remove the unconditional build-arg override and let the generated config keep device auth unless an explicit opt-out is present.
2. Add Option B for remote deployments that cannot complete pairing, with validation that the dashboard URL is HTTPS or explicitly private/tailnet-scoped when possible.
3. Update dashboard/deployment docs and status output so operators can tell whether the dashboard is pairing-bound or running in a downgraded mode.
4. Add tests for local onboarding, non-loopback `CHAT_UI_URL`, and explicit opt-out behavior.

## Acceptance Criteria

- [ ] Issue is linked to this PR.
- [ ] Default generated images keep device identity enabled.
- [ ] Any device-auth bypass requires an explicit operator choice.
- [ ] Remote deployment docs describe the protected mode and downgrade clearly.
