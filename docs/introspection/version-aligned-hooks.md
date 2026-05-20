# Version-aligned hooks plan

## Summary

**Context:** The NemoClaw OpenClaw plugin registers runtime context and pre-tool-call safety hooks inside the OpenClaw gateway process.

**Problem:** The plugin metadata targets OpenClaw `2026.5.10-beta.1`, but the sandbox base image installs and the agent manifest expects OpenClaw `2026.4.24`. The compatibility metadata is not the install-time gate, and required hook registration can currently fail after logging a warning.

**Impact:** A plugin or OpenClaw API change can leave runtime-context or persistent-memory safety hooks inactive while the assistant still starts, so deployed behavior can be weaker than the configured safeguards imply.

**Recommendation:** Align the pinned OpenClaw runtime with the plugin target or lower the declared plugin target, then add an enforced runtime compatibility check for required hooks.

## Evidence

- [Plugin metadata](https://github.com/cyharyanto/NemoClaw/blob/main/nemoclaw/package.json#L13-L19) declares `openclaw.compat.pluginApi`, `minGatewayVersion`, and build version as `2026.5.10-beta.1`.
- [Base image](https://github.com/cyharyanto/NemoClaw/blob/main/Dockerfile.base#L178-L203) installs `openclaw@2026.4.24`.
- [Agent manifest](https://github.com/cyharyanto/NemoClaw/blob/main/agents/openclaw/manifest.yaml#L18-L23) expects `2026.4.24`.
- [Plugin registration](https://github.com/cyharyanto/NemoClaw/blob/main/nemoclaw/src/index.ts#L381-L427) catches pre-tool-call hook registration failures and lets the plugin continue after logging a warning.
- DeepWiki for OpenClaw indicates `openclaw.compat` metadata is not the install-time compatibility gate; install-time gating uses the plugin install metadata instead.

## What I Found

There are two separate version contracts: the image/manifest contract and the plugin metadata contract. They currently disagree. Since the safety hooks are optional from the plugin loader's perspective, this drift can become a fail-open condition unless CI or startup checks prove that the exact installed runtime supports every required hook.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Upgrade the base image and manifest expected OpenClaw version to the plugin's target. | Keeps metadata honest and validates against the intended SDK surface. | Requires upgrade testing across the existing E2E matrix. |
| B | Lower the plugin compatibility metadata to the installed runtime after verifying the hooks against `2026.4.24`. | Smaller runtime change. | Risks masking that the plugin was developed against a newer API. |
| C | Add `openclaw.install.minHostVersion` or an equivalent startup check and keep versions as-is temporarily. | Fails closed on unsupported hosts. | Still leaves source-of-truth drift until the versions are aligned. |

## Recommended Plan

1. Pick Option A or B based on the intended OpenClaw release train for this NemoClaw version.
2. Add an enforced compatibility gate in plugin install/startup metadata so unsupported gateway versions fail before the assistant runs.
3. Treat runtime context and persistent-memory secret scanning as required hooks: if either cannot register, fail closed or disable the assistant with an actionable error.
4. Add tests that assert the declared plugin compatibility, manifest expected version, and base image `OPENCLAW_VERSION` stay in sync.

## Acceptance Criteria

- [ ] Issue is linked to this PR.
- [ ] Plugin compatibility metadata and installed OpenClaw version agree or have a documented enforced exception.
- [ ] Required hook registration cannot fail open.
- [ ] CI prevents future version drift across plugin metadata, manifest, and base image.
