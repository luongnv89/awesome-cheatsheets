---
slug: superlogical-rex
title: Superlogical Rex — Terminal Multiplexer Cheatsheet
category: tool
subcategory: terminal-multiplexer
summary: Install Rex, now stable and free for everyone (macOS app, iPhone and iPad app, plus Linux, FreeBSD, and Windows servers), learn its session/window/block model, remap keys in a Lua init.lua, script layouts with the rex CLI and Lua, let coding agents drive Rex, restore sessions after restarts, and reach other Rex servers over SSH or Tailscale.
last_updated: 2026-12-04
stale_after_days: 30
upstream_version: "Rex Server 1.0.1 · Rex for iOS 1.0.0 · macOS app on the Stable channel (docs as of 2026-12-04)"
tags: [superlogical, rex, terminal, terminal-multiplexer, macos, linux, cli, lua, automation, agents, ios]
status: published
authors:
  - name: luongnv89
links:
  homepage: https://www.superlogical.com/
  docs: https://www.superlogical.com/rex/docs/installation
  announcement: https://www.superlogical.com/updates/rex-available-to-everyone
  changelog: https://www.superlogical.com/rex/changelog
  cli: https://www.superlogical.com/rex/docs/automate/cli
  cli-reference: https://www.superlogical.com/rex/docs/reference/cli
  config: https://www.superlogical.com/rex/docs/customize/config
  shell-scripting: https://www.superlogical.com/rex/docs/automate/shell-scripting
  lua-api: https://www.superlogical.com/rex/docs/reference/lua
  agent-skill: https://www.superlogical.com/rex/docs/automate/agent-skill
  session-restore: https://www.superlogical.com/rex/docs/features/session-restore
  remote-access: https://www.superlogical.com/rex/docs/linux/remote-access
  program-status: https://www.superlogical.com/rex/docs/build/program-status
---

# Superlogical Rex — Terminal Multiplexer Cheatsheet

**One-line:** Rex is the terminal multiplexer from Superlogical, the company co-founded by Ghostty creator Mitchell Hashimoto. Your sessions live on a Rex server, so you can close the app, restart the server, or reconnect from another device and pick up where you left off. Every part of it can be scripted through the `rex` CLI, Lua, and a self-documenting server API.

