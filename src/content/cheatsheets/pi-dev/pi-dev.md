---
slug: pi-dev
title: Pi — Minimal Coding Agent Cheatsheet
category: tool
subcategory: coding-agent
summary: Checklist-first path to install, authenticate, configure, and extend Pi 1.x, the minimal terminal coding harness built around core tools, context files, project trust, tree sessions, providers, skills, MCP servers, codemode, extensions, and packages.
last_updated: 2026-11-30
stale_after_days: 90
upstream_version: "pi 1.7.x"
tags: [pi, pi-dev, coding-agent, cli, extensions, skills, packages, mcp, codemode, terminal, settings]
status: published
authors:
  - name: luongnv89
links:
  homepage: https://pi.dev/
  docs: https://docs.pi.dev/latest
  packages: https://pi.dev/packages
  changelog: https://pi.dev/changelog
  repo: https://github.com/earendil-works/pi
---

# Pi — Minimal Coding Agent Cheatsheet

**One-line:** Pi is a minimal terminal coding harness: start with read/write/edit/bash, then add only the providers, context, sessions, skills, MCP servers, extensions, prompts, themes, and packages your workflow actually needs.

## Installation

- **Install with the official installer** — pins all dependencies and updates with `pi update`:

  ```bash
  curl -fsSL https://pi.dev/install.sh | sh
  ```

- **On Windows, use the PowerShell installer:**

  ```powershell
  powershell -c "irm https://pi.dev/install.ps1 | iex"
  ```

- **Or install from npm** (requires Node.js 22.19 or newer; since 1.0.1 npm installs no longer pin transitive dependencies):

  ```bash
  npm install -g --ignore-scripts @earendil-works/pi-coding-agent
  ```

- **Or install with Nix** on macOS or Linux (update with `nix profile upgrade pi`, not `pi update`):

  ```bash
  nix profile add github:earendil-works/pi/stable
  ```

- **Verify the install:**

  ```bash
  pi --version
  ```

- **Launch from the folder Pi should work on:**

  ```bash
  cd <PROJECT_DIR>
  pi
  ```

- **Authenticate inside Pi** — `/login` lists the providers you can sign in to (for example Anthropic subscription auth, Sign in with ChatGPT on OpenAI, GitHub Copilot, Radius) or store an API key for:

  ```text
  /login
  ```

- **Or log in from the shell without starting a session:**

  ```bash
  pi auth login <PROVIDER>
  ```

- **Or authenticate with an API key** before launch:

  ```bash
  export ANTHROPIC_API_KEY=<ANTHROPIC_API_KEY>
  pi
  ```

- **Uninstall with the method that installed Pi.** pi.dev installer: re-run it and choose **Uninstall Pi**:

  ```bash
  curl -fsSL https://pi.dev/install.sh | sh
  ```

  npm:

  ```bash
  npm uninstall -g @earendil-works/pi-coding-agent
  ```

  Nix:

  ```bash
  nix profile remove pi
  ```

  Uninstalling Pi leaves settings, credentials, sessions, and installed packages in `~/.pi/agent/`.

> [!NOTE]
> Anthropic subscription authentication may draw paid extra usage; Pi warns about it while `warnings.anthropicExtraUsage` is `true` (the default).

## Step-by-Step Setup & Optimization

### Step 1 — Basic working setup

**Goal:** Pi running with default tools and a checkpoint habit before edits · **Time:** ~10 min · **Level:** beginner

- Start with the default core: Pi enables `read`, `bash`, `edit`, and `write`; `grep`, `find`, `ls`, and `powershell` are also available through tool options.
- Send a first prompt that asks Pi to learn the project before editing:

  ```text
  Summarize this repository and tell me how to run its checks.
  ```

- Use git, filesystem snapshots, or another checkpoint workflow before high-risk edits; Pi does not ask before every tool call and can modify files with your permissions.
- Use a read-only run when you only want review or analysis; `--no-mcp` also keeps MCP tools out of reach:

  ```bash
  pi --no-mcp --tools read,grep,find,ls -p "Review the code for risky changes"
  ```

- Pi runs fullscreen by default; use `--tui-mode regular` (or `"tuiMode": "regular"`) to keep normal terminal scrollback. In fullscreen, `Ctrl+Home` / `Ctrl+End` jump to the transcript top and bottom.

