# Tunnel stop does not stop Hermes gateway processes

## Summary

**Context:** `nemoclaw tunnel stop` is documented as stopping the in-sandbox gateway for the selected sandbox, which stops messaging delivery for that sandbox.

**Problem:** The stop script only searches for OpenClaw gateway process names, while Hermes launches `hermes gateway run`.

**Impact:** A Hermes sandbox can continue serving API traffic or messaging after the user runs the stop command.

**Recommendation:** Make tunnel stop resolve the active sandbox agent and derive shutdown matching from that agent instead of hard-coding OpenClaw.

## Evidence

- Hermes declares `gateway_command: "hermes gateway run"`.
- Hermes startup launches `nohup "$HERMES" gateway run` and the privileged path launches the same command as the gateway user.
- The tunnel stop script only matches `openclaw-gateway` and `openclaw gateway` command forms before reporting the gateway is not running.

## What I Found

The recovery path already has agent-aware launch logic, but the tunnel stop path is still OpenClaw-specific. That means non-default agent support is asymmetric: NemoClaw can start and recover Hermes, but cannot reliably stop it through the documented tunnel stop command.

## Options

| Option | What changes | Pros | Cons |
| ------ | ------------ | ---- | ---- |
| A | Build the stop process matcher from the active agent manifest. | Small and aligns with existing manifest contract. | Still process-pattern based. |
| B | Add an explicit agent shutdown command to the manifest. | More robust for future agents. | Requires schema and manifest updates. |

## Recommended Plan

1. Resolve the selected sandbox's agent before building the stop script.
2. Generate the process pattern from `gateway_command` or `binary_path` for non-OpenClaw agents.
3. Keep the existing OpenClaw-specific aliases for backward compatibility.
4. Add tests proving Hermes `hermes gateway run` is matched and OpenClaw behavior is unchanged.

## Acceptance Criteria

- [ ] The issue is linked to this PR.
- [ ] Tunnel stop terminates Hermes gateway processes for Hermes sandboxes.
- [ ] Existing OpenClaw stop behavior remains covered.
- [ ] User-facing stop messages name the active agent or use generic gateway wording.