> [!WARNING]
> Rex left beta on **3 December 2026** and is available to everyone, with no waitlist, invite, or account: the **macOS app** (macOS 15+), the **iPhone and iPad app** (iOS 18+, App Store), and the **Linux, FreeBSD, and Windows servers**. Rex for Windows (its own native client) is still in alpha for testers who enroll through Discord, with a public release expected early 2027. A native Linux client is in development. Release notes for every app and server build are on the public [changelog](https://www.superlogical.com/rex/changelog); check `rex help`, `rex version`, and `rex api list` on your install.

## Prerequisites

- [ ] A Mac (macOS 15+) for the Rex app, or a Linux, FreeBSD, or Windows machine to run a Rex server that a client connects to
- [ ] Optional: an iPhone or iPad (iOS 18+) to reach your servers on the go
- [ ] For a remote server: SSH access to it (recommended), or a Tailscale account
- [ ] Optional: `jq`, for pulling IDs out of `--json` output in shell scripts
- [ ] Optional: Claude Code, Codex, OpenCode, or Pi, for the built-in agent skill

> [!NOTE]
> Rex is free, and Superlogical says it always will be. The app and server need no account, have no telemetry, and can be fully self-hosted. Discord is only needed for the Windows app alpha and the Community MCP (Step 5).

## Installation

The **macOS app** has no `curl`, Homebrew, or package-manager installer; download it from the [Installation page](https://www.superlogical.com/rex/docs/installation) and the app is the installer. The **iPhone and iPad** app is on the App Store. **Linux, FreeBSD, and Windows** servers install from Rex's own package repositories (commands below).

**macOS app:**

1. Download **Rex for macOS** from the [Installation page](https://www.superlogical.com/rex/docs/installation). Its in-app update channel defaults to Stable; you can switch to Preview or Snapshot in Settings or the command palette.
2. Install and launch the app. It starts its own local Rex server, so no setup is needed first.
3. Open a terminal in Rex. Every Rex terminal has `rex` on its `PATH` and sets `REX_BLOCK` and `REX_SERVER`. Check the CLI and server versions:

   ```bash
   rex version
   ```

   ```bash
   rex api call server.version
   ```

4. List the commands:

   ```bash
   rex help
   ```

**Linux, FreeBSD, and Windows servers:**

| Platform | Install | Then |
|---|---|---|
| Linux | `install.sh` (below), which adds the Rex repository to apt, dnf, zypper, pacman, or apk; or Nix/NixOS flake | `rex server install` (systemd user unit plus lingering, no sudo) |
| FreeBSD 14+ (server only) | `fetch -o - https://pkgs.superlogical.com/rex/install.sh \| sh`, run as root; adds the Rex repository to `pkg` | Upgrade with `pkg upgrade -r rex rex` (FreeBSD's own unrelated `rex` package has a higher version) |
| Windows 10 1809+ (server only) | WinGet (recommended, commands below), MSI, or zip | `rex server install` from an admin terminal. Packages never start a server on their own. |

Install on Linux:

```bash
curl -fsSL https://pkgs.superlogical.com/rex/install.sh | sh
```

Install on Windows. Run the first line in a terminal opened with **Run as administrator**, then open a new terminal so `rex` is on `PATH`:

```powershell
winget source add --name rex --arg https://pkgs.superlogical.com/rex/winget --type Microsoft.Rest --explicit
winget install Superlogical.RexServer --source rex --installer-type msi
```

Channels are `stable` (tagged releases, the default), `preview`, and `snapshot`. On Windows each channel is its own WinGet package (`Superlogical.RexServer`, `.Preview`, `.Snapshot`). The install script takes `--channel NAME`, `--tarball` (binary only, into `/usr/local/bin`, no services), and `--dry-run`, passed after `sh -s --`:

```bash
curl -fsSL https://pkgs.superlogical.com/rex/install.sh | sh -s -- --dry-run
```

Linux quickstart after installing, as the user you will connect as:

1. Start your personal server at boot and keep it running while you're logged out:

   ```bash
   rex server install
   ```

2. From your client, check that SSH finds `rex` on the server:

   ```bash
   ssh <USER>@<HOST> rex version
   ```

3. Connect from your client. In Rex for Mac you can instead choose **Add Remote Host…** and enter `ssh://<USER>@<HOST>`:

   ```bash
   rex -S ssh://<USER>@<HOST> ls
   ```

> [!TIP]
> Press `Cmd+Shift+P` to open the command palette. Every built-in and custom action is listed there, including **Install Rex for Agents** and **Add Remote Host…**.

> [!NOTE]
> If `rex` is missing or the wrong copy runs, a shell startup file probably reset `PATH`. Rex sets `REX_BIN_DIR` to the right directory, so put `export PATH="$REX_BIN_DIR:$PATH"` (guarded by `[ -n "$REX_BIN_DIR" ]`) at the end of `~/.zshrc` or `~/.bashrc`. Generate shell completion with `rex completion bash|zsh|fish|powershell|nu`.

Rex needs no configuration file. Add `init.lua` only when there is something you want to change (Step 2).

## Step-by-Step Setup & Optimization

### Step 1 — First session and the Rex object model

**Goal:** Know which session, window, and block you are in, and how CLI targets resolve · **Time:** ~10 min · **Level:** beginner

Rex has four kinds of objects. Every CLI command acts on one or more of them:

| Thing | What it is |
|---|---|
| **Session** | A group of related work, such as one project. The server keeps it running whether or not anything is looking at it. |
| **Window** | A tab within a session. It holds a layout of blocks. |
| **Block** | One application in a window. Today that is always a terminal. |
| **Client** | A program connected to the server, such as the macOS app. |

```mermaid
flowchart LR
  App["Client: Rex macOS app"] --> Server["Rex server"]
  CLI["rex CLI and Lua scripts"] --> Server
  Server --> Session["Session: one project"]
  Session --> Window["Window: a tab"]
  Window --> BlockA["Block: terminal"]
  Window --> BlockB["Block: terminal"]
```

1. List your sessions:

   ```bash
   rex ls
   ```

2. Show the session you are in:

   ```bash
   rex session inspect
   ```

3. Show the terminal you are typing in:

   ```bash
   rex block inspect
   ```

4. Print the context variables Rex sets in every terminal. With no target flags, commands act on this terminal's block and the session that holds it:

   ```bash
   echo "$REX_BLOCK" "$REX_SERVER"
   ```

5. Show who and where you are (identity, server, and Rex location):

   ```bash
   rex whoami
   ```

6. To act somewhere else, add a target flag: `-s` (session), `-w` (window), `-b` (block), `-C` (client, default from `REX_CLIENT`), or `-S` (server, default from `REX_SERVER`). For example, this types into the second tab of the `build` session:

   ```bash
   rex send -s build -w 2 'make test'
   ```

Anywhere a command takes a session, you can pass a block ID instead, so `-s "$REX_BLOCK"` always means the session of the terminal you're typing in. Rex resolves a target by trying, in order: a full ID (`session:01a1…`), a case-insensitive label (`build`), a 1-based position (`-w 2` is the second tab), and finally the last 4+ characters of an ID. If a target matches more than one thing, the command changes nothing, lists the matches, and exits with status `3`.

**Verify:** `rex ls` lists at least one session, and `rex block inspect` describes the terminal you ran it in.

> [!TIP]
> Labels are handy at a prompt, but they can change, and two things can share one. Scripts should save the IDs that `--json` returns.

> [!NOTE]
> The CLI docs now list only `REX_BLOCK` and `REX_SERVER`. The CLI reference still mentions `REX_SESSION` as a fallback, and a program keeps the `REX_SESSION` it started with even after its window moves to another session. Prefer `-s "$REX_BLOCK"`.

> [!TIP]
> Community tip ([LockeAG/rex-config](https://github.com/LockeAG/rex-config)): inherited context variables can mis-target `-b` when you drive a *different* session from inside a Rex tab. Clear them for that call: `env -u REX_SESSION -u REX_BLOCK rex …`.

### Step 2 — Make the keys your own in `init.lua`

**Goal:** A validated, reloaded `init.lua` with your shortcuts, sequences, and modes · **Time:** ~15 min · **Level:** intermediate

On macOS and Linux, Rex reads `$XDG_CONFIG_HOME/rex/init.lua`, or `~/.config/rex/init.lua` when that variable isn't set. On Windows it reads `%AppData%\rex\init.lua`. To use a different file, set `REX_CONFIG` in the environment of the **Rex server process**. The server reads the file, not the app. The file is Lua 5.1, and `require("keys")` loads `keys.lua` from the same directory.

1. Create the config directory:

   ```bash
   mkdir -p ~/.config/rex
   ```

2. Add single-key shortcuts to `~/.config/rex/init.lua`. The format is `rex.bind(key, action, args)`; `rex.unbind("cmd+d")` removes a binding, including a client default, so the key goes to the terminal:

   ```lua
   rex.bind("cmd+d", "pane.split", { direction = "right" })
   rex.bind("shift+cmd+d", "pane.split", { direction = "down" })
   rex.bind("cmd+e", "pane.zoom")
   ```

3. Optional: add tmux-style prefix sequences. Join the keys with `>`, and press `Escape` to cancel a sequence partway:

   ```lua
   rex.bind("ctrl+b>c", "client.tab.new")
   rex.bind("ctrl+b>n", "client.tab.next")
   rex.bind("ctrl+b>p", "client.tab.previous")
   -- % and " on a US layout
   rex.bind("ctrl+b>shift+5", "pane.split", { direction = "right" })
   rex.bind("ctrl+b>shift+'", "pane.split", { direction = "down" })
   rex.bind("ctrl+b>z", "pane.zoom")
   rex.bind("ctrl+b>x", "pane.close")
   -- Press Ctrl+B twice to send one to the terminal
   rex.bind("ctrl+b>ctrl+b", "pane.send_key", { key = "ctrl+b" })
   ```

4. Optional: add a key mode, where arrow keys resize panes until you press `Escape`. Prefix a key with the mode name and a slash (`resize/left`). Mode names use lowercase letters, digits, underscores, and hyphens:

   ```lua
   rex.mode("resize", { exclusive = true })
   rex.bind("cmd+r", "client.mode.enter", { name = "resize" })
   rex.bind("resize/left", "pane.resize", { direction = "left" })
   rex.bind("resize/right", "pane.resize", { direction = "right" })
   rex.bind("resize/up", "pane.resize", { direction = "up" })
   rex.bind("resize/down", "pane.resize", { direction = "down" })
   rex.bind("resize/shift+left", "pane.resize", { direction = "left", amount = 15 })
   rex.bind("resize/=", "pane.balance")
   rex.bind("resize/enter", "client.mode.exit")
   ```

5. Check the file without applying it. It reports counts such as `bindings`, `modes`, and `actions` (preview.25 and later also print `settings:` and `resume rules:`). Errors are reported as `init.lua:<LINE>`, and the command exits with status `1` on any error:

   ```bash
   rex config check
   ```

6. Apply the file. Rex doesn't watch the file, so reload after every edit:

   ```bash
   rex config reload
   ```

7. See what the running server loaded, with the file and line behind each binding, and each mode with its blocked keys:

   ```bash
   rex keymap
   ```

8. Actions come from the client, so look up their names and arguments on the connected app (`?` marks an optional argument):

   ```bash
   rex client ls
   ```

   ```bash
   rex -C <CLIENT_LABEL> actions
   ```

**Verify:** `rex keymap` lists each new binding with its `init.lua:<LINE>` source, and pressing `Cmd+D` splits the focused pane to the right.

More mode controls: `client.mode.enter` with `once = true` leaves the mode after one shortcut, `client.mode.exit_all` leaves every mode, `rex.unbind("resize/left")` removes **and blocks** that key in the mode, and `rex.unbind{ mode = "resize" }` removes the whole mode. `exclusive` is the only `rex.mode` option. To prune what a `require`d file bound, loop over `rex.bindings()` (filter with `rex.bindings{ action = "pane.split" }`) and pass entries to `rex.unbind`; these see only your config files, not client or app shortcuts.

> [!IMPORTANT]
> A key's meaning comes from three places, in rising priority: the client's defaults, then `init.lua`, then shortcuts set in the app (**Change Shortcut…**). If a binding in your file seems to do nothing, check whether the app has its own shortcut for that key.

> [!WARNING]
> A key either runs an action right away or starts a sequence, never both. The newer binding wins: `rex.bind("cmd+k", …)` followed by `rex.bind("cmd+k>s", …)` makes the first binding unreachable. Once `Ctrl+B` starts a sequence, it no longer reaches the terminal, so keep the `ctrl+b>ctrl+b` passthrough.

> [!NOTE]
> `rex config reload` must run on the server's machine. It is refused over a remote connection. If Lua can't parse the file (a syntax error), the server keeps the bindings from the last good load. A misspelled action name isn't an error in `rex config check`; the client reports it as a warning when it loads the keymap.

### Step 3 — Drive Rex from shell scripts

**Goal:** A one-command project layout whose terminals you can type into, read, and wait on · **Time:** ~15 min · **Level:** intermediate

1. Create a session named `api` that runs your editor:

   ```bash
   rex new api --cwd <PROJECT_DIR> -- nvim
   ```

2. Split a labeled shell below the editor, giving it 30% of the space:

   ```bash
   rex split -s api --split=below --ratio 30 --cwd <PROJECT_DIR> --label shell
   ```

3. Add a window that follows the logs, without moving focus:

   ```bash
   rex run -s api --label logs --focus=false -- tail -f <PROJECT_DIR>/app.log
   ```

4. Type a command into the shell. `rex send` doesn't press Enter:

   ```bash
   rex send -s api -b shell 'make test'
   ```

5. Press Enter in that shell:

   ```bash
   rex send-key -s api -b shell enter
   ```

6. Read a terminal's screen. Add `--unwrap` to join wrapped lines, or `--format html` / `--format vt` to keep styling:

   ```bash
   rex capture -s api -b logs --trim
   ```

7. Run a command and exit with its status:

   ```bash
   rex run --wait -- sh -c 'make build && make test'
   ```

8. In scripts, save the ID instead of relying on labels. If the tests fail or time out, zoom the split:

   ```bash
   block=$(rex split --keep-open --focus=false --json -- make test | jq -r '.block_ids[0]')
   rex wait --for 10m "$block" || rex zoom -b "$block" --on
   ```

**Verify:** `rex capture -s api -b logs --trim` prints the latest lines of `app.log`.

Options shared by `rex run` and `rex split`:

| Option | Does |
|---|---|
| `-- COMMAND` | Runs a command instead of an interactive shell |
| `--cwd DIR` | Sets the working directory |
| `--label TEXT` | Labels the new block |
| `--split DIRECTION` | Places the block `right`, `left`, `above`, or `below` its anchor |
| `--ratio PCT` | Gives the new block that percentage of the split |
| `--focus=false` | Leaves focus where it was |
| `--keep-open` | Keeps the terminal open after its command exits |
| `--wait` | Waits for the command and exits with its status |
| `--env NAME=VALUE` · `--env NAME` | Sets a variable in the new terminal, or copies it from your shell (repeatable; also on `rex new`). Values are saved with the terminal, so not for secrets |

> [!NOTE]
> Commands run with your login shell's environment, so `PATH` applies but aliases don't. Rex doesn't pass commands through a shell, so use `sh -c '…'` for pipes and `&&`. `rex send-key` uses the same key names as shortcuts, so `rex send-key ctrl+c` interrupts the running program. A terminal keeps about 64 MiB of scrollback; full-screen programs (editors, pagers, many TUIs) have none, so `rex capture` sees only their current screen.

> [!TIP]
> Community tip ([LockeAG/rex-config](https://github.com/LockeAG/rex-config)): to keep a tab open after its program exits, end the tab's shell command with `; exec $SHELL`, or use `--keep-open`.

### Step 4 — Custom actions, Lua scripts, and event handlers

**Goal:** Your own actions in the palette, plus scripts that build layouts, ask questions, and react to events · **Time:** ~20 min · **Level:** advanced

1. Define a custom action in `init.lua` and bind it. Custom action names use lowercase letters, digits, and underscores, with no dots. Dotted names such as `pane.split` belong to clients. Add `repeats = true` to re-run an action while its key is held:

   ```lua
   rex.action{
     name  = "scratch",
     title = "Open Scratch Window",
     run   = function(ctx, args)
       rex.session.new_window{
         layout = rex.layout.block{
           flavor = "com.superlogical.terminal.shell",
         },
       }
     end,
   }

   rex.bind("shift+cmd+n", "scratch")
   ```

2. Optional: ask the person a question in the command palette with `rex.ui.input` (a line of text) or `rex.ui.pick` (a list; `items`, `multiple`, `allow_other`). Both return `nil` plus a reason such as `cancelled` or `timeout` when there's no answer:

   ```lua
   rex.action{
     name  = "new_branch",
     title = "Git: New Branch…",
     run   = function(ctx, args)
       local name = rex.ui.input{ title = "New branch", value = "feature/" }
       if name == nil then return end
       rex.block.call("com.superlogical.terminal", "write", {
         data = "git switch -c " .. name .. "\r",
       })
     end,
   }
   ```

3. Reload so the actions show up in the palette and the CLI:

   ```bash
   rex config reload
   ```

4. Run one from the CLI:

   ```bash
   rex do scratch
   ```

5. While you iterate, run one action straight from the file without reloading the live config:

   ```bash
   rex do ~/.config/rex/init.lua --action scratch
   ```

6. Write a one-shot script, such as `htop.lua`:

   ```lua
   rex.session.new_window{
     layout = rex.layout.block{
       flavor  = "com.superlogical.terminal.shell",
       options = { command = { "htop" } },
     },
   }
   ```

7. Run it:

   ```bash
   rex do htop.lua
   ```

8. Run inline Lua. Whatever the script returns is printed as JSON:

   ```bash
   rex do -e 'return rex.call("session.list")'
   ```

9. Write a long-running handler, such as `label.lua`, which labels every terminal with its directory:

   ```lua
   rex.on("terminal.pwd_changed", function(ctx, ev)
     local dir = ev.pwd:match("([^/]+)/?$")
     rex.session.set_block_label{
       block_id = ctx.block_id,
       label    = dir,
     }
   end)
   ```

10. Run it across every session until you press `Ctrl+C`. Add `--for 10m` to stop after a set time, or `--fail-fast` to exit on the first handler error:

    ```bash
    rex do label.lua --all
    ```

**Verify:** `rex do scratch` opens a new shell window, and `rex actions` lists `scratch` and `new_branch`.

Pass script arguments as `key=value` pairs (`n=2` is a number, `on=true` a boolean), or as JSON with `--args '{…}'` or `--args @args.json`. Scripts read them from `rex.args`. Use `rex.wait(event, filter, timeout)` for "start, wait, then act" scripts, `rex.on` for handlers that fire every time, and `rex.after(seconds, fn)` / `rex.every(seconds, fn)` for timers (call `t:cancel()` to stop one). Run commands with `rex.exec{ "git", "status" }` (check `r.ok`, `r.code`, `r.stdout`) or stream them with `rex.exec.start`.

| Function | `init.lua` (load or action) | `rex do` script |
|---|---|---|
| `rex.bind`, `rex.mode`, `rex.host`, `rex.set` | Yes, at load | No effect |
| `rex.on` | Warning, never called | Yes |
| `rex.sleep`, `rex.wait`, `rex.after`, `rex.every` | Missing (`nil`) | Yes |
| `rex.exec`, `rex.exec.start` | Yes | Yes |
| `rex.ui.input`, `rex.ui.pick` | Only inside an action's `run` | Inside an action run with `rex do` |

> [!WARNING]
> Event names aren't checked, so a typo in `rex.on` registers a handler that never fires. `rex.ui.*` returns `nil, "failed"` in a function bound directly to a key, in `rex.on` handlers, under `pcall`, in an action run by `rex.invoke`, and at the top level of the config. An action has 30 seconds to finish (time waiting on a prompt doesn't count); use `rex.exec.start` with `detach = true` for longer commands.

> [!IMPORTANT]
> App actions such as `rex do pane.split direction=right`, and `rex.client.queue(...)` inside an action, ask the macOS app to act. The app accepts them only when **Remote Control** is on, in **Settings › General › Client Info**.

> [!CAUTION]
> Scripts run locally where `rex` runs, with Lua's standard library including `io` and `os`; only `io.popen` and `os.execute` are excluded (use `rex.exec`). Treat a `.lua` script like a shell script, and read it before you run it.

### Step 5 — Let coding agents drive Rex

**Goal:** An agent that opens panes, runs tests beside itself, and reads terminal screens · **Time:** ~10 min · **Level:** intermediate

1. Preview what setup would change:

   ```bash
   rex skill setup --dry-run
   ```

2. Install the skill and session hook for every agent Rex finds. It is safe to re-run after you install new agents. On macOS you can instead run **Install Rex for Agents** from the palette (`Cmd+Shift+P`):

   ```bash
   rex skill setup
   ```

3. Optional: have agents name the session after their task without being asked. This is opt-in, and re-running setup without the flag keeps your earlier choice:

   ```bash
   rex skill setup --session-naming
   ```

4. Optional: set up only the current repository instead of your account:

   ```bash
   rex skill setup --project
   ```

5. Approve the hook. In **Codex**, run `/hooks` and approve Rex's hook. **Claude Code** runs no hooks until you trust the folder it starts in.
6. Check the install state for each agent:

   ```bash
   rex skill status
   ```

7. Start a **new** agent session inside a Rex terminal, then ask things like *"Run the tests beside you and fix whatever fails"* or *"Start the dev server in another tab and tell me when it's ready."*
8. For agents without built-in support, have the agent run this command and follow the guide it prints:

   ```bash
   rex skill show
   ```

9. Optional, for Rex Discord members: add the community MCP server. It searches the Rex docs, the changelog, and past Discord discussions (it sits behind Discord OAuth). Name it `superlogical`, not `rex`, so it doesn't clash with the Rex skill and CLI:

   ```bash
   claude mcp add -s user --transport http superlogical https://www.superlogical.com/rex/community-mcp
   ```

**Verify:** `rex skill status` shows `current` for the skill, and for the hook where the agent supports one.

| Agent | `--agent` | Skill | Hook |
|---|---|---|---|
| Claude Code | `claude` | `~/.claude/skills/rex` | `~/.claude/settings.json` |
| Codex | `codex` | `~/.agents/skills/rex` | `~/.codex/hooks.json` |
| OpenCode | `opencode` | `~/.agents/skills/rex` | Not supported |
| Pi | `pi` | `~/.agents/skills/rex` | Not supported |

The hook tells the agent at session start that it runs in Rex and which session and terminal it is in. For Claude Code it also reports the session so it can resume after a server restart (Step 7).

Report status from your own long-running scripts with the **Program Status Protocol (OSC 7501)**. Rex shows a spinner on unfocused tabs, symbols for blocked states, and indicators in the session picker:

```bash
status() {
  printf '\e]7501;state=%s:msg=%s\e\\' "$1" "$(printf '%s' "$2" | base64 | tr -d '\n')"
}
status working "Syncing files"
rsync -a <SRC_DIR> <HOST>:<DEST_DIR> && status done "Files synced" || status error "rsync failed"
```

> [!TIP]
> The states are `idle`, `working`, `done`, `blocked` (with `kind=permission|question|auth`), and `error`; `clear` removes records. `working` and `blocked` clear when the process exits or the next shell prompt starts. `done` and `error` survive both, and the terminal decides when to stop showing them, for example when you return to that terminal and press a key. Lua scripts can react to `terminal.program_status_changed`.

> [!TIP]
> Community tip ([Mark Holton, "Exploring Rex (Part 1)"](https://holtonma.github.io/posts/exploring-rex-part-1-addressable-panes/)): when one agent hands work to another, pass results through files rather than `rex capture`; full-screen TUIs keep no scrollback, so earlier output is lost. When waiting for an agent, match on something the agent writes, not on prompt text, which can match before it has answered. Cap review loops at a set number of rounds, then hand off to a human.

> [!NOTE]
> Name the MCP server `superlogical`, not `rex`, so it doesn't clash with the Rex skill and CLI. To uninstall the skill and hooks Rex added, run `rex skill remove`. Other skills and settings are left alone.

### Step 6 — Connect other Rex servers and use the server API

**Goal:** Reach sessions on another machine over SSH or Tailscale, and call any server method directly · **Time:** ~20 min · **Level:** advanced

Rex trusts a caller based only on how they connect, so servers listen only locally by default. **SSH is the recommended remote path**: Rex runs your system `ssh` with your keys and config, and nothing but sshd listens on the network.

1. Save a host by label. Endpoints are tried in order:

   ```bash
   rex hosts add <HOST_LABEL> ssh://<USER>@<HOST>
   ```

2. Check which hosts answer from here:

   ```bash
   rex hosts check
   ```

3. List the sessions on that host:

   ```bash
   rex -S <HOST_LABEL> ls
   ```

4. Or declare the host in `init.lua` (fields: `label`, `endpoints` or `endpoint`, optional `id` and `icon`), then run `rex config reload`:

   ```lua
   rex.host{
     label     = "<HOST_LABEL>",
     endpoints = { "ssh://<USER>@<HOST>" },
   }
   ```

5. Optional: on the machine whose server you want to reach, let that server join your tailnet through Rex's built-in Tailscale (the machine needs no Tailscale install). Pick the device name first; without `--hostname` it is `rex`:

   ```bash
   rex server tailscale on --hostname <TAILNET_NAME>
   ```

6. Find the sign-in link on first use:

   ```bash
   rex server status
   ```

7. Find API methods by name:

   ```bash
   rex api list -q | grep label
   ```

8. Read a method's input and output schemas, plus examples:

   ```bash
   rex api describe session.new_split
   ```

9. Call a method. Unlike other commands, `rex api call` doesn't default to your session, so pass the current block, which names its session:

   ```bash
   rex api call -s "$REX_BLOCK" session.view | jq '.windows | length'
   ```

**Verify:** `rex hosts check` shows `reachable` for `<HOST_LABEL>`, and `rex -S <HOST_LABEL> ls` lists that machine's sessions.

Endpoint address forms (for `-S`, `rex hosts add`, `rex.host`, and **Add Remote Host…** in the Mac app):

| Form | Use |
|---|---|
| `ssh://[USER@]HOST[:PORT][/SOCKET]` | Recommended. Finds or starts the SSH user's personal server. |
| `https://<NAME>.<TAILNET>.ts.net` | Built-in Tailscale or Tailscale Serve |
| `http://<IP>:7297` | Plain HTTP or another VPN (needs `--allow-anonymous` on the server) |
| `unix://<SOCKET_PATH>` | Works only on a device where that path exists |
| bare `HOST` | Tries HTTPS on 443, then HTTPS on 7297, then HTTP on 7297 |

A value passed to `-S` that includes a port is always an address, not a host label. `rex hosts` is a group: `list`, `add`, `edit`, `remove`, `check`. `rex home` shows the server this device follows for hosts and shortcuts; change it with `rex home set <ENDPOINT>` or `rex home unset`.

> [!WARNING]
> **Never expose a Rex server publicly.** A connection can do anything the server can, including starting programs as its account. A plain-HTTP listener (`--extra-listen :7297 --allow-anonymous`) checks no identity, so everyone who can reach the port has full access; use it only on a network you completely control. `rex server tailscale on` lasts until the server restarts; start the server with `--tailscale` (on Windows, `rex server install -- --tailscale`) to keep it. Your tailnet needs MagicDNS and HTTPS certificates turned on.

> [!TIP]
> Community tip ([Classmethod DevelopersIO](https://dev.classmethod.jp/en/articles/reona-superlogical-rex-beta-try/)): turning on Tailscale HTTPS certificates publishes device names in public Certificate Transparency logs, tailnet-wide, so choose a harmless `--hostname` before enabling it.

> [!NOTE]
> The docs disagree on host syncing. The CLI reference says hosts go to your home server so every device following that home sees them; the Remote Access page says `rex hosts` is CLI-only and doesn't sync to the GUI or across machines. Check on your build. On Linux, run `loginctl enable-linger` (`rex server install` does this) or logging out kills your personal server's sessions.

> [!TIP]
> The CLI and Lua APIs are generated from the API of the server you're connected to, so `rex api list --json` always matches your build. In Lua, `rex.server("<HOST_LABEL>")` returns a handle whose `session`, `block`, and `call` functions go to that server.

### Step 7 — Session restore and resume rules

**Goal:** Sessions, tabs, panes, and trusted agents come back after a server restart · **Time:** ~10 min · **Level:** intermediate

Restarting a client restores everything, because the server holds the state. Restarting the **server** restores sessions, tabs, and panes with their labels; each program then restarts if it supports the Program Resume Protocol (OSC 7577) or matches a `detect` resume rule, and otherwise you get your shell in the last working directory.

> [!NOTE]
> Session Restore and resume rules need Rex Server 0.1.0-preview.25 or later (every 1.0 server has them). After the app updates, the running server keeps its old version until it restarts, so check `rex api call server.version`, not only `rex version`.

| Program | Resumes |
|---|---|
| Claude Code | Yes, through the hook from `rex skill setup` |
| Pi | From its first release after 1.6.1 |
| Mistral Vibe | Yes, from Vibe 3.2.0 (`vibe --resume <id>`) |
| Codex, OpenCode, Gemini CLI, Copilot CLI, Crush | Not yet (Rex ships rules, but nothing reports) |

1. Make sure the agent hook is installed (Step 5), then start Claude Code in a Rex terminal.
2. Optional: narrow the built-in trust rules in `init.lua`. For example, resume Claude Code only under `~/code`, bring it back without `--dangerously-skip-permissions`, and never resume Codex:

   ```lua
   rex.set("resume.trust.claude.dir", "~/code")
   rex.set("resume.trust.claude.flags.--dangerously-skip-permissions", "drop")
   rex.set("resume.trust.codex", false)
   ```

3. Check the rules in force, then reload:

   ```bash
   rex config check
   ```

   ```bash
   rex config reload
   ```

4. From inside a terminal, see what a restart would resume:

   ```bash
   rex block call -b "$REX_BLOCK" program_resume_records
   ```

5. After a restart, read what the server did with each saved program:

   ```bash
   rex server logs
   ```

**Verify:** On a build with Session Restore, `rex block call -b "$REX_BLOCK" program_resume_records` in a Claude Code pane shows a record with `"trusted":true`.

To carry an environment variable over to the resumed program, keep it in a trust rule: `rex.set("resume.trust.<RULE>.env.<VAR>", "keep")`. The built-in rules already keep `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `PI_CODING_AGENT_DIR`, `GEMINI_CLI_HOME`, `OPENCODE_DB`, and `CRUSH_DATA_DIR`, and `rex config check` lists what each rule keeps. `rex.set("resume.defaults", false)` turns off every built-in rule (sessions still restore). Start a server without saved sessions with `rex server run --restore=false`, or delete them with `rex server stop --discard`. An untrusted record carries an `untrusted_reason` such as `no_rule`, `dir_not_allowed`, or `flag_not_listed`.

> [!WARNING]
> Saved resume commands are stored in plain text (`0600`) under the server's state directory (`~/Library/Application Support/rex` for the Mac app), including any flags the rule keeps, such as a system prompt. Rex never tries to resume the same program twice, and `rex server stop` ends every program in its sessions.

## Best Practices

### Do

- ✅ Start without a config file. Add `init.lua` only to change something, and run `rex config check` before every `rex config reload`.
- ✅ Split large configs with `require("keys")`. Errors then name the file they came from (`keys.lua:2`).
- ✅ Look up action names on the running app (`rex -C <CLIENT_LABEL> actions`) instead of guessing; the list depends on the client.
- ✅ Define a custom action, not a bare Lua function binding, for anything you want in the palette, on the CLI (`rex do`), on a key, or that asks with `rex.ui.*`.
- ✅ Declare `args` types on custom actions, so `rex do` rejects a misspelled argument instead of running.
- ✅ Make exclusive key modes (`rex.mode("resize", { exclusive = true })`), so stray keys don't type into a terminal while you resize.
- ✅ In scripts, capture IDs with `--json | jq` and use them as targets. Labels can change or collide.
- ✅ Use `-s "$REX_BLOCK"` when you need the current session explicitly, such as with `rex api call`.
- ✅ Prefer a Lua script over a long shell pipeline. It uses one server connection and needs no JSON parsing.
- ✅ Check the second return value of Lua API calls (`local w, err = …`). A failed call returns `nil` and a message instead of raising.
- ✅ Re-run `rex skill setup` after you install a new agent, and start a fresh agent session afterward. The hook runs only at session start.
- ✅ Reach remote servers over `ssh://` first; it reuses your SSH keys and identifies callers.
- ✅ Tighten resume trust rules (`resume.trust.claude.dir`, `"drop"` for risky flags) before you rely on Session Restore.
- ✅ Emit OSC 7501 `done` or `error` right before a long script exits, so the result stays visible in the tab and session picker.

### Don't

- ❌ Don't expect edits to `init.lua` to apply on save. Rex doesn't watch the file.
- ❌ Don't run `rex config reload` over a remote connection. It must run on the server's machine.
- ❌ Don't set `REX_CONFIG` in your interactive shell and expect it to work. The server process must see it.
- ❌ Don't bind a key both as an action and as the start of a sequence. The newer binding hides the older one.
- ❌ Don't put `rex.on` handlers or timers in `init.lua`. Run them with `rex do <SCRIPT>.lua --all`.
- ❌ Don't use `io.popen` or `os.execute` in Rex Lua. They're excluded; use `rex.exec`.
- ❌ Don't forget `-s "$REX_BLOCK"` with `rex api call` inside a Rex terminal.
- ❌ Don't expect app actions from the CLI (`rex do pane.split`, `rex.client.queue`) to work until Remote Control is on in the app settings.
- ❌ Don't open a plain-HTTP listener (`--allow-anonymous`) on a network you don't fully control, and never expose a Rex server to the internet.
- ❌ Don't run `rex server stop` mid-task. Stopping the server ends every program in its sessions.

## Quick Command Reference

Orient yourself:

| Command | Use |
|---|---|
| `rex ls` · `rex ls --json` | List sessions (JSON includes full IDs) |
| `rex session inspect` · `rex block inspect` | Show the current session or terminal |
| `rex client ls` | List connected clients (label, kind, principal, ID) |
| `rex whoami` | Your identity, server, and Rex location |
| `rex version` · `--json` | CLI version, commit, build date, API revision |
| `rex help` · `rex help <COMMAND>` | All commands · one command's details |
| `rex completion bash\|zsh\|fish\|powershell\|nu` | Generate shell completion |

Build layouts and interact:

| Command | Use |
|---|---|
| `rex new <LABEL> --cwd <DIR> -- <CMD>` | New session with one window and one terminal |
| `rex run -s <SESSION> --label <LABEL> -- <CMD>` | New window with a terminal |
| `rex split --split=below --ratio 30 -- <CMD>` | New terminal beside an existing one |
| `rex zoom -b <BLOCK> --on` | Zoom a block to fill its window |
| `rex send -b <BLOCK> '<TEXT>'` · `printf '<TEXT>\n' \| rex send -b <BLOCK>` | Type text (no automatic Enter) |
| `rex send-key -b <BLOCK> enter` · `rex send-key ctrl+c` | Press keys |
| `rex capture -b <BLOCK> --trim` · `--unwrap` · `--format html\|vt` | Read a terminal's screen |
| `rex run --wait -- <CMD>` · `rex wait --for 10m <BLOCK>` | Wait for a command or block and use its exit status |
| `rex events -s <SESSION>` · `--json` | Stream events (JSON lines, ready for `jq`) |

Config and keys:

| Command | Use |
|---|---|
| `rex config check` · `rex config check <PATH>` | Validate your config, or a draft file |
| `rex config reload` | Apply `init.lua` (same machine as the server) |
| `rex keymap` | Merged bindings and modes, with their source lines |
| `rex actions` · `rex -C <CLIENT_LABEL> actions` | Custom actions on the server · a client's built-in actions |

Key syntax in `rex.bind`:

| Form | Example |
|---|---|
| Modifiers + key (any order, any case) | `shift+cmd+d` = `Cmd+Shift+D` |
| Modifier aliases | `cmd` = `command`/`super`/`meta`/`win` · `ctrl` = `control` · `alt` = `opt`/`option` |
| Unshifted key | `cmd+shift+=` (not `cmd++`) |
| Physical key, independent of layout | `ctrl+[KeyA]`, `[Digit1]`, `[ArrowLeft]` |
| Sequence | `ctrl+b>c`, `ctrl+x>ctrl+k>s` |
| Key in a mode | `resize/left`, `resize/g>g` |
| Remove | `rex.unbind("cmd+d")` · `rex.unbind("resize/left")` (blocks it) · `rex.unbind{ mode = "resize" }` |

Lua and actions:

| Command | Use |
|---|---|
| `rex do <ACTION> key=value` | Run a custom or app action |
| `rex do ./<SCRIPT>.lua` · `rex do -e '<LUA>'` · `rex do - < <SCRIPT>.lua` | Run a script from a file, inline, or stdin |
| `rex do <SCRIPT>.lua --args @args.json` | Pass arguments as JSON |
| `rex do <SCRIPT>.lua --all` · `--for 10m` · `--fail-fast` | Event scripts: every session · time limit · stop on first error |
| `rex do ~/.config/rex/init.lua --action <ACTION>` | Try an action without reloading |

Servers, hosts, and files:

| Command | Use |
|---|---|
| `rex hosts` · `list` · `add <LABEL> <ENDPOINT>` · `edit` · `remove` · `check` | Manage the hosts you pass to `-S` |
| `rex home` · `rex home set <ENDPOINT>` · `rex home unset` | Show or choose the server this device follows for hosts and shortcuts |
| `rex server status` · `logs` · `stop` · `stop --discard` | Server state, logs, stop (ends every program), delete saved sessions |
| `rex server install` · `--user` · `ssh://<USER>@<HOST>` | Start your server at boot (Linux systemd, Windows Service); over SSH, install Rex there too |
| `rex server tailscale on --hostname <NAME>` · `off` · `pair` | Built-in Tailscale (runtime only) |
| `rex forward new -L <PORT>:<HOST>:<HOSTPORT>` · `rex forward open <PORT>` · `rex forward ls` | Forward TCP ports through a Rex server, like `ssh -L`/`-R` |
| `rex forward ssh-agent` · `--agent <SOCKET>` | Let ssh and git in every terminal of the session use your local SSH agent, like `ssh -A` (not on Windows) |
| `rex cp <FILE> :<DIR>/` · `rex cp -r ./<DIR> <HOST_LABEL>:<PATH>` | Copy files to or from a server |
| `rex open <URL_OR_FILE>` · `--client <CLIENT>` | Open a link or file on the machine running the Rex app; localhost links are forwarded first. Linux servers set `BROWSER=rex-open` in new terminals (turn off with `REX_BROWSER=off` in the server's environment) |

Server API:

| Command | Use |
|---|---|
| `rex api list` · `-q` · `--json` | All methods (and block methods) · names only · full schemas |
| `rex api describe <METHOD>` | Input/output schema and examples |
| `rex api call server.version` | Server version and platform |
| `rex api call -s "$REX_BLOCK" <METHOD> '<JSON>'` · `@file.json` · `-` | Call with inline, file, or stdin arguments |

Agents:

| Command | Use |
|---|---|
| `rex skill setup` · `--agent <NAME>` · `--project` · `--session-naming` · `--dry-run` · `--force` · `--json` | Install the skill and hook |
| `rex skill status` | `current` / `outdated` / `missing` / `foreign` / `unreadable` / `unsupported` |
| `rex skill show` | Print the guide for any other agent |
| `rex skill remove` | Remove only what Rex installed |

Global options: `-S` server · `-C` client · `--timeout` (default `10s`) · `--autostart` (default `true`) · `--color auto|always|never` · `-v` (repeatable).

Exit statuses: `0` success · `1` failed · `2` invalid command line · `3` target not found or ambiguous · `4` server unreachable · `130` interrupted. `rex wait` and `rex run --wait` exit with the program's own status; waiting on a target that has already closed exits `3`.

## Expected Outcomes

- A stable Rex install (the macOS app, plus the iPhone/iPad app or a Linux, FreeBSD, or Windows server if you have one) where sessions survive closing the app, and you can find your way around sessions, windows, blocks, and clients from the CLI.
- An `init.lua` with your own shortcuts, tmux-style prefix sequences, and an exclusive resize mode, validated by `rex config check` and inspected with `rex keymap`.
- Shell scripts that build a project layout in one command, type into and read terminals, and branch on exit statuses using saved block IDs.
- Custom actions available from the palette, keys, and `rex do`, including ones that ask questions with `rex.ui.input`/`rex.ui.pick`, plus Lua event handlers and timers.
- Claude Code, Codex, OpenCode, or Pi agents that know they are in Rex and can open splits, run tests beside themselves, and read the results.
- Sessions, tabs, panes, and Claude Code conversations that come back after a server restart, under trust rules you chose.
- Saved hosts reachable over SSH or built-in Tailscale, with no anonymous listener exposed, and long-running scripts that report status through OSC 7501.

## Reference

<details>
<summary>Sources & deeper reading</summary>

Official sources (Superlogical):

- [Superlogical homepage](https://www.superlogical.com/): the company's "multiplexer for all work" plan and team
- [Rex is now available to everyone](https://www.superlogical.com/updates/rex-available-to-everyone) (2026-12-03): end of beta, platforms, pricing, Windows and Linux client roadmap
- [Public testing is beginning](https://www.superlogical.com/updates/public-testing-beginning) (2026-10-05): the original beta announcement
- [Changelog](https://www.superlogical.com/rex/changelog): release notes for Rex for Mac, iOS, Windows, and Rex Server (Server 1.0.0 and 1.0.1 shipped 2026-12-03)
- Install: [Installation](https://www.superlogical.com/rex/docs/installation) · [Linux](https://www.superlogical.com/rex/docs/linux/installation) · [FreeBSD](https://www.superlogical.com/rex/docs/freebsd/installation) · [Windows](https://www.superlogical.com/rex/docs/windows/installation) · [Running on Windows](https://www.superlogical.com/rex/docs/windows/running) · [Upgrading](https://www.superlogical.com/rex/docs/linux/upgrading) · [Server modes](https://www.superlogical.com/rex/docs/linux/server-modes)
- Customize: [Configuration file](https://www.superlogical.com/rex/docs/customize/config) · [Keyboard shortcuts](https://www.superlogical.com/rex/docs/customize/keyboard-shortcuts) · [Key sequences](https://www.superlogical.com/rex/docs/customize/key-sequences) · [Key modes](https://www.superlogical.com/rex/docs/customize/key-modes) · [Custom actions](https://www.superlogical.com/rex/docs/customize/actions) · [Custom UI](https://www.superlogical.com/rex/docs/customize/custom-ui) · [Resume rules](https://www.superlogical.com/rex/docs/customize/resume-rules)
- Features: [Session restore](https://www.superlogical.com/rex/docs/features/session-restore) · [Remote access](https://www.superlogical.com/rex/docs/linux/remote-access)
- Automate: [The CLI](https://www.superlogical.com/rex/docs/automate/cli) · [Agents](https://www.superlogical.com/rex/docs/automate/agent-skill) · [Lua scripts](https://www.superlogical.com/rex/docs/automate/lua-scripts) · [Lua events](https://www.superlogical.com/rex/docs/automate/lua-events) · [Shell scripting](https://www.superlogical.com/rex/docs/automate/shell-scripting) · [Server API](https://www.superlogical.com/rex/docs/automate/server-api)
- Build: [Program Status Protocol (OSC 7501)](https://www.superlogical.com/rex/docs/build/program-status), revision 0.4 (2026-10-10) · [Program Resume Protocol (OSC 7577)](https://www.superlogical.com/rex/docs/build/program-resume), revision 0.5 (2026-11-25)
- Reference: [CLI](https://www.superlogical.com/rex/docs/reference/cli) · [Lua API](https://www.superlogical.com/rex/docs/reference/lua) · [Events](https://www.superlogical.com/rex/docs/reference/events) · [Mac settings](https://www.superlogical.com/rex/docs/reference/mac-settings) · [Mac actions](https://www.superlogical.com/rex/docs/reference/mac-actions)
- Community: [Community MCP](https://www.superlogical.com/rex/docs/community/community-mcp) (requires Rex Discord membership)
- Version notes: the 1.0 changes summarized here (`--env`, `rex forward ssh-agent`, `rex open`/`rex-open`, resume `env` keep rules, Mistral Vibe resume) come from the public changelog and docs as of 2026-12-04 (Server preview.26 through 1.0.1), not from a local 1.0 install.

Community sources (not official; tips labeled "Community tip" above):

- [Mark Holton, "Exploring Rex (Part 1)"](https://holtonma.github.io/posts/exploring-rex-part-1-addressable-panes/) (2026-11-27): file-based agent handoff, waiting on agent output
- [LockeAG/rex-config](https://github.com/LockeAG/rex-config): `; exec $SHELL`, `env -u REX_SESSION -u REX_BLOCK` targeting
- [Classmethod DevelopersIO, "Trying Out the Beta Version of Superlogical's Rex"](https://dev.classmethod.jp/en/articles/reona-superlogical-rex-beta-try/) (2026-10-31): Tailscale HTTPS and Certificate Transparency logs

Omitted areas (see the docs): floating layers, detaching and moving blocks, `rex window`/`rex block` subcommands, Linux shared and login servers, Tailscale Serve and tailnet listeners, writing custom resume rules with `detect`, OSC 7577 details, `rex terminfo`, and iOS settings.

- [Related: Herdr agent multiplexer cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/herdr/herdr.md)
- [Related: Claude Code cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/claude-code/claude-code.md)

</details>