**Verify:** Pi answered your repo summary and `pi --no-mcp --tools read,grep,find,ls -p` ran a read-only review.

### Step 2 — Project context, trust, and repeatable instructions

**Goal:** `AGENTS.md` rules loaded and a deliberate project-trust decision · **Time:** ~10 min · **Level:** beginner

- Add project rules to `AGENTS.md` in the repo root:

  ```markdown
  # Project Instructions

  - Run `npm run check` after code changes.
  - Do not run production migrations locally.
  - Keep responses concise.
  ```

- Put global defaults in `~/.pi/agent/AGENTS.md`; Pi loads `AGENTS.md` or `CLAUDE.md` from the agent directory, the working directory, and its parents. An `AGENTS.override.md` replaces them in its own directory only.
- Decide project trust: Pi asks before loading `.pi/settings.json`, `.pi/mcp.json`, `.pi/extensions`, `.pi/skills`, `.pi/prompts`, `.pi/themes`, or project `.agents/skills`. Save a decision with `/trust`, or use `-a` / `--approve` and `-na` / `--no-approve` for one process.
- Context-file discovery does not need trust; trust is not a sandbox and does not limit what tool calls can reach.
- Apply context changes without restarting:

  ```text
  /reload
  ```

- Disable context-file loading for a clean run when needed:

  ```bash
  pi --no-context-files -p "Summarize this repository without project instructions"
  ```

**Verify:** `/reload` picked up your `AGENTS.md` and Pi follows its rules in the next prompt.

### Step 3 — Daily editor workflow

**Goal:** Files, shell output, and steering handled from the editor · **Time:** ~15 min · **Level:** beginner

- Reference files from the editor with `@`, or pass files on the command line:

  ```bash
  pi @README.md "Summarize this"
  pi @src/app.ts @src/app.test.ts "Review these together"
  ```

- Run shell commands whose output should enter model context with `!`:

  ```text
  !npm run lint
  ```

- Run shell commands without adding output to model context with `!!`:

  ```text
  !!git status --short
  ```

- Paste images with `Ctrl+V` (`Alt+V` or `Ctrl+V` on Windows/WSL) or drag them into supported terminals.
- Use `Ctrl+G` to open `$VISUAL` or `$EDITOR` for longer prompts; `Shift+Enter` adds a line.
- Queue guidance while the agent works: `Enter` steers after current tool calls, `Alt+Enter` (`Ctrl+Q` on Windows/WSL) queues a follow-up, `Alt+Up` (`Alt+Q` on Windows/WSL) restores queued messages, `Escape` aborts.
- Toggle tool output with `Ctrl+O` and thinking blocks with `Ctrl+T`; copy the last answer with `Ctrl+X` or `/copy`; run `/hotkeys` to see active shortcuts.

**Verify:** `pi @README.md` summarized a file and `!npm run lint` fed its output into context.

### Step 4 — Providers, models, and thinking level

**Goal:** Models, providers, and thinking level chosen per task · **Time:** ~15 min · **Level:** intermediate

- Use `/model` or `Ctrl+L` to switch models; press `Ctrl+S` in the picker to save a default.
- Use `Ctrl+P` / `Shift+Ctrl+P` (`Alt+P` on Windows/WSL) to cycle scoped models configured through `/scoped-models`, `--models`, or `enabledModels`.
- Use `Shift+Tab` or `/thinking` to change thinking level (`off` through `xhigh` and `max`, clamped to the model).
- List and pick models from the CLI:

  ```bash
  pi --list-models
  pi --provider openai --model gpt-6.2-sol "Help me refactor"
  pi --model sonnet:high "Solve this complex bug"
  ```

- Prefer `/login` or `pi auth login <PROVIDER>` for subscriptions; use env vars or `~/.pi/agent/auth.json` for API keys. Check a provider without starting a session:

  ```bash
  pi auth check --provider openai --json
  ```

- Remember credential resolution order: runtime `--api-key`, then `auth.json`, then `apiKey` in `models.json`, then provider environment variables or ambient cloud credentials.
- The Azure provider ID is now `azure` (formerly `azure-openai-responses`); rename it in `auth.json`, `models.json`, and `settings.json`.

