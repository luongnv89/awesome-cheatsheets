---
slug: openclaw
title: OpenClaw — Personal Agent Gateway Cheatsheet
category: tool
subcategory: personal-agent-gateway
summary: "Practical setup guide for OpenClaw: install the personal agent gateway, onboard messaging channels, configure workspace safety, and operate integrations responsibly."
last_updated: 2026-11-30
stale_after_days: 90
upstream_version: "openclaw 2026.11.x"
tags: [openclaw, personal-agent, gateway, messaging, integrations, safety]
status: published
authors:
  - name: luongnv89
links:
  homepage: https://openclaw.ai/
  docs: https://docs.openclaw.ai/
  assistant-setup: https://docs.openclaw.ai/start/openclaw
  install: https://docs.openclaw.ai/install
  workspace: https://docs.openclaw.ai/concepts/agent-workspace
  easy-desktop: https://github.com/openclaw-easy/openclaw-easy-desktop
---

# OpenClaw — Personal Agent Gateway Cheatsheet

**One-line:** OpenClaw is a self-hosted personal AI gateway that connects messaging channels such as WhatsApp, Telegram, Slack, Discord, and Matrix to agents while keeping workspace, credentials, and integrations under your control.

## Installation

Install from the official OpenClaw site or npm package, then run onboarding. Use Node 24.22.1+ or 26.12.1+ (patched TLS releases); the installer provisions Node if it is missing.

```bash
# Official installer for macOS, Linux, and WSL2
curl -fsSL https://openclaw.ai/install.sh | bash

# npm alternative (npm 12 or 11.16+; drop --allow-scripts on npm 11.15 and earlier)
npm install -g openclaw@latest --allow-scripts=openclaw
openclaw onboard --install-daemon
```

```powershell
# Windows (PowerShell)
iwr -useb https://openclaw.ai/install.ps1 | iex
```

To try it without installing, run `npx openclaw@latest` and choose **Quick start**; it reuses an existing Claude Code or Codex CLI login, or an API key.

For a no-terminal setup, use the OpenClaw Easy desktop project linked in Reference and follow its current installer instructions.

First-run checklist:

1. Create a private workspace for agent files and context.
2. Connect one AI provider before adding messaging channels.
3. Add one channel first, such as WhatsApp or Telegram.
4. Test with harmless prompts before exposing personal data or automations.

## Step-by-Step Setup & Optimization

### Step 1 — Separate config, credentials, and workspace

**Goal:** Config and credentials outside the workspace, which acts as the agent's home · **Time:** ~10 min · **Level:** beginner

OpenClaw stores app configuration and credentials under `~/.openclaw/`, outside the agent workspace (`~/.openclaw/workspace` by default). Treat the workspace as the agent's home directory and memory surface.

```bash
openclaw onboard   # creates ~/.openclaw/workspace with starter files
```

Keep sensitive files out of the workspace unless the agent truly needs them. Remember that the workspace is a default working directory, not a complete sandbox by itself.

**Verify:** `openclaw onboard` completed and `~/.openclaw/workspace` holds no sensitive files.

### Step 2 — Add one channel at a time

**Goal:** One low-risk channel live on a dedicated account · **Time:** ~15 min · **Level:** beginner

Start with a low-risk channel and a dedicated account or number.

| Channel posture | Use |
|---|---|
| Dedicated test account | First setup, provider testing, demos. |
| Personal account | Only after permissions and logs are understood. |
| Team channel | Use explicit rules, scoped bots, and visible audit trails. |

**Verify:** Your first channel runs on a dedicated test account, not a personal one.

### Step 3 — Configure the agent boundary

**Goal:** A written operating policy the assistant must follow · **Time:** ~10 min · **Level:** intermediate

Write a short operating policy for the assistant:

```md
# OpenClaw assistant policy
- Ask before sending messages to other people.
- Do not reveal secrets, tokens, or private files.
- Summarize planned actions before using integrations.
- Keep personal reminders separate from work tasks.
```

Always allowlist who may talk to the assistant in `~/.openclaw/openclaw.json` — never run a personal gateway open to the world:

```json5
{
  gateway: { mode: "local" },
  channels: { whatsapp: { allowFrom: ["+15555550123"] } },
}
```

