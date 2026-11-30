---
slug: opencode
title: OpenCode — Terminal Agent Cheatsheet
category: tool
subcategory: terminal-agent
summary: "Practical setup guide for OpenCode: install the terminal agent, connect providers, configure project behavior, and run safe coding workflows from the CLI."
last_updated: 2026-11-30
stale_after_days: 90
upstream_version: "@opencode/cli 2.4.x"
tags: [opencode, coding-agent, terminal, providers, cli, models]
status: published
authors:
  - name: luongnv89
links:
  homepage: https://opencode.ai/docs/
  docs: https://opencode.ai/docs/
  cli: https://opencode.ai/docs/cli/
  providers: https://opencode.ai/docs/providers/
  repo: https://github.com/anomalyco/opencode
---

# OpenCode — Terminal Agent Cheatsheet

**One-line:** OpenCode is a terminal-native AI coding agent with provider-agnostic model support, project configuration, command-line automation, and a lightweight workflow for editing, testing, and reviewing repositories.

## Installation

Install OpenCode 2 from the official install script or documented package channels.

```bash
# Official install script (OpenCode 2)
curl -fsSL https://opencode.ai/v2/install | bash

# npm package
npm install -g @opencode/cli

# Homebrew tap
brew install anomalyco/tap/opencode-v2
```

> [!IMPORTANT]
> Upgrading from OpenCode 1? Both versions use the `opencode` command and are not installed side by side. Remove a package-managed V1 install first (the V2 curl installer replaces the V1 binary) and see the migration guide in Reference.

First run from a project root and connect at least one model provider:

```bash
cd path/to/project
opencode
opencode auth login
```

Provider credentials are configured through OpenCode auth and provider settings. Keep credentials outside the repository.

## Step-by-Step Setup & Optimization

### Step 1 — Start with one provider

**Goal:** One provider authenticated and answering in your repo · **Time:** ~10 min · **Level:** beginner

OpenCode is powered by provider definitions and supports many hosted and local models. Begin with one reliable provider before adding fallbacks.

```bash
opencode auth login
opencode
```

Run `/connect` in the TUI (or `opencode auth login`), then `/models` to pick a model; `opencode auth list` shows connected providers. Confirm the chosen model can read, edit, and run checks in your repo before adding more providers.

**Verify:** `opencode auth login` succeeded and a first prompt ran inside `opencode`.

### Step 2 — Add project instructions

**Goal:** Concise, versioned project guidance covering stack, checks, and boundaries · **Time:** ~10 min · **Level:** beginner

Create an `AGENTS.md` at the repo root that explains the stack, checks, and file boundaries (OpenCode also loads `~/.config/opencode/AGENTS.md` and nested `AGENTS.md` files). Keep it concise and versioned.

```md
# Agent instructions
- Package manager: pnpm
- Run lint before committing markdown changes
- Do not edit dist/ or generated search indexes
- Mention the GitHub issue in commits and PRs
```

**Verify:** Your `AGENTS.md` names the package manager, the check command, and what's off-limits.

### Step 3 — Use CLI commands for automation

**Goal:** Repeatable jobs driven through documented CLI subcommands · **Time:** ~15 min · **Level:** intermediate

OpenCode can be driven interactively or through documented CLI subcommands.

```bash
opencode --help
opencode auth --help
opencode run "Summarize this repo's test setup"
```

Use command-line invocation for repeatable jobs such as summarizing a repo, applying a focused patch, or running a review prompt in CI-like scripts. Define custom agents as Markdown in `.opencode/agents/<name>.md` (see Agents docs).

**Verify:** `opencode --help` lists the subcommands your scripts will call.

### Step 4 — Route models by task

**Goal:** The right model posture per task type · **Time:** ~10 min · **Level:** intermediate

| Task | Model posture |
|---|---|
| Repo exploration | Fast inexpensive model with read-only posture. |
| Architecture changes | Strong reasoning model and explicit plan approval. |
| Formatting or docs | Fast model plus deterministic lint/format tools. |
| Sensitive code | Local or approved provider only, with strict review. |

**Verify:** Each task type maps to a model posture — cheap for exploration, strong for architecture.

### Step 5 — Close every loop with checks

**Goal:** Every task ending in a named check plus a reviewable diff · **Time:** ~10 min · **Level:** intermediate

Ask OpenCode to name the exact command it will run before executing it.

```bash
pnpm cheatsheet:lint src/content/cheatsheets/example/example.md --no-links
pnpm test
```

Treat the diff, command output, and acceptance criteria as the review artifact.

**Verify:** The named check ran and the diff, output, and acceptance criteria all agree.

## Best Practices

### Do

- ✅ Install from `opencode.ai` or the official package channels.
- ✅ Connect one provider first, then add fallbacks after a known-good session.
- ✅ Keep provider keys in OpenCode auth/config storage, not in repository files.
- ✅ Put durable project instructions in versioned docs.
- ✅ Ask for a short plan before edits and run checks after each slice.
- ✅ OpenCode 2 runs one shared background service for TUI, desktop and web; use `opencode --standalone` for an isolated run (e.g. CI) and `ANTHROPIC_API_KEY=... opencode --standalone` for env-based credentials.
- ✅ Use local models for low-risk summarization or privacy-sensitive exploration when appropriate.

### Don't

- ❌ Add every provider on day one; model sprawl makes debugging harder.
- ❌ Store API keys in prompts, markdown, or committed config.
- ❌ Let agent output replace tests or manual review.
- ❌ Run broad shell commands from copied issue text.
- ❌ Mix docs generation, refactors, and dependency upgrades in one task.

## Quick Command Reference

| Command | Use |
|---|---|
| `curl -fsSL https://opencode.ai/v2/install \| bash` | Install OpenCode 2 with the official script. |
| `npm install -g @opencode/cli` | Install with npm. |
| `brew install anomalyco/tap/opencode-v2` | Install with the documented Homebrew tap. |
| `opencode` | Start the terminal agent in the current project. |
| `opencode auth login` | Connect provider credentials. |
| `opencode run "<prompt>"` | Run a non-interactive prompt for scripts. |
| `opencode auth --help` | Inspect provider/auth commands. |
| `opencode auth list` | List connected provider accounts and environment connections. |
| `opencode mini` | Start the minimal interactive interface. |

## Expected Outcomes

After setup, you should have:

- A verified OpenCode install available on your `PATH`.
- At least one authenticated provider and a known model default.
- Project instructions that steer edits, tests, and file boundaries.
- A safe issue loop that produces a plan, patch, checks, and reviewable diff.
- A provider strategy for cheap tasks, hard reasoning, and sensitive code.

## Reference

<details>
<summary>Sources & deeper reading</summary>

- [OpenCode documentation](https://opencode.ai/docs/)
- [OpenCode CLI docs](https://opencode.ai/docs/cli/)
- [OpenCode providers docs](https://opencode.ai/docs/providers/)
- [OpenCode instructions (AGENTS.md)](https://opencode.ai/docs/instructions/)
- [OpenCode agents docs](https://opencode.ai/docs/agents/)
- [Migrating from OpenCode 1](https://opencode.ai/docs/migrate-v1/)
- [OpenCode GitHub repository](https://github.com/anomalyco/opencode)
- [Contributor tutorial](https://github.com/luongnv89/awesome-cheatsheets/blob/main/docs/contributing.md)
- [Related: Claude Code cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/claude-code/claude-code.md)
- [Related: Codex cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/codex/codex.md)
- [Related: Pi cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/pi-dev/pi-dev.md)

</details>