**Verify:** `pi --list-models` shows your provider's models and `/model` switches the session model.

### Step 5 — Settings baseline

**Goal:** A small documented `settings.json` baseline with compaction and retries · **Time:** ~15 min · **Level:** intermediate

- Put global settings in `~/.pi/agent/settings.json` and project overrides in `.pi/settings.json` (loaded only after project trust); project settings override global settings and resource lists combine.
- Start with a small, documented baseline:

  ```json
  {
    "$schema": "https://pi.dev/schemas/settings.schema.json",
    "defaultProvider": "anthropic",
    "defaultModel": "claude-opus-5-5",
    "defaultThinkingLevel": "medium",
    "theme": "system",
    "compaction": {
      "enabled": true,
      "reserveTokens": 16384,
      "keepRecentTokens": 20000
    },
    "retry": {
      "enabled": true,
      "maxRetries": 3
    },
    "notices": {
      "cacheMisses": true
    },
    "enabledModels": ["claude-*", "gpt-6.2-sol"]
  }
  ```

- `theme: "system"` (the default) follows your terminal's colors; `cacheWarming` defaults to `"idle"` and is a global-only setting (`"streaming"` or `"off"` to change it).
- Use `/settings` for common interactive changes, then inspect the JSON if you need reproducible project config.
- Set `PI_OFFLINE=1` or use `--offline` to disable automatic network activity, including pi.dev version checks and model catalog refreshes.
- Set `PI_SKIP_VERSION_CHECK=1` when you only want to skip the pi.dev latest-version check.
- Refresh model catalogs on demand with `pi update --models`.

**Verify:** `/settings` reflects your baseline and project `.pi/settings.json` merges over the global file once the project is trusted.

### Step 6 — Sessions, branching, and context management

**Goal:** Sessions resumed, forked, and compacted instead of re-prompted · **Time:** ~15 min · **Level:** intermediate

- Continue or browse previous sessions from the CLI:

  ```bash
  pi -c                      # continue most recent session for this folder
  pi -r                      # browse and select a session
  pi --session <PATH_OR_ID>  # open a specific session
  pi --fork <PATH_OR_ID>     # fork a session into this folder
  pi -n "<NAME>"             # name the new session
  pi --no-session            # ephemeral mode; do not save
  ```

- Use session commands while inside Pi:

  | Command | What it does |
  |---|---|
  | `/new` | Start a new session |
  | `/resume` | Pick another saved session |
  | `/name [name]` | Name the current session |
  | `/session` | Show session file, ID, messages, tokens, and cost |
  | `/tree` | Jump to any point in the session tree |
  | `/fork` | Create a new session from a previous user message |
  | `/clone` | Duplicate the current active branch |
  | `/compact [instructions]` | Summarize older messages to free context |
  | `/export [path]` | Export the session to HTML or JSONL |
  | `/share` | Upload the session and return a viewer link |

- `/share` uploads to Radius when you are signed in to Radius and otherwise creates a private GitHub gist through the GitHub CLI; force either with `sessionShareDestination` (`"gist"` or `"radius"`).
- Fork before risky refactors; tree sessions are cheaper than re-prompting from scratch.
- Tune compaction only when defaults get in the way: `compaction.reserveTokens`, `compaction.keepRecentTokens`, `compaction.modelOverrides`, and `branchSummary.*` are available in `settings.json`.
- Keep a separate config profile with `--agent-dir <DIR>` (or `PI_CODING_AGENT_DIR`).

**Verify:** `pi -c` continues your last session and `/tree` jumps to an earlier point.

### Step 7 — Packages, skills, MCP, and codemode

**Goal:** Skills, packages, and MCP servers installed only after review · **Time:** ~20 min · **Level:** advanced

- Prefer the Pi-native path first: ask Pi to write the extension, skill, prompt template, or theme for your exact workflow, then review it and reload it.
- Install shared Pi packages only after you know the workflow repeats and you have reviewed the source:

  ```bash
  pi install npm:<PACKAGE>@<VERSION>
  pi install git:github.com/<USER>/<REPO>@<TAG_OR_COMMIT>
  pi install <PACKAGE_PATH>
  pi list
  pi update --extensions
  ```

