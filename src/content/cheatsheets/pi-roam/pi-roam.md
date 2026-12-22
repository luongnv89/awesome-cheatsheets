---
slug: pi-roam
title: Pi Roam — Agent Workspace Cheatsheet
category: tool
subcategory: agent-platform
summary: Install the Pi Roam alpha (macOS app, or a server for macOS, Linux and Windows), sign in to a model, run coding sessions in the browser, reuse your AGENTS.md, skills and MCP servers, reach your Pi from a phone, share it by role, isolate its agents, and build your own plugin.
last_updated: 2026-12-22
stale_after_days: 30
upstream_version: "Pi Roam alpha · stable build 202612211633 (reports 1.10.0) · npm 1.11.0"
tags: [pi-roam, pi-dev, earendil, coding-agent, multiplayer, self-hosted, plugins, web-ui, mcp, radius]
status: published
authors:
  - name: luongnv89
links:
  homepage: https://pi.dev/roam
  docs: https://docs.earendil.com/pi/latest/roam
  announcement: https://earendil.com/posts/pi-roam/
  download: https://pi.dev/download
  roaming: https://radius.earendil.com/docs/roaming.md
  repo: https://github.com/earendil-works/pi/tree/main/apps/roam
---

# Pi Roam — Agent Workspace Cheatsheet

**One-line:** Pi Roam is a self-hosted server for agents that you use from a browser or the Mac app: it starts as a coding agent, other people can join your sessions with a role, and everything in it, the coding app included, is a plugin you or the agent can change.

> [!WARNING]
> Pi Roam is a public alpha, released on 2026-12-21, and it ships **no sandbox**. Agents run shell commands with the full permissions of the account Pi runs as. Roles limit what people and agents can do with things *inside* Pi Roam, not what an agent can do in a shell.

![Pi Roam at a glance: the 7 setup steps with times, the macOS and Linux install command, what Viewer, Participant, Editor and Admin can do in a session, and a warning to treat Participant as shell access.](./pi-roam-setup.webp)

## Prerequisites

- [ ] One of: macOS 26.2+ on Apple Silicon (desktop app), macOS or glibc Linux on x64/arm64 (server), or Windows x64/arm64 (experimental server)
- [ ] A browser with the Navigation API: Chrome 102+, Safari 26.2+, or Firefox 147+
- [ ] A model: a provider subscription or API key, or a local OpenAI-compatible server such as Ollama
- [ ] Optional, for plugins: `git` and `npm` on `PATH`, plus Node.js 26.15.1+ to build your own

## Installation