WhatsApp is an official plugin that installs on demand or during onboarding. If your install supports sandbox settings, enable them for tools that can read or write outside the workspace.

**Verify:** Your policy covers asking before messaging others and never revealing secrets, and `allowFrom` is set for every connected channel.

### Step 4 — Connect integrations deliberately

**Goal:** Each integration's blast radius recorded before it's enabled · **Time:** ~15 min · **Level:** intermediate

OpenClaw's value comes from channels and plugins, but each integration expands the blast radius. For each new integration, record:

- What data it can read.
- What actions it can take.
- How to revoke credentials.
- Which prompts require confirmation.

**Verify:** Every enabled integration has its read access, actions, and revocation path written down.

### Step 5 — Operate like a production service

**Goal:** The gateway running as a service with backup, monitoring, and key rotation · **Time:** ~30 min · **Level:** advanced

Run the gateway as a local service or server process only after backup and recovery are clear.

```bash
openclaw gateway install
openclaw gateway start        # waits until the service is ready
openclaw automations list --all
```

Review scheduled jobs with `openclaw automations list --all`. Monitor logs, rotate provider keys periodically, and keep the channel list small enough to audit.

**Verify:** `openclaw gateway start` reports the service ready, logs are monitored, and the channel list is small enough to audit.

## Best Practices

### Do

- ✅ Use the official installer or npm package.
- ✅ Start with a dedicated test identity or channel.
- ✅ Keep the workspace private and free of unnecessary secrets.
- ✅ Document confirmation rules for outbound messages and integrations.
- ✅ Use sandboxing when tools can access the host filesystem.
- ✅ Maintain a credential revocation checklist.
- ✅ Stay on the latest stable release; 2026.11.3 is a security release.

### Don't

- ❌ Connect every personal and team channel during the first session.
- ❌ Treat the workspace as a hard security boundary without sandboxing.
- ❌ Let the agent send messages, payments, or production changes without confirmation.
- ❌ Store provider tokens in shared notes or prompts.
- ❌ Ignore logs; gateway behavior should be observable.

## Quick Command Reference

| Command | Use |
|---|---|
| `curl -fsSL https://openclaw.ai/install.sh | bash` | Install with the official script. |
| `npm install -g openclaw@latest --allow-scripts=openclaw` | Install with npm (npm 12 or 11.16+). |
| `openclaw onboard` | Run first-time setup and provider/channel onboarding. |
| `openclaw gateway install` | Install the Gateway as a background service. |
| `openclaw gateway start` | Start the installed Gateway service and wait until ready. |
| `openclaw configure` | Change model auth, gateway, channels, plugins, or skills on an existing setup. |
| `openclaw automations list --all` | Review scheduled jobs (`cron` alias). |
| `openclaw dashboard` | Open the browser Control UI. |
| `openclaw channels login` | Pair a messaging channel (QR flow). |
| `openclaw --help` | Inspect currently available commands. |
| `~/.openclaw/workspace` | Default agent workspace created by onboarding. |

## Expected Outcomes

After setup, you should have:

- A working OpenClaw install and completed onboarding flow.
- A private workspace with clear boundaries and no unnecessary secrets.
- One connected AI provider and one tested messaging channel.
- Written confirmation rules for outbound messages and sensitive integrations.
- A safety checklist for adding future channels, plugins, and automations.

## Reference

<details>
<summary>Sources & deeper reading</summary>

- [OpenClaw homepage](https://openclaw.ai/)
- [OpenClaw documentation](https://docs.openclaw.ai/)
- [OpenClaw personal assistant setup](https://docs.openclaw.ai/start/openclaw)
- [OpenClaw agent workspace concept](https://docs.openclaw.ai/concepts/agent-workspace)
- [OpenClaw install](https://docs.openclaw.ai/install)
- [OpenClaw Easy desktop project](https://github.com/openclaw-easy/openclaw-easy-desktop)
- [Contributor tutorial](https://github.com/luongnv89/awesome-cheatsheets/blob/main/docs/contributing.md)
- [Related: Hermes Agent cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/hermes-agent/hermes-agent.md)
- [Related: Claude Code cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/claude-code/claude-code.md)

</details>