- Use `-l` for project-local package settings that should live in `.pi/settings.json`; use `pi config` to choose which package resources load.
- Put local resources where `/reload` can discover them:

  | Resource | Global | Project |
  |---|---|---|
  | Extensions | `~/.pi/agent/extensions/` | `.pi/extensions/` |
  | Skills | `~/.pi/agent/skills/`, `~/.agents/skills/` | `.pi/skills/`, `.agents/skills/` |
  | Prompt templates | `~/.pi/agent/prompts/` | `.pi/prompts/` |
  | Themes | `~/.pi/agent/themes/` | `.pi/themes/` |

- Invoke skills with `/skill:name`; use `/skill:name args` to append arguments as user input.
- Keep skill descriptions specific because Pi loads full skill instructions only when the task matches the name/description.
- Add MCP servers (user-level `~/.pi/agent/mcp.json` by default; `-l` writes project `.pi/mcp.json`, read only in trusted projects):

  ```bash
  pi mcp add filesystem -- npx -y @modelcontextprotocol/server-filesystem .
  pi mcp add docs --url https://example.com/mcp --bearer-token-env-var DOCS_TOKEN
  pi mcp list
  pi mcp login <OAUTH_SERVER>
  ```

- Manage servers in a session with `/mcp` (sign in, reconnect, enable/disable, change exposure); skip MCP for one run with `--no-mcp`.
- MCP tools default to `codemode` exposure: scripts in the `codemode` tool call them, and they are not declared to the model directly. Enable codemode without MCP by adding it to the default tools:

  ```json
  {
    "defaultTools": ["+codemode"]
  }
  ```

- Adjust tools per run with `+name` / `-name` entries or `*` patterns:

  ```bash
  pi --tools +codemode,-write
  pi --exclude-tools 'mcp__*'
  ```

**Verify:** `pi list` shows installed packages, `pi mcp list` reports your servers connected, and `/skill:name` invokes a local skill.

### Step 8 — Advanced extension and automation path

**Goal:** A tested custom extension or programmatic mode wired in · **Time:** ~1 h · **Level:** advanced

- Use extensions when you need custom tools, commands, lifecycle hooks, UI, provider registration, path protection, or permission gates.
- Start with one TypeScript file and test with `pi -e`:

  ```ts
  import { type ExtensionAPI, isToolCallEventType } from "@earendil-works/pi-coding-agent";

  export default function (pi: ExtensionAPI) {
    pi.on("tool_call", async (event, ctx) => {
      if (isToolCallEventType("bash", event) && event.input.command.includes("rm -rf")) {
        const ok = await ctx.ui.confirm("Dangerous command", "Allow rm -rf?");
        if (!ok) return { block: true, reason: "Blocked by user" };
      }
    });
  }
  ```

  ```bash
  pi -e ./my-extension.ts
  ```

- Review third-party package source before installing: extensions run arbitrary code with your permissions, and skills can tell the model to run executables.
- Move stable extensions to `~/.pi/agent/extensions/` or `.pi/extensions/`, then run `/reload`. `--no-extensions` also disables the built-in extensions; reload one with `-e builtin:mcp`.
- Use `models.json` for custom model endpoints such as Ollama, LM Studio, vLLM, SGLang, or OpenAI-, Anthropic-, or Google-compatible APIs; add `"$schema": "https://pi.dev/schemas/models.schema.json"` for validation.
- Use print, JSON, or RPC mode, or the SDK, only when you need programmatic integration rather than interactive TUI work:

  ```bash
  pi -p "Summarize this codebase"
  pi --mode json "Run a read-only repo audit" > events.jsonl
  pi --mode rpc
  ```

**Verify:** `pi -e ./my-extension.ts` loaded your extension and a dangerous command triggered the confirm gate.

## Best Practices