- **macOS desktop app** (bundles the server and updates itself): download it from [pi.dev/download](https://pi.dev/download), then open **Pi Roam**.

- **Server on macOS or Linux** (needs no Node.js; it brings its own):

  ```bash
  curl -fsSL https://pi.dev/roam/install.sh | sh
  ```

- **Server on Windows** (experimental: first install only, with no upgrade, uninstall command, or SSH hosts yet):

  ```powershell
  powershell -c "irm https://pi.dev/roam/install.ps1 | iex"
  ```

- **Start the server.** It runs in the background and prints its port (8799 by default) and an owner link:

  ```bash
  pi-roam
  ```

- **Open the owner link in a browser on that machine.** It works once and expires after 10 minutes. Run `pi-roam` again for a new one.

- **Upgrade a server install**, then restart so the running server uses the new build:

  ```bash
  curl -fsSL https://pi.dev/roam/install.sh | sh -s -- --upgrade
  pi-roam restart
  ```

- **Uninstall a server install** (your data and settings stay on disk):

  ```bash
  curl -fsSL https://pi.dev/roam/install.sh | sh -s -- --uninstall
  ```

> [!NOTE]
> Pick one install per computer. The Mac app and the server command both use the Pi named `default` and the same data folder. The Mac app alone doesn't add `pi-roam` to your `PATH`; the installer script does, at `~/.local/bin/pi-roam`. Alpine (musl) and Termux can't run the server, only join as a machine (Step 6).

## Step-by-Step Setup & Optimization

### Step 1 — Sign in to a model and take the tour

**Goal:** A Pi that answers, with a sensible default model · **Time:** ~10 min · **Level:** beginner

1. On the first-run screen, pick a model provider and sign in by browser or API key. Radius and OpenRouter come first; **All model providers** lists the rest. Radius is optional.
2. Choose the default model and thinking level in **Session defaults**, then press **Continue**.
3. Open **Show me around** on Home. This 12-step tour works on your real Pi, and it resumes where you left it.
4. For a local or company endpoint, add a **Compatible endpoint** under **Global → Settings → + New → Model provider**, or declare it in `~/.config/pi/server/default/models.json`:

   ```jsonc
   {
     "providers": {
       "ollama": {
         "baseUrl": "http://localhost:11434/v1",
         "api": "openai-completions",
         "apiKey": "ollama",
         "models": [{ "id": "<OLLAMA_MODEL>" }]
       }
     }
   }
   ```

5. Check that Pi accepted the file:

   ```bash
   pi-roam config check
   ```

**Verify:** `pi-roam status` prints `running` with port `8799`, and Home lists your provider with its model count under **Models**.

> [!TIP]
> Never paste a real key into `models.json`. `"apiKey": "$MY_KEY"` reads a login-shell variable, and `"apiKey": "!<COMMAND>"` runs a password-manager command on each request.

### Step 2 — Learn the four words, then start a project

**Goal:** A project whose sessions open in the right folder · **Time:** ~5 min · **Level:** beginner

1. Learn the model. Almost every setting follows from it:

   | Word | Meaning |
   |---|---|
   | **Pi** | Your installation, and also what people call its agent |
   | **Place** | Global → project → session. Settings flow down |
   | **Thing** | One item living in a place: a document, an SSH host, a provider sign-in, instructions |
   | **Plugin** | What adds apps and kinds of things. The coding app is one |

2. In the Coding app, press **+ New → ⋯ → New Project** and give it a name, a folder, and a model.
3. Open the project, write the first message, and press **Send**. That message also names the session.
4. For one-off work, choose **Work without a project** on the start screen. The session gets an empty scratch folder.
5. To change a setting for one project only, open its **Settings** and use **Override here**, or **Disable here** to switch it off below that point.

**Verify:** the session's footer shows your project folder, and asking `run pwd` returns that path.

### Step 3 — Run the daily loop

**Goal:** Steer, review, and correct an agent without leaving the page · **Time:** ~15 min · **Level:** beginner

1. Press `Enter` to send. While the agent works, `Enter` **steers** it at its next step and `Alt+Enter` **queues** the message until the run ends.
2. Press `Esc` in the composer to stop. Queued messages return to your draft.
3. Type `@` to mention files, people, sessions, skills, or models, and `/` at the start of a message for prompt templates.
4. Open **Changes** from the pane's **+** and switch between **Uncommitted** and **Branch**. Comment on lines, then send all comments as one message.
5. Open **Terminals** with `Cmd+Shift+T` (`Ctrl+Shift+T`). Agent-opened terminals appear in the same list.
6. Ask for subagents when the work splits, for example "review this with two subagents". Each gets its own tab, where you can watch it and write to it.
7. Watch the context, cache, and cost figures in the footer, and compact before a long session fills up:

   ```text
   /compact Keep the failing test names and the decisions so far
   ```

**Verify:** after an edit, **Changes → Uncommitted** lists the file with its line counts, and your line comment arrives in the chat after **Send**.

> [!TIP]
> `Cmd+K` (`Ctrl+K`) searches every command, session, and setting. Try it before you hunt through menus.

### Step 4 — Bring your instructions, skills, and MCP servers

**Goal:** Agents that know your conventions and tools · **Time:** ~15 min · **Level:** intermediate

1. Put files where Pi Roam reads them:

   | Resource | Every folder | One project |
   |---|---|---|
   | Instructions | `~/.config/pi/AGENTS.md` | `AGENTS.md` (or `CLAUDE.md`) in the folder and its parents |
   | Skills | `~/.config/pi/skills/`, `~/.agents/skills/` | `.pi/skills/`, `.agents/skills/` |
   | Prompt templates | `~/.config/pi/prompts/` | `.pi/prompts/` |
   | MCP servers | `~/.config/pi/mcp.json` | `.pi/mcp.json` (off by default) |

2. Coming from the Pi CLI? Move what you need by hand. Pi Roam does not read `~/.pi/agent`, and Pi CLI extensions do not load in it.
3. Add an MCP server under **Settings → + New → MCP server**, as a web address or a program. Use this route for servers that need a browser sign-in. An entry with credentials in the agents' `mcp.json` is refused.
4. Or list a simple server in `~/.config/pi/mcp.json`:

   ```json
   {
     "mcpServers": {
       "everything": {
         "command": "npx",
         "args": ["-y", "@modelcontextprotocol/server-everything"]
       }
     }
   }
   ```

5. Turn on a project's `.pi/mcp.json` in that project's **Settings → mcp.json**, but only for repositories you trust. Its programs start as soon as a session works there.
6. Use **Instructions** things for rules that belong to a place, not a repository. They add up from Global down to the session.

**Verify:** a session's **Settings** lists the AGENTS.md files and skills it found, each with its full path, and shows every MCP server with its status and tools.

### Step 5 — Reach it from anywhere and share it

**Goal:** The same sessions on your phone, and guests with only the access you chose · **Time:** ~20 min · **Level:** intermediate

1. Choose how others reach the Pi. The server listens on `127.0.0.1` only:

   | Route | Set it up | Fits |
   |---|---|---|
   | **Radius Roaming** | **Global → Radius → Sign in**, then turn on **Remote access** | No network setup; free during the alpha with a free account |
   | **Your own proxy or tunnel** | Forward to port 8799 with HTTPS, then add its host name under **Global → Settings → Public address** | Tailscale, Caddy, or Cloudflare users who don't want a relay |

2. Sign in your phone. With Radius Roaming, open your Pi from **Radius → Account → Pi Roam**. With your own host name, use **Your settings → Sign-ins and security → Sign in another device** and scan the QR code.
3. On the phone, use the browser or install the page as a PWA. There is no native mobile app yet.
4. Invite someone with **Share → Create link** on a project or session. Under **Options**, set uses to **one**. The default link allows unlimited uses for a day.
5. Pick the smallest role that works:

   | Role | In a session |
   |---|---|
   | **Viewer** | Reads the transcript, and watches terminals and files |
   | **Participant** | Also messages the agent and stops it |
   | **Editor** | Also picks models, changes the folder, and makes and removes things |
   | **Admin** | Also shares: roles, invites, Private |

6. Talk to people without triggering the agent: `Cmd+Shift+Enter` (`Ctrl+Shift+Enter`) toggles chat mode, and `@Pi` brings the agent back in.

**Verify:** your phone opens the same session, and the invited person appears under **Share → People with access** with the role you chose.

> [!CAUTION]
> A **Participant** can send messages to an agent that has a shell on your machine. Treat that role as shell access, and give it only to people you trust, or only in a session that works on an isolated machine (Step 6).

> [!NOTE]
> On a headless server, open the first owner link through a standard SSH tunnel: run `ssh -L 8799:127.0.0.1:8799 <USER>@<SERVER>` on your computer, then open the link there.

### Step 6 — Put agents on the right machine, and box them in

**Goal:** Agents that work where you decide, with less to break · **Time:** ~30 min · **Level:** advanced

1. Add a remote host under **Settings → + New → SSH host**. Run **Test connection**, compare the fingerprint, then **Trust this key** and **Make**.
2. Or, if your Pi is signed in to Radius, run this on another computer to enroll it as a machine. It needs no SSH setup, and you approve it in a browser:

   ```bash
   curl -fsSL https://pi.dev/roam/install.sh | sh -s -- --machine
   ```

3. Pick the machine and folder under **Where it works** when you start a session, or later with **Change location…**.
4. To keep agents off your own computer, open the project's **Settings** and use **Disable here** on **This device**.
5. Isolate risky work. The simplest strong boundary is to run the whole Pi in a VM or on a dedicated computer. For a sandbox per session, try the Gondolin plugin by Pi's author, which adds a micro-VM as a machine with only the folders, hosts, and secrets you allow:

   ```bash
   pi-roam plugin install https://github.com/badlogic/pi-roam-gondolin
   ```

6. Want approvals on shell commands? [pi-roam-approvals](https://github.com/badlogic/pi-roam-approvals) adds `allow` / `ask` / `deny` rules, and its README warns that they are "a convenience, not a sandbox".

**Verify:** in a session on the new machine, ask for `uname -a` and `pwd`. The output names that machine, not This device.

> [!IMPORTANT]
> Plugins run code in your server and your page, so read one before you install it. The bundled runtime has no `npm`: a terminal-installed Pi refuses `npm:` sources, and a git plugin that has a `package.json` needs `npm` on your `PATH`.

### Step 7 — Build your own app or plugin

**Goal:** A tool of your own inside Pi, shared like everything else · **Time:** ~45 min · **Level:** advanced

1. Start with the smallest thing that works. Ask for an **HTML widget** (a chart, form, or checklist) in any session. It needs no plugin, and everyone who has it open shares its live state.
2. Need an app, stored data, roles, or agent tools? Describe the plugin and let the agent build it. It can read Pi Roam's own docs:

   ```text
   Build a Pi Roam plugin named acme.reading-list: a shared reading list per project.
   Editors add links, viewers read them, and the agent can add and summarize entries.
   Read pi:writing-plugins and pi:recipes first, then check, test, and apply it.
   ```

3. Or scaffold it yourself. This creates a working starter with tests and adds it to the running Pi:

   ```bash
   pi-roam plugin new ~/code/reading-list --name acme.reading-list --description "Shared reading list"
   ```

4. Check and test it in its folder. The `npm pkg set` line is a workaround for build 1.10.0, whose starter pins a Pi Roam version that was never published to npm:

   ```bash
   cd ~/code/reading-list
   npm pkg set 'devDependencies.@earendil-works/pi-roam=1.11.0'
   npm install --ignore-scripts
   npm run format
   npm run check
   npm test
   ```

5. Load your edits into the running Pi, without a restart:

   ```bash
   pi-roam apply
   ```

6. Share it from a git repository or as an npm package. Keep `@earendil-works/pi-roam` as a peer dependency, and never start the name with `pi.` or `earendil.`, which are reserved.

**Verify:** `pi-roam plugin check` reports `no findings`, and `pi-roam plugin list` shows your plugin `on`.

> [!TIP]
> A failed build is safe: every view keeps its last good code, and the Plugins page shows the error. If a plugin misbehaves, run `pi-roam plugin off <NAME>`.

## Best Practices

### Do

- ✅ Pick the right tool. Stay on the Pi CLI for terminal work; choose Pi Roam for browser and phone access, several people, or custom apps. Roam does not replace the CLI, and both are developed in parallel.
- ✅ Configure at the lowest place that needs it. Global reaches every session, so keep project rules in the project.
- ✅ Make a session **Private** before you put credentials or client work in it. Sessions can be shared with everyone who has a role in the project.
- ✅ Commit often. Built-in backups are listed as "Coming soon", so git is your undo.
- ✅ Give agents scoped, short-lived credentials, and prefer an isolated machine for anything unattended.
- ✅ Keep setup in files (`models.json`, `mcp.json`, `keybindings.json`, `pi.json` in `~/.config/pi/server/default/`). Pi Roam reads that folder but never rewrites those files, which suits dotfiles and Nix.
- ✅ Run `pi-roam config check` after every config edit, and read the log that `pi-roam paths` names when something fails.

### Don't

- ❌ Don't rely on roles, approval rules, or watching the transcript as a security boundary. Only a separate machine, VM, or sandbox is one.
- ❌ Don't expose port 8799 to the internet with plain HTTP. Put HTTPS in front, or use Radius Roaming.
- ❌ Don't expect guests to work offline. They use your server, so their session stops when your machine does.
- ❌ Don't look for scheduled tasks, built-in sandboxes, or a Linux desktop app yet. All are announced, none has shipped.
- ❌ Don't copy a Pi CLI `npm:` extension into Pi Roam. The two plugin systems are not compatible.

## Quick Command Reference

![Pi Roam quick reference: main keys, server commands, where instructions, skills, prompts and MCP servers go, and the don'ts and dos of the alpha.](./pi-roam-reference.webp)

Server command:

| Goal | Command |
|---|---|
| Start, and print a new owner link | `pi-roam` |
| Check state, port, version | `pi-roam status` |
| Stop / restart | `pi-roam stop` / `pi-roam restart` |
| Run in the foreground | `pi-roam server` |
| Find config, data, and log files | `pi-roam paths` |
| Validate config files | `pi-roam config check` |
| List every Pi on this machine | `pi-roam list` |
| Run a second, separate Pi | `pi-roam --pi <NAME>` |
| Use another port for one start | `pi-roam --port <PORT>` |

Plugins:

| Goal | Command |
|---|---|
| List plugins and their state | `pi-roam plugin list` |
| Install from git or a folder | `pi-roam plugin install <GIT_URL_OR_FOLDER>` |
| Turn one off / on | `pi-roam plugin off <NAME>` / `pi-roam plugin on <NAME>` |
| Look for updates, then update | `pi-roam plugin check-updates`, then `pi-roam plugin update` |
| Remove an added source | `pi-roam plugin remove <SOURCE>` |
| Scaffold / check a plugin | `pi-roam plugin new <FOLDER> --name <NAME> --description <TEXT>` / `pi-roam plugin check` |
| Load edited plugins | `pi-roam apply` |

Keys (`Mod` is `Cmd` on a Mac, `Ctrl` elsewhere):

| Key | Action |
|---|---|
| `Mod+K` | Command menu: commands, sessions, settings |
| `Enter` / `Alt+Enter` | Send or steer / queue for after the run |
| `Esc` | Stop the run |
| `Mod+Shift+Enter` | Toggle chat mode (people, not the agent) |
| `Mod+Enter` | Send the other way: to people, or to Pi in chat mode |
| `Mod+Shift+T` | New terminal |
| `Mod+;` then `\` / `-` | Split the pane right / down |
| `Mod+;` then arrows | Move focus between panes (add `Shift` to move the pane) |
| `Mod+;` then `1`–`9` | Go to a tab |
| `Mod+;` then `z` / `w` | Zoom / close the pane |

Change any key under **Your settings → Keyboard shortcuts**, or for everyone on the Pi in `keybindings.json`.

Default file locations:

| What | macOS | Linux |
|---|---|---|
| Server config | `~/.config/pi/server/default/` | same |
| Agents' files | `~/.config/pi/` | same |
| Data | `~/Library/Application Support/Pi/pis/default` | `~/.local/share/pi/pis/default` |
| Log | `~/Library/Logs/Pi/pis/default/logs/server.log` | `~/.local/state/pi/pis/default/logs/server.log` |

## Expected Outcomes

- A Pi on your own machine, signed in to at least one model, with your default model and thinking level set.
- Projects whose sessions open in the right folder with your instructions, skills, and MCP servers loaded.
- A review loop of steering, diffs, line comments, terminals, and subagents in one page.
- The same sessions on your laptop and phone, shared with others by role.
- Risky work running on a separate machine or micro-VM instead of your main account.
- A plugin of your own that you and the agent can both extend.

## Reference

<details>
<summary>Sources & deeper reading</summary>

Official:

- [Pi Goes Roaming](https://earendil.com/posts/pi-roam/) (Earendil, 2026-12-21): what it is, how it differs from the Pi CLI, and what is missing in the alpha
- [Pi Roam](https://pi.dev/roam) · [Downloads](https://pi.dev/download) · [Docs](https://docs.earendil.com/pi/latest/roam) · [Run Pi safely](https://docs.earendil.com/pi/latest/security)
- [Radius Roaming docs](https://radius.earendil.com/docs/roaming.md): remote access, devices, and machines
- [`apps/roam` README](https://github.com/earendil-works/pi/blob/main/apps/roam/README.md) (the `pi-roam` command, file layout) · [Terminal install](https://github.com/earendil-works/pi/blob/main/apps/roam/docs/install.md) (platforms, npm limits)
- [Writing a plugin](https://github.com/earendil-works/pi/blob/main/apps/roam/docs/writing-plugins.md) · [Recipes](https://github.com/earendil-works/pi/blob/main/apps/roam/docs/recipes.md) · [Built-in plugins](https://github.com/earendil-works/pi/tree/main/apps/roam/plugins), each with a README on its settings, roles, and rules
- [`@earendil-works/pi-roam` on npm](https://www.npmjs.com/package/@earendil-works/pi-roam) (needs Node.js 26.15.1+; the installer script bundles Node for you)
- Videos: [Meet Pi Roam](https://www.youtube.com/watch?v=X0r7XASi8yw) (19 min) · [Pi Roam Plugin Walkthrough](https://www.youtube.com/watch?v=_4m0BP7sQRQ) (12 min)

Community:

- [Hacker News launch thread](https://news.ycombinator.com/item?id=50993391): Earendil's developers answer questions on sandboxing, Pi CLI config, and Linux
- [pi-roam-gondolin](https://github.com/badlogic/pi-roam-gondolin) (micro-VM machines) · [pi-roam-approvals](https://github.com/badlogic/pi-roam-approvals) (shell rules) · [pi-roam-discord](https://github.com/badlogic/pi-roam-discord) (Discord bridge), all by Pi's author
- [Awesome Pi Roam Plugins](https://github.com/Zhuocheng-Lang/awesome-pi-roam-plugins): a community list that also names look-alikes that are not Pi Roam plugins

Not covered here: device policy (`/etc/pi/`), agent-to-agent networks, port forwards, canvas boards, restoring from backup, and the plugin API itself. See the plugin READMEs.

- [Related: Pi coding agent cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/pi-dev/pi-dev.md)
- [Related: Pi Durable cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/pi-durable/pi-durable.md)

</details>
