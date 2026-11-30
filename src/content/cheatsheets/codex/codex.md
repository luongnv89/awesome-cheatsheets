---
slug: codex
title: Codex — Coding Agent Cheatsheet
category: tool
subcategory: coding-agent
summary: "Practical operating guide for OpenAI Codex: install the local CLI, choose models, tune sandbox and approval policies, and run repository tasks safely."
last_updated: 2026-11-30
stale_after_days: 90
upstream_version: "@openai/codex 0.172.x"
tags: [codex, openai, coding-agent, cli, sandbox, approvals]
status: published
authors:
  - name: luongnv89
links:
  homepage: https://learn.chatgpt.com/docs
  repo: https://github.com/openai/codex
  cli-reference: https://learn.chatgpt.com/docs/developer-commands?surface=cli
  config: https://learn.chatgpt.com/docs/config-file/config-basic
  security: https://learn.chatgpt.com/docs/agent-approvals-security
---

# Codex — Coding Agent Cheatsheet

**One-line:** Codex is OpenAI's local coding-agent CLI and app workflow for repository tasks, with model selection, trusted-project configuration, sandbox modes, and approval policies designed for safe automation.

## Installation

Install Codex with the official standalone installer, npm, or Homebrew.

```bash
# Standalone installer (macOS/Linux)
curl -fsSL https://chatgpt.com/codex/install.sh | sh

# npm install path from the official repository
npm i -g @openai/codex

# macOS cask path documented by OpenAI
brew install --cask codex

# Start in a repository
cd path/to/project
codex
```

First-run checklist:

1. Sign in or provide the API credentials your organization requires.
2. Trust only repositories you own or have reviewed before allowing writes.
3. Keep default sandboxing until the task proves it needs broader access.
4. Put durable defaults in `~/.codex/config.toml`; use project overrides only for trusted repos.

## Step-by-Step Setup & Optimization

### Step 1 — Pick the right interface

**Goal:** The Codex surface that matches how you work · **Time:** ~5 min · **Level:** beginner

| Interface | Best for |
|---|---|
| `codex` CLI | Terminal-native repo edits, tests, and PR prep. |
| Codex IDE extension | Editor-integrated review and implementation loops. |
| `codex app` | Opens the ChatGPT desktop app (macOS/Windows) on your workspace. |
| Codex Web | Cloud task delegation from ChatGPT/Codex surfaces. |

**Verify:** You know which interface you're using and why — CLI, IDE, app, or web.

### Step 2 — Configure model and project defaults

**Goal:** Model, approval, and sandbox defaults set at the right config level · **Time:** ~10 min · **Level:** intermediate

Codex reads personal defaults from `~/.codex/config.toml` and can read project overrides from `.codex/config.toml` after trust is established. In scripts, `codex exec` and `codex review` ignore project `.codex/` config in untrusted directories; pass `--trust` only for repos you own.

```toml
model = "gpt-6.2-sol"
approval_policy = "on-request"
sandbox_mode = "workspace-write"
```

Use CLI flags for one-off overrides:

```bash
codex --model gpt-6.2-sol --sandbox workspace-write
codex --oss
```

**Verify:** `~/.codex/config.toml` (or `.codex/config.toml`) holds your `model`, `approval_policy`, and `sandbox_mode` values.

### Step 3 — Set sandbox and approval policy intentionally

**Goal:** A sandbox mode chosen deliberately, not by default · **Time:** ~5 min · **Level:** intermediate

| Mode | When to use |
|---|---|
| `read-only` | Exploration, review, threat modeling, unknown repos. |
| `workspace-write` | Normal coding tasks; writes stay in the active workspace. |
| `danger-full-access` | Rare local-only experiments after backups and human review. |

Network access is intentionally constrained by default in workspace mode. Enable it only for tasks that require package installs, API calls, or remote docs.

**Verify:** Your sandbox mode matches the task — `read-only` for review, `workspace-write` for normal work.

### Step 4 — Run task loops with evidence

**Goal:** Codex executing one planned slice at a time with checks after edits · **Time:** ~15 min · **Level:** intermediate

Ask Codex to produce a plan, then execute a single slice:

```text
Summarize the failing test, propose a 3-step fix, then implement only step 1.
```

After edits, run the smallest relevant check first, then the broader suite:

```bash
pnpm test path/to/file.test.ts
pnpm type-check
pnpm test
```

**Verify:** The smallest relevant check passed after the slice, then the broader suite.

### Step 5 — Review before merge

**Goal:** A diff you approved line by line before it lands · **Time:** ~10 min · **Level:** intermediate

Use the generated diff as a proposal, not a final answer. Check for over-broad rewrites, hidden config changes, generated files, and unapproved network or filesystem assumptions.

**Verify:** You read the full diff and found no over-broad rewrites or hidden config changes.

## Best Practices

### Do

- ✅ Keep Codex in `workspace-write` for day-to-day development.
- ✅ Use `read-only` for unfamiliar repositories and security review.
- ✅ Store stable preferences in `~/.codex/config.toml`.
- ✅ Use project `.codex/config.toml` only after trusting the repo.
- ✅ Ask for small plans and evidence-backed test runs.
- ✅ Commit after each known-good milestone.

### Don't

- ❌ Use `danger-full-access` as a default.
- ❌ Use `approval_policy = "untrusted"`; it is retired and can stop Codex from starting — use `sandbox_mode = "read-only"` + `approval_policy = "on-request"` instead.
- ❌ Enable network access just because a package install failed once.
- ❌ Let Codex edit secrets, credentials, or production deployment config without review.
- ❌ Mix unrelated issues in one agent task.
- ❌ Assume model choice fixes missing tests or unclear acceptance criteria.

## Quick Command Reference

| Command | Use |
|---|---|
| `curl -fsSL https://chatgpt.com/codex/install.sh \| sh` | Install with the official standalone installer. |
| `npm i -g @openai/codex` | Install the CLI from the official npm package. |
| `brew install --cask codex` | Install the documented macOS cask. |
| `codex` | Start Codex in the current repository. |
| `codex login` | Authenticate with a ChatGPT account, API key, or token. |
| `codex doctor` | Diagnostic report for a broken install, auth, or config. |
| `codex exec "<task>"` | Non-interactive run for scripts and CI-style jobs. |
| `codex review` | Run a code review non-interactively. |
| `codex --model <model>` | Override the configured model for one run. |
| `codex --sandbox read-only` | Explore without allowing writes. |
| `codex --sandbox workspace-write` | Allow normal workspace edits. |
| `codex --oss` | Use the local open-source model provider when configured. |

## Expected Outcomes

After setup, you should have:

- A verified Codex install and a known authentication path.
- Personal configuration for model, approval, and sandbox defaults.
- A clear rule for when project-level `.codex/` configuration is trusted.
- A repeatable task loop that produces diffs, tests, and reviewable evidence.
- A safer escalation path for network access or broader filesystem privileges.

## Reference

<details>
<summary>Sources & deeper reading</summary>

- [OpenAI Codex documentation](https://learn.chatgpt.com/docs)
- [OpenAI Codex GitHub repository](https://github.com/openai/codex)
- [Codex CLI reference](https://learn.chatgpt.com/docs/developer-commands?surface=cli)
- [Codex configuration basics](https://learn.chatgpt.com/docs/config-file/config-basic)
- [Codex approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security)
- [Contributor tutorial](https://github.com/luongnv89/awesome-cheatsheets/blob/main/docs/contributing.md)
- [Related: Claude Code cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/claude-code/claude-code.md)
- [Related: Pi cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/pi-dev/pi-dev.md)

</details>