- **Start minimal.** Use the four core tools first; when the workflow repeats, prefer asking Pi to build your own focused extension/skill/prompt before installing a broad third-party package.
- **Treat official docs as command truth.** Use community posts for workflows and gotchas, not for unverified install commands, flags, or config keys.
- **Prefer the pi.dev installer.** It pins every dependency; npm installs no longer pin transitive dependencies.
- **Keep project context small.** Put stable conventions in `AGENTS.md`; avoid dumping huge docs into always-loaded context.
- **Trust is not a sandbox.** Project trust only controls which project resources load; tool calls still run with your permissions.
- **Isolate untrusted or unattended runs.** Run Pi in a container, VM, or sandbox; keep its agent directory in a named volume and do not mount the host `~/.pi/agent`, which exposes your credentials, settings, extensions, and sessions.
- **Use sessions as checkpoints.** `/fork`, `/clone`, `/tree`, and `/compact` are Pi's native way to explore alternatives without losing prior work.
- **Prefer read-only flags for audits.** `--no-mcp --tools read,grep,find,ls` prevents accidental edits and MCP side effects during analysis.
- **Keep credentialed MCP servers user-level.** Put personal servers and servers with credentials in `~/.pi/agent/mcp.json`; use `.pi/mcp.json` only for servers the project needs.
- **Audit third-party packages.** Pi packages and extensions execute with full system access; skills may instruct the model to execute bundled scripts.
- **Pin package sources when stability matters.** Use npm versions or git refs; `pi update` reconciles pinned git refs but does not move them to newer refs.
- **Route models by task cost.** Use fast/cheap models for summarization and frontier/thinking models for complex code changes.
- **Reload intentionally.** Use `/reload` after changing context files, extensions, skills, prompt templates, themes, keybindings, MCP config, or settings.

## Quick Command Reference

| Goal | Command |
|---|---|
| Install (macOS/Linux) | `curl -fsSL https://pi.dev/install.sh \| sh` |
| Install (Windows) | `powershell -c "irm https://pi.dev/install.ps1 \| iex"` |
| Install with npm | `npm install -g --ignore-scripts @earendil-works/pi-coding-agent` |
| Install with Nix | `nix profile add github:earendil-works/pi/stable` |
| Check version | `pi --version` |
| Launch in project | `cd <PROJECT> && pi` |
| Login / logout | `/login` / `/logout` |
| Login from shell | `pi auth login <PROVIDER>` |
| Check credentials | `pi auth check --provider <PROVIDER>` |
| Reference files | `pi @README.md "Summarize this"` |
| Run one-shot prompt | `pi -p "Summarize this codebase"` |
| JSON event mode | `pi --mode json "Task"` |
| RPC mode | `pi --mode rpc` |
| Continue session | `pi -c` |
| Browse sessions | `pi -r` |
| Use specific session | `pi --session <PATH_OR_ID>` |
| Fork session into this folder | `pi --fork <PATH_OR_ID>` |
| Ephemeral run | `pi --no-session` |
| Read-only run | `pi --no-mcp --tools read,grep,find,ls -p "Review this repo"` |
| Disable context files | `pi --no-context-files -p "Task"` |
| Regular (non-fullscreen) TUI | `pi --tui-mode regular` |
| Model picker | `/model` or `Ctrl+L` |
| Cycle scoped models | `Ctrl+P` / `Shift+Ctrl+P` |
| Cycle thinking level | `Shift+Tab` |
| Copy last answer | `Ctrl+X` or `/copy` |
| Show shortcuts | `/hotkeys` |
| Trust project | `/trust` |
| Reload resources | `/reload` |
| Open settings | `/settings` |
| Session tree | `/tree` |
| Fork session | `/fork` |
| Compact context | `/compact [instructions]` |
| Export session | `/export [path]` |
| Share session | `/share` |
| Run shell to context | `!command` |
| Run shell silently | `!!command` |
| Install package globally | `pi install npm:<PKG>` |
| Install package project-local | `pi install npm:<PKG> -l` |
| Test local extension once | `pi -e ./extension.ts` |
| List packages | `pi list` |
| Update Pi | `pi update` |
| Update packages only | `pi update --extensions` |
| Update Pi and packages | `pi update --all` |
| Refresh model catalogs | `pi update --models` |
| Add MCP server | `pi mcp add <NAME> -- <COMMAND>` |
| List MCP servers | `pi mcp list` |
| Manage MCP in session | `/mcp` |
| Enable codemode once | `pi --tools +codemode` |
| Invoke skill | `/skill:name` |
| List models | `pi --list-models` |
| Changelog | `/changelog` |

## Expected Outcomes

- `pi --version` reports a 1.7.x release installed through the pi.dev installer, npm, or Nix.
- `pi` launches fullscreen from the target project and authenticates through `/login`, `pi auth login`, or provider API keys.
- The first session can summarize the repo, identify checks, and run read-only commands safely.
- `AGENTS.md` or `CLAUDE.md` context is loaded and can be refreshed with `/reload`; project `.pi/` resources load only after a trust decision.
- Model switching works through `/model`, `Ctrl+L`, scoped model cycling, or CLI `--provider` / `--model` flags.
- Sessions are recoverable with `pi -c`, `pi -r`, `/resume`, `/tree`, `/fork`, and `/clone`.
- Settings are split cleanly between global `~/.pi/agent/settings.json` and project `.pi/settings.json`, validated by the published schema.
- MCP servers show as connected in `pi mcp list` and are reachable through codemode or direct exposure.
- Packages, skills, prompts, themes, and extensions are added only when they solve a repeated workflow, with custom Pi-written extensions preferred before third-party installs.
- Third-party resources are reviewed before install because they can run code or instruct the model to run code.

## Reference

<details>
<summary>Sources & deeper reading</summary>

### Official Pi docs

- [Pi documentation](https://docs.pi.dev/latest)
- [Quickstart](https://docs.pi.dev/latest/quickstart)
- [Use Pi in the terminal](https://docs.pi.dev/latest/usage)
- [Choose a model](https://docs.pi.dev/latest/models)
- [Providers](https://docs.pi.dev/latest/providers)
- [Configuration](https://docs.pi.dev/latest/configuration)
- [Settings](https://docs.pi.dev/latest/settings)
- [Keybindings](https://docs.pi.dev/latest/keybindings)
- [Environment variables](https://docs.pi.dev/latest/environment-variables)
- [Command line](https://docs.pi.dev/latest/cli)
- [Slash commands](https://docs.pi.dev/latest/slash-commands)
- [Sessions and context](https://docs.pi.dev/latest/sessions)
- [Compaction](https://docs.pi.dev/latest/compaction)
- [Run Pi safely](https://docs.pi.dev/latest/security)
- [Isolate Pi](https://docs.pi.dev/latest/containerization)
- [Packages](https://docs.pi.dev/latest/packages)
- [Skills](https://docs.pi.dev/latest/skills)
- [MCP servers](https://docs.pi.dev/latest/mcp)
- [Codemode](https://docs.pi.dev/latest/codemode)
- [Extensions](https://docs.pi.dev/latest/extensions)
- [Models configuration (models.json)](https://docs.pi.dev/latest/models-configuration)
- [RPC mode](https://docs.pi.dev/latest/rpc)
- [JSON mode](https://docs.pi.dev/latest/json)
- [SDK](https://docs.pi.dev/latest/sdk)
- [Changelog](https://pi.dev/changelog)
- [Pi 1.0 announcement — Earendil](https://earendil.com/posts/pi-1-0/)

### Related cheatsheets

- [Related: Pi Durable cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/pi-durable/pi-durable.md)

### Community workflow sources

- [Pi Coding Agent Setup — BetterClaw](https://www.betterclaw.io/blog/pi-coding-agent-setup)
- [Pi 1.0 release guide: MCP, codemode, Pi Durable — Developers Digest](https://www.developersdigest.tech/blog/pi-1-0-release-guide-mcp-codemode-pi-durable)
- [Pi coding agent with local LLMs — VDF AI](https://vdf.ai/blog/pi-coding-agent-local-llm/)
- [Pi coding agent — Cloudroom](https://www.cloudroom.dev/blog/pi-coding-agent)
- [Pi Coding Agent — From Barebones to Better Than OpenCode — Patshead](https://blog.patshead.com/2026/05/pi-coding-agent-from-barebones-to-better-than-opencode.html)
- [How I run pi.dev safely — Kris Constable](https://krisconstable.com/start-with-pidev/)
- [Alternative Coding Agents: Pi — Scott Logic](https://blog.scottlogic.com/2026/05/13/alternative-coding-agents-pi.html)

</details>
