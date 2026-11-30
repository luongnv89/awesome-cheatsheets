---
slug: pi-durable
title: Pi Durable — Durable Agent Harness Cheatsheet
category: tool
subcategory: agent-framework
summary: Build long-running agents with Pi Durable, Earendil's experimental TypeScript harness that commits every model turn, tool call, and app state to storage so runs survive crashes, then add tools, subagents, durable sleeps and signals, approval gates, compaction, multiplayer views, and Cloudflare Durable Objects.
last_updated: 2026-11-30
stale_after_days: 30
upstream_version: "pi-durable 1.7.x"
tags: [pi-durable, pi, earendil, agent-harness, durable-agents, typescript, crash-recovery, subagents, signals, compaction, cloudflare-durable-objects, proactive-agents]
status: published
authors:
  - name: luongnv89
links:
  homepage: https://earendil.com/posts/pi-durable/
  repo: https://github.com/earendil-works/pi/tree/v1.7.0/packages/durable
  docs: https://github.com/earendil-works/pi/blob/v1.7.0/packages/durable/README.md
  examples: https://github.com/earendil-works/pi/tree/v1.7.0/packages/durable/test/examples
  npm: https://www.npmjs.com/package/@earendil-works/pi-durable
  cloudflare: https://developers.cloudflare.com/agents/harnesses/pi/
  video: https://youtu.be/DNDYYHsypZg
  demo: https://github.com/disler/durable-pi
---

# Pi Durable — Durable Agent Harness Cheatsheet

**One-line:** Pi Durable is a small TypeScript library for agents that keep running: every model turn, tool call, and piece of app state is committed to storage before it is shown, so when the process dies, reopening the storage carries on from the last checkpoint, and work that waits for a person, a webhook, or a deadline holds no process meanwhile.

## Prerequisites

- [ ] Node.js `>=22.19.0` (the package's `engines` floor), or another runtime with a storage adapter: Bun through the portable SQLite/JSONL cores, a browser through IndexedDB, or Cloudflare Durable Objects
- [ ] An ESM TypeScript project (`"type": "module"`)
- [ ] An API key for a `@earendil-works/pi-ai` provider, such as `OPENAI_API_KEY` for `openaiProvider()`
- [ ] Optional: a Pi checkout, to run the 40+ official examples
- [ ] Optional for Cloudflare: a Workers project with a SQLite-backed Durable Object, and Agents SDK (`agents`) 0.34.0 or later
- [ ] Optional for the community demo (`disler/durable-pi`): Node.js 24, [`just`](https://github.com/casey/just), `zsh`, and an `OPENROUTER_API_KEY`

> [!NOTE]
> Pi Durable doesn't replace the Pi coding agent ([`pi-dev`](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/pi-dev/pi-dev.md)). Use the coding agent when one person drives a terminal and restarts it by hand after a crash. Use Pi Durable when the agent has to outlive the terminal: Slack bots, triage daemons, long jobs, agents that wait hours for an approval, several people steering one conversation, or agents running in a container or Durable Object.

> [!WARNING]
> The package is **experimental**: "The API changes without notice between releases." Minor releases also change what is stored: 1.4.0 migrates SQLite storage to schema version 2, which 1.3.0 cannot open, and 1.6.0 stores tool and generation tasks in versions an older Harness will not run. Pin exact versions, roll forward only, and re-read the CHANGELOG before each upgrade.

## Installation

1. Add the harness, the model layer (`pi-ai`), the cancellation/document layer (`chord`), and `pi-schema`, which builds tool and signal schemas:

   ```bash
   npm install @earendil-works/pi-durable @earendil-works/pi-ai @earendil-works/chord @earendil-works/pi-schema
   ```

2. Export the provider key that `openaiProvider()` reads:

   ```bash
   export OPENAI_API_KEY="<OPENAI_API_KEY>"
   ```

3. Optional: clone Pi at the tag that matches your npm version, so you can run the examples:

   ```bash
   git clone https://github.com/earendil-works/pi.git
   cd pi
   git checkout v1.7.0
   npm install && npm run build
   ```

4. Run one example from the package directory. Most examples use the faux provider, so they need no key:

   ```bash
   cd packages/durable
   node --conditions=source --experimental-strip-types test/examples/13-chat.ts
   ```

5. Optional: run the launch demos, a small coding agent and a vacation planner, from the repo root. They exist only at tag `v1.0.0`:

   ```bash
   cd ../..
   git checkout v1.0.0
   npm install && npm run build
   node packages/coding-agent/src/experimental/durable/main.ts
   ```

   ```bash
   node packages/coding-agent/src/experimental/vacation/main.ts
   ```

   Switch back with `git checkout v1.7.0 && npm install && npm run build` before running the numbered examples the later Verify lines cite.

6. Optional: install the community demo from the IndyDevDan video, a network of durable agents with web, terminal, and `curl` clients. Clone it outside the Pi checkout, and set `OPENROUTER_API_KEY` in `.env` after the copy:

   ```bash
   git clone https://github.com/disler/durable-pi.git
   cd durable-pi
   cp .env.example .env
   cp dpi-network.example.yaml dpi-network.yaml
   just install
   just net up local
   just hub build
   ```

   Then run this machine's device server, and in a second terminal the web UI on `http://localhost:4781`:

   ```bash
   just backend run
   ```

   ```bash
   just hub start
   ```

> [!IMPORTANT]
> `disler/durable-pi` is a community demo pinned to **pi-durable 1.0.3**. Its code predates 1.5 (TypeBox schemas, `content` tool results, `watchEvents()`, polling approvals), so read it for patterns, not for API. Every snippet in this sheet follows the 1.7 README.

> [!TIP]
> The launch post puts the package at about 15k lines without tests (as of v1.0), small enough for your coding agent to read. Point the agent at `packages/durable` (README, CHANGELOG, and `test/examples`) at the tag you installed, and let it build on top.

## Step-by-Step Setup & Optimization

### Step 1 — First answered prompt

**Goal:** A harness that runs one durable question-and-answer turn · **Time:** ~10 min · **Level:** beginner

1. Save the official quick start as `quickstart.ts`. `MemoryStorage` persists nothing, which is fine for a first run:

   ```ts
   import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
   import { createModels } from "@earendil-works/pi-ai/models";
   import { openaiProvider } from "@earendil-works/pi-ai/providers/openai";
   import { AssistantEntry, createRegistry, Harness, MemoryStorage } from "@earendil-works/pi-durable";

   const context = BACKGROUND_CONTEXT; // never cancels
   const models = createModels();
   models.setProvider(openaiProvider()); // reads OPENAI_API_KEY

   const harness = await Harness.open(new MemoryStorage(), { models, registry: createRegistry() }, context);
   const root = await harness.root(context, { agent: { model: { provider: "openai", modelId: "<MODEL_ID>" } } });

   const submission = await root.submit({ type: "input", content: "What is the capital of France?" }, context);
   const settled = await submission.wait(context);
   if (settled.status === "done" && settled.type === "input") {
   	const answer = await root.commit((tx) => tx.entry(AssistantEntry, settled.answer), context);
   	console.log(answer?.model?.[0]);
   }
   await harness.close(context);
   ```

2. Run it. Node ≥22.19 (the package floor) runs `.ts` files directly:

   ```bash
   node quickstart.ts
   ```

3. Learn the flow, because every later step builds on it. `submit(input)` writes `pi.user`. A `pi.generation` task calls the model and appends `pi.assistant` with any tool calls. One `pi.tool` task per call writes `pi.tool-result`, and the next generation appends the answer. `wait()` settles as `done` or `unanswered` (with a reason).

**Verify:** the script logs an assistant message. In a Pi checkout, `13-chat.ts` prints an `answer:` line and a `transcript:` list of entry kinds.

> [!TIP]
> Every async call takes a Chord `Context` for cancellation. Cancelling a `wait()` stops only the wait, never the work.

### Step 2 — Make it durable: storage, resume, crash loops

**Goal:** Conversations and unfinished runs that survive a restart, without crash-looping · **Time:** ~15 min · **Level:** beginner

1. Swap `MemoryStorage` for SQLite, then call `resume()` to continue work the last process left behind:

   ```ts
   import { openNodeSqliteStorage } from "@earendil-works/pi-durable/storage/sqlite/node";

   const registry = createRegistry();
   const harness = await Harness.open(await openNodeSqliteStorage("./agent.sqlite"), { models, registry }, context);
   const root = await harness.root(context); // the same root as last time
   harness.resume(); // continue any run left unfinished
   ```

2. Give every submission that might be retried a stable `requestId`. A retry after a crash then returns the original submission instead of asking twice:

   ```ts
   const job = { type: "input", content: "Fix the flaky login test", requestId: "job-42" } as const;
   const settled = await (await root.submit(job, context)).wait(context);
   ```

3. Get a submission back after a restart with `harness.submission(id, context)`, then `wait()` on it.
4. Pick the backend deliberately. Use SQLite for long-running agents. JSONL, `openNodeJsonlStorage(directory, context)`, writes append-only files and accepts `{ fsync: true }`, but keeps the whole history in memory. In a browser, use `IndexedDbStorage` with one owner at a time. Use `MemoryStorage` for tests only.
5. Reopen on failure. A storage error closes the harness by itself (pending waits reject with `SessionFailed`), and `harness.closed` tells you when:

   ```ts
   harness.closed.then((end) => {
   	if (end.kind === "failed") reopen(end.error); // reopen: your restart function
   });
   ```

6. Route reports through one callback. `onReport(report)` gets one tagged object, such as `report.kind === "storage_failed"` (restart with `report.error`), `task_faulted`, `task_interrupted`, `extension_error`, or `host_error`.
7. Know the crash-loop guard. A task cut off by crashes `settings.restartLimit` times in a row (default 5) ends instead of running again: a tool call gets a `restart_limit` error result, and a run ends with `docs["pi.live"].runFailure` reason `restart_limit`, or `interrupted` when the model request kept dying.
8. Show a session another process drives with `readOnly: true`. Open JSONL storage read-only too, because a writable JSONL open repairs files the writer may be appending to:

   ```ts
   import { openNodeJsonlStorage } from "@earendil-works/pi-durable/storage/jsonl/node";

   const storage = await openNodeJsonlStorage("./agent-log", context, { readOnly: true });
   const viewer = await Harness.open(storage, { models, registry, readOnly: true }, context);
   ```

**Verify:** after a restart, `harness.root(context)` returns the same `root.id`, and resubmitting with the same `requestId` returns the same submission id. In a Pi checkout, `12-recovery.ts` prints `closed; saved checkpoint:` and then `after reopen:`.

> [!WARNING]
> One process writes a storage at a time, and there is no cross-process locking; other processes attach as read-only viewers. SQLite runs in WAL mode with `synchronous = NORMAL`, so commits survive a process crash, but the newest commit can be lost on power or host failure. Streamed answers and tool output reach storage up to `settings.progress.persistWithinMs` (default 1,000 ms) after watchers see them, so a crash can lose about a second of streamed output.

### Step 3 — Tools, an execution environment, and tool composition

**Goal:** A coding-capable agent whose tools are crash-safe, composable, and reachable through scripts and search · **Time:** ~30 min · **Level:** intermediate

1. Install the built-in `read`, `write`, `edit`, and `bash` tools, and build an environment from each conversation's `cwd`:

   ```ts
   import { NodeExecutionEnv } from "@earendil-works/pi-durable/env/node";
   import { CodingTools } from "@earendil-works/pi-durable/tools";

   const registry = createRegistry();
   registry.install(CodingTools);

   const env = ({ cwd }: { cwd?: string }) => new NodeExecutionEnv({ cwd: cwd ?? process.cwd() });
   const harness = await Harness.open(storage, { models, registry, env }, context);
   ```

2. Define your own tools with a JSON Schema built with `@earendil-works/pi-schema`. Set `replay: "safe"` **only** when running the tool twice is harmless:

   ```ts
   import { obj, str } from "@earendil-works/pi-schema";
   import { defineExtension, defineTool } from "@earendil-works/pi-durable";

   const searchIssues = defineTool({
   	name: "search_issues",
   	description: "Search the issue tracker",
   	parameters: obj({ query: str() }),
   	replay: "safe", // read-only, so a rerun after a crash is fine
   	execute: async (args, api) => {
   		api.output(`searching for ${args.query}\n`); // streamed to every watching client
   		// tracker: your own issue-tracker client
   		return { output: [{ type: "text", text: await tracker.search(args.query) }] };
   	},
   });
   registry.install(defineExtension({ name: "ops", tools: [searchIssues] }));
   ```

3. Leave `replay` unset on tools with side effects, such as deploys, payments, or `edit`. A crash mid-call then reports `interrupted` to the model with the output stored so far, and the call is not rerun.
4. Override or decorate tools by name. A later extension's same-name tool replaces the earlier one, for example `createBashTool({ commandPrefix: "source .venv/bin/activate" })`, and `wrapTool()` decorates whichever tool won.
5. Call one tool from another with `api.executeTool()`. The nested call is its own durable tool task: it is validated, runs the `ToolTask` hooks, follows its own replay policy, and returns to the caller, not the transcript:

   ```ts
   const testsPass = defineTool({
   	name: "tests_pass",
   	description: "Run the test suite and say whether it passed",
   	parameters: obj({}),
   	execute: async (_args, api, context) => {
   		const run = await api.executeTool("bash", { command: "npm test" }, context, { progress: false });
   		// Absent when bash did not finish, for example on a timeout.
   		const exitCode = (run.structuredOutput as { exitCode: number } | undefined)?.exitCode;
   		return { output: [{ type: "text", text: exitCode === 0 ? "passed" : "failed" }] };
   	},
   });
   ```

6. Give calling programs typed results with `structuredOutputSchema` and a matching `structuredOutput`. Decide who may call each tool with `callers` (`["model"]`, `["tools"]`, or both, the default), and narrow what one conversation offers the model with `modelTools`, which never removes a tool from nested callers:

   ```ts
   // Offer the model everything but bash; tools and scripts may still call it.
   // bashTool: the bash registration you installed, e.g. const bashTool = createBashTool()
   await root.configure({ modelTools: { remove: [bashTool] } }, context);
   ```

7. Add code mode. The model writes JavaScript that calls the conversation's tools as `await tools.<name>(args)` in a QuickJS sandbox, and only the script's output reaches the model. Group tools for scripts by declaring `namespace: { name, description, instructions? }` on the extension that brings them. Under pnpm's strict layout, add `@earendil-works/pi-codemode` to your own dependencies:

   ```ts
   import { CodemodeSandbox } from "@earendil-works/pi-codemode";
   import { createCodemodeExtension } from "@earendil-works/pi-durable/codemode";

   registry.install(createCodemodeExtension({ sandbox: new CodemodeSandbox({ memoryLimitBytes: 256 * 1024 * 1024 }) }));
   ```

8. Defer rarely used tools, such as an MCP server's tool set. Mark them `deferred: true` and install `tool_search`, so the model searches for them and loads matches on demand:

   ```ts
   import { createToolSearchExtension } from "@earendil-works/pi-durable/tool-search";

   registry.install(createToolSearchExtension());
   ```

**Verify:** `await root.agent(context)` resolves `tools` (offered to the model) and `callable` (what nested calls resolve among). In a Pi checkout, `25-coding-agent.ts` prints `bash ran in:` with the conversation's working directory, and `16-coding-tools.ts` prints `status:` and `answer:` after a read/edit/bash turn.

> [!IMPORTANT]
> Since 1.5.0 tool schemas are JSON Schema typed through pi-schema; `Type.Object(...)` from `@earendil-works/pi-ai` no longer exists (TypeBox is not a dependency). A result's model-facing field is `output` (since 1.2.0; older posts and the durable-pi demo show `content`). Channels: `output` (model), `structuredOutput` (programs), `details` (UIs). Throwing from `execute()` gives the model an error result, and when every result in a round returns `control: { terminate: true }`, the run ends without another model request. Since 1.6.0 `execute()` may also return a park instead of a result (Step 6).

> [!WARNING]
> A code-mode script survives a restart by replaying deterministically from a journal of the results it received; the rerun fails if the script takes another path, the sandbox or code-mode version changed, or its `timeout_ms` passed. On Cloudflare, pass a `RemoteCodemodeSandbox`.

### Step 4 — Run many conversations, each with its own agent

**Goal:** Concurrent, forkable conversations with per-conversation models, tools, turn limits, and queues · **Time:** ~20 min · **Level:** intermediate

1. Configure what each conversation runs with. It is stored as names in `pi.agent`, so it outlives the code:

   ```ts
   await root.configure(
   	{
   		model: { provider: "openai", modelId: "<MODEL_ID>" },
   		thinkingLevel: "high",
   		tools: { remove: [deploy] }, // deploy: a side-effecting tool you defined; an array enables exactly these
   		modelTools: [searchIssues], // of the enabled tools, offer the model only these
   		instructions: "Only read; never edit files.",
   		cwd: "/work/repo",
   		maxTurns: 50, // tool rounds one run takes at most; null clears
   	},
   	context,
   );
   ```

2. Fork at any entry, for example a Slack thread off a channel conversation. The fork sees the parent's history up to that entry without copying it:

   ```ts
   const thread = await root.fork(entryId, { ownership: { kind: "ownerless" } }, context);
   const other = await harness.createConversation({ ownership: { kind: "ownerless" } }, context);
   ```

3. Decide what happens when a conversation is busy. The default is a follow-up after the run; `steer` joins after the current tool round; `reject` throws `ConversationBusy`. `whenIdle: "reject"` refuses input when nothing runs (`ConversationIdle`), and `onAbort: "keep"` keeps an input queued through an abort:

   ```ts
   await root.submit({ type: "input", content: "Use pnpm, not npm", whenBusy: "steer", whenIdle: "reject" }, context);
   ```

4. Admit input inside your own commit with `conversation.admit(tx, draft)` when your checks and state must land with it. Call it before the commit's own table writes, once per commit.
5. Read why a run ended without an answer in `docs["pi.live"].runFailure`: `model_error`, `no_model`, `aborted`, `reset`, `interrupted`, `faulted`, `orphaned`, `restart_limit`, `turn_limit`, or `nothing_to_answer`. After fixing the cause, continue without a new user message:

   ```ts
   const resumed = await root.submit({ type: "continue" }, context); // throws ConversationBusy while busy
   await resumed.wait(context);
   ```

6. Set run policy for the whole harness once. Settings are read at every use and never stored, so getters make them live:

   ```ts
   const harness = await Harness.open(storage, {
   	models,
   	registry,
   	settings: {
   		stream: { timeoutMs: 120_000 },
   		retry: { maxRetries: 3 },
   		toolExecution: "parallel",
   		afterFailedRun: "keep", // or "continue" | "withdraw" for inputs queued behind a failed run
   		progress: { partialIntervalMs: 100, outputIntervalMs: 100, persistWithinMs: 1_000 },
   	},
   }, context);
   ```

**Verify:** `await root.agent(context)` returns the configured model, tools, and `cwd`. In a Pi checkout, `19-inbox.ts` prints `rejected:` and `withdraw:`, and `33-turn-limit-and-continue.ts` prints `first run:` with `turn_limit`, then `first continue:`.

> [!TIP]
> A reviewer conversation can sit next to the main agent with a cheaper model, read-only tools, and its own checkout. See `27-reviewer.ts`, and `26-plan-mode.ts` for a read-only plan mode switched with `configure()`. A `configure()` change applies from the next model request with no restart, and a `maxTurns` change at the end of the current round.

### Step 5 — Hooks, subagents, child tasks, and hook tasks

**Goal:** Guardrails, delegation, and end-of-run work that survive a crash · **Time:** ~30 min · **Level:** advanced

1. Guard tools and answers with hooks. `onYield` results are tagged since 1.6.1:

   ```ts
   import { GenerationTask, hook, ToolTask } from "@earendil-works/pi-durable";

   const Guard = defineExtension({
   	name: "guard",
   	hooks: [
   		hook(ToolTask, { beforeTool: (call) => (call.name === "bash" ? { block: "bash is disabled here" } : undefined) }),
   		// needsMoreWork: your own check of the answer
   		hook(GenerationTask, { onYield: (answer) => (needsMoreWork(answer) ? { kind: "continue", continue: "Keep going." } : undefined) }),
   	],
   });
   ```

2. Know how hook chains run. `beforeTool` passes rewritten arguments down the chain and stops at the first `block` or `sleep` (a throw blocks the call). `afterTool` passes the result down and also sees the error results the Harness writes itself (`blocked`, `interrupted`, `restart_limit`, …), so check `result.diagnostics` before assuming the tool ran. Store decisions with `api.memo()` (first write wins), because hooks can run again after a crash.
3. Turn a guard on for some conversations only. Without `settings.extensions`, every installed extension is selected everywhere, so list the default selection without the guard (`settings: { extensions: [CodingTools, Ops] }`), then add it where needed with `root.configure({ extensions: { add: [Guard] } }, context)`.
4. Build a subagent as a `replay: "safe"` tool that owns a child conversation. Inside `api.commit()`, reuse an existing child (`tx.scanConversations({ ownerTaskId: api.taskId }, 1)`) or create one with `ownership: { kind: "task", taskId: api.taskId }` and `configure(tx, id, { extensions: { remove: [Subagent] } })`. Then submit through `await api.conversation(child, context)` with a `requestId` derived from `api.taskId`.
5. Use `defineTask` for your own multi-step durable work. A phase that commits `{ status: "waiting", checkpoint: { phase: "decide", … }, on: childTaskIds, policy: "failFast" }` runs no code until its children settle. `failFast` aborts the rest on the first failure, `allSettled` waits for all, and `any` resumes once one ends.
6. Mark side work with `{ background: true }`. An ordinary abort (Esc, `root.abort(context)`) leaves it alone, and `root.abort(context, { background: true })` stops it too.
7. Start durable work from hooks instead of tool calls. `afterRun` (after an answer), `onYield` (before an answer stands), and `afterTools` (after a tool round) can return tasks built with `hookTask()`:

   ```ts
   import { hookTask } from "@earendil-works/pi-durable";

   const Reviewer = defineExtension({
   	name: "reviewer",
   	tasks: [Review], // your defineTask; completes with { continue: "…" } to send the agent back
   	hooks: [hook(GenerationTask, { onYield: async () => ({ kind: "tasks", tasks: [hookTask(Review, null)] }) })],
   });
   ```

**Verify:** `harness.watchTaskGraph(context)` shows live tasks with owner edges and `pending`/`running`/`waiting`/`sleeping`/`completing` statuses. In a Pi checkout, `21-subagent-foreground.ts` prints the child's `assistant:` lines under the call, `23-child-tasks.ts` prints `payments:` and `checkout aborted`, and `32-tests-after-edits.ts` prints `busy with after-run tasks:`.

> [!CAUTION]
> `requestId` makes *submissions* exactly-once, not side effects. Charges, deploys, and webhooks inside tasks need their own idempotency key, such as `` `payment-${task.id}` ``, because a phase can rerun after a crash.

### Step 6 — Wait for people, webhooks, and time

**Goal:** Work that sleeps, waits on a signal, or waits for an approval, and holds no process meanwhile · **Time:** ~40 min · **Level:** advanced

1. Wait for time between task phases. A sleep is stored, survives restarts, and resumes at the checkpoint; put the work after the wait in the next phase:

   ```ts
   phases: {
   	wait: (task, runtime, context) => runtime.sleepUntil(task.input.at, { phase: "deliver" }, context),
   	deliver: async (task, runtime, context) => { /* … */ },
   },
   ```

2. Define a signal: a typed JSON value delivered to a live task from outside, such as a person's answer or a webhook result:

   ```ts
   import { obj, str } from "@earendil-works/pi-schema";
   import { defineSignal } from "@earendil-works/pi-durable";

   const Answer = defineSignal({ name: "app.answer", version: 1, schema: obj({ text: str() }) });
   ```

3. Sleep on a signal key with a deadline, then read why the task woke in the next phase:

   ```ts
   const HOUR = 60 * 60 * 1000;
   // in a phase: wakes on the answer or after four hours, whichever comes first
   await runtime.commit(() => ({ status: "sleeping", signals: [Answer.key("answer")], until: runtime.now() + 4 * HOUR, checkpoint: { phase: "answered" } }), context);
   // in the "answered" phase:
   const state = await runtime.readSignal(Answer, "answer", context); // { kind: "value", value } | { kind: "expired" } | undefined
   ```

4. Deliver the value from your inbox, chat bridge, or webhook route. The result is `delivered`, `duplicate`, `invalid`, `closed`, or `not_found`:

   ```ts
   const result = await harness.signal(taskId, Answer, "answer", { text: "Yes" }, context);
   ```

5. Gate a risky tool on a person's approval with a `beforeTool` hook that parks the call. Every wake runs the gate again from the top, so memoize the deadline:

   ```ts
   import { bool } from "@earendil-works/pi-schema";

   const Approval = defineSignal({ name: "approvals.decision", version: 1, schema: obj({ allow: bool() }) });
   const DAY = 24 * 60 * 60 * 1000;

   const Approvals = defineExtension({
   	name: "approvals",
   	hooks: [
   		hook(ToolTask, {
   			beforeTool: async (call, api, context) => {
   				if (call.name !== "bash" || !isRisky(call.arguments)) return undefined; // isRisky, digest: yours
   				const key = digest(call.arguments); // other arguments, another question
   				const state = await api.readSignal(Approval, key, context);
   				const until = await api.memo(`approvals.until.${key}`, api.now() + DAY, context);
   				if (state === undefined) return { sleep: { signals: [Approval.key(key)], until } };
   				if (state.kind === "expired") return { block: "No approval within a day" };
   				return state.value.allow ? undefined : { block: "Not approved" };
   			},
   		}),
   	],
   });
   ```

6. Park a tool on the outside world. `execute()` returns `{ kind: "sleep", signals?, until?, checkpoint? }` or `{ kind: "wait", on, policy, checkpoint? }`, and runs again once woken with `api.wake` and `api.checkpoint` set. Memoize the external idempotency key (`api.memo("ci.run", crypto.randomUUID(), context)`) before the external call, and add `cancel(args, api, context)` to clean up when a parked call is stopped:

   ```ts
   return { kind: "sleep", checkpoint: { buildId: build.id }, signals: [CiResult.key("done")], until: api.now() + 2 * HOUR };
   ```

7. Wait for a subagent without holding a process: submit to the child with `notify: { taskId: api.taskId, key: "answered" }` and park on `SubmissionSettled.key("answered")`. For parallel nested calls, start them with `api.executeTool(name, args, context, { key, wait: false })` and park with `{ kind: "wait", on: [taskId, …], policy: "any" }`.
8. For a proactive agent, split the work into three layers. Code owns thresholds and side effects (for example, 3 `incident` verdicts with one fingerprint within 120 s open an incident), a cheap classifier judges each event, and the agent investigates and asks to ship through the approval gate above. Open the incident and its conversation in one `harness.commit()` keyed by the event fingerprint (`tx.createConversation()` plus `configure(tx, id, …)`), so a restarted watcher finds the same agent, then submit the brief with a `requestId` such as `` `incident:${id}:brief` ``.

**Verify:** while a call waits, its `pi.live` slot is `sleeping` and `harness.wake()` is not `active` for it. In a Pi checkout, `44-approval-gate.ts` prints `asked to approve` with the parked call, then `approve:` and `deny:` results; `38-signals.ts` prints `early:`, `retry:`, and `bad value:`; and `43-subagent-waits.ts` prints `subagent result:`.

> [!WARNING]
> Nothing checks who sends a signal: authenticate senders in your host. A key serves one wait, so a second wait for the same kind of signal uses a new key (`ci-1`, `ci-2`). An approval binds to the arguments it saw; a later hook that rewrites them can run arguments nobody approved, so order such extensions accordingly.

> [!TIP]
> A host that can be evicted wakes itself: pass `onWake` to `Harness.open()` and keep an alarm armed from `harness.wake()` (`active` while work can run, `at` for the earliest sleep), then call `resume()` when it fires. With `onWake` the Harness keeps no timer for sleeps. Cloudflare's `PiHarness` does this for you (Step 8).

### Step 7 — Long runs: app state, compaction, handoff, hot reload

**Goal:** Conversations that run indefinitely and agents you can patch while they run · **Time:** ~25 min · **Level:** advanced

1. Keep app state in documents: typed JSON committed atomically with the transcript. Every definition needs a `checkpointWhen` predicate (since 1.4.0):

   ```ts
   import { defineDoc } from "@earendil-works/pi-durable";

   const Todos = defineDoc<{ items: string[] }>({
   	kind: "app.todos",
   	version: 1,
   	scope: "conversation",
   	history: "latest", // or "rewindable"
   	fork: "initial", // "initial" | "current" ("asOf" needs history: "rewindable")
   	initial: () => ({ items: [] }),
   	checkpointWhen: () => false, // required: true stores the change as a complete base
   });

   await root.commit(async (tx) => {
   	(await tx.doc(Todos, root.id)).items.push("write docs");
   }, context);
   ```

2. Share state across every conversation in one harness with `scope: "session"`. When several agents or people write it, keep a revision counter and reject stale saves; a commit callback that throws rolls back that commit:

   ```ts
   const Board = defineDoc<{ notes: string[]; revision: number }>({
   	kind: "app.board",
   	version: 1,
   	scope: "session",
   	initial: () => ({ notes: [], revision: 0 }),
   	checkpointWhen: () => false,
   });

   await harness.commit(async (tx) => {
   	const board = await tx.doc(Board);
   	// seenRevision: the revision this writer last read
   	if (board.revision !== seenRevision) throw Error("The board changed; reload it before saving.");
   	board.notes.push("checkout fixed");
   	board.revision++;
   }, context);
   ```

3. Tune background compaction, which summarizes older entries while the conversation keeps working. `modelOverrides`, keyed by exact `"provider/modelId"`, lets one harness serve small and large context windows:

   ```ts
   settings: {
   	compaction: {
   		enabled: true,
   		reserveTokens: 16384,
   		keepRecentTokens: 20000,
   		backgroundTokens: 32768,
   		modelOverrides: { "local/small-32k": { reserveTokens: 4096, keepRecentTokens: 8000, backgroundTokens: 4096 } },
   	},
   },
   ```

4. Override compaction for one conversation with `root.configure({ compaction: { enabled: false } }, context)`; `compaction: null` goes back to the settings.
5. Compact by hand with instructions, or reset to a handoff note. Older entries always stay in storage:

   ```ts
   await root.compact("Keep the names of the failing tests", context);
   await root.reset("We were fixing the flaky login test. Continue.", context);
   ```

6. Hot-reload an extension by installing it under the same name. A running call finishes on its old code, and the next call uses the new code:

   ```ts
   // loadExtension: your own loader that imports the changed file
   registry.install(await loadExtension("./ops.ts")); // same name "ops": replaces it in one step
   ```

7. After a process restart, install the same extensions again. Pending tasks of an extension's `tasks` resume only once that extension is installed.

**Verify:** `await harness.snapshot(Todos, root.id, context)` returns the committed list. In a Pi checkout, `24-compaction.ts` prints `manual compaction finished; its summary is` and `after the answer, the summary is`, and `30-reload-and-restart.ts` prints `after restart, before install:` then `after install:`.

> [!TIP]
> A tool can return `control: { handoff: note }` to start a fresh context itself. Since 1.5.0 the run continues in the new context and the submission settles with the eventual answer (add `terminate: true` on every call of the round to end the run instead). A second `replay: "safe"` tool can search older entries with `tx.scanEntries({ conversationId }, 200)`.

### Step 8 — Multiplayer UIs and running on Cloudflare

**Goal:** Many clients watching and steering one conversation, and a harness that wakes itself in a Durable Object · **Time:** ~40 min · **Level:** advanced

1. Attach a UI to committed state with `watch()`. The view's `entries` are a window (the newest 50, trimmed past 100), and `ConversationTranscript` keeps what the client has seen beyond it:

   ```ts
   import { ConversationTranscript } from "@earendil-works/pi-durable";

   const transcript = new ConversationTranscript((query, limit, ctx) => root.entries(query, limit, undefined, ctx));
   const watch = await root.watch(context);
   render(transcript.merge(watch.value)); // render: your UI
   watch.start(async (call) => {
   	if (call.kind === "value") render(transcript.merge(call.value)); // call.ops: the exact Chord operations
   });
   ```

2. Page older entries with `transcript.loadEarlier(context)` and `transcript.fillGap(gap, context)`, and reconnect after a drop with `root.watch(context, transcript.resume)`, which sends only what was missed. Forward `call.ops` to a remote client, which applies them with `applyImmutable()` from `@earendil-works/chord/delta`. Live state is in `value.docs["pi.live"]`, `["pi.inbox"]`, `["pi.usage"]`, and `["pi.agent"]`.
3. To run on Cloudflare, add the Agents SDK and the Pi packages. Let your package manager resolve the Pi versions that `agents` pins, not 1.7.0:

   ```bash
   npm i agents @earendil-works/pi-durable @earendil-works/pi-ai @earendil-works/pi-schema @earendil-works/chord
   ```

4. Configure Wrangler with `nodejs_compat`, an `ai` binding, and a SQLite-backed Durable Object:

   ```jsonc
   {
   	"name": "pi-agent",
   	"main": "src/index.ts",
   	"compatibility_date": "<TODAY>",
   	"compatibility_flags": ["nodejs_compat"],
   	"ai": { "binding": "AI" },
   	"durable_objects": { "bindings": [{ "name": "Assistant", "class_name": "Assistant" }] },
   	"migrations": [{ "tag": "v1", "new_sqlite_classes": ["Assistant"] }],
   }
   ```

5. Wire `PiHarness` into a Durable Object through a Lifecycle. The factory gets `{ storage, context, onWake }` and must pass `onWake` on:

   ```ts
   import { DurableObject } from "cloudflare:workers";
   import { createModels } from "@earendil-works/pi-ai/models";
   import { createRegistry, Harness } from "@earendil-works/pi-durable";
   import { PiHarness } from "agents/harness/pi";
   import { Lifecycle } from "agents/lifecycle";
   import { createAI } from "agents/models/pi-ai";

   export class Assistant extends DurableObject<Env> {
   	ai = createAI({ binding: this.env.AI });
   	registry = createRegistry();

   	harness = new PiHarness({
   		harness: ({ storage, context, onWake }) => {
   			const models = createModels();
   			models.setProvider(this.ai.provider);
   			return Harness.open(storage, { models, registry: this.registry, onWake }, context);
   		},
   		defaults: { model: this.ai("<WORKERS_AI_MODEL>") }, // also thinkingLevel, maxTurns; new sessions only
   	});

   	lifecycle = Lifecycle.install(this).use(this.harness);

   	async ask(prompt: string) {
   		const { text } = await this.harness.prompt(prompt);
   		return text;
   	}
   }
   ```

6. Submit with an `operationId` so the call is idempotent, then wait separately. This is the `PiHarness` API, not the core `requestId` API:

   ```ts
   const receipt = await this.harness.submit("Summarize the latest report", { operationId: "report-summary-42" });
   const result = await this.harness.wait(receipt.operationId); // { operationId, session, status: "done" | "unanswered", text?, reason? }
   ```

**Verify:** `this.harness.pending()` lists the submission as `queued` or `running` and then drops it, and `this.harness.wait()` returns `status: "done"` with `text` even if the object was evicted mid-run. Locally, `31-transcript.ts` prints a `resume after 3 missed` row with the window size.

> [!IMPORTANT]
> The Pi packages are optional peer dependencies of `agents` at `~1.6.1`, and Agents SDK 0.34.0 or later supports Pi 1.6; each `agents` release supports one Pi minor. After a conversation runs on Pi 1.6, rolling the Worker back to an Agents SDK on Pi 1.5 blocks its tool calls and model requests. Roll forward to fix a bad deploy.

> [!WARNING]
> Cloudflare limits: the heartbeat alarm fires every 30 s while Pi has work, so background work is noticed up to 30 s late. An alarm invocation runs up to 15 minutes and the harness hands off every 10 minutes, but one model stream longer than 15 minutes can be cut off. A deploy gives in-flight work 30 s. Watches live in memory and must be reopened after a restart, and conversations can't be deleted yet.

## Best Practices

### Do

- ✅ Go durable when the work has to outlive the window that started it: proactive agents that an event starts, multi-client and multiplayer agents, long-running agents, and a human *near* the loop who approves work instead of driving it (IndyDevDan's five reasons). A short, supervised session in one terminal is fine with plain Pi.
- ✅ Treat `replay: "safe"` as a contract. It suits reads and whole-file writes, but not edits that fail on already-replaced text, charges, or deploys. Re-audit it whenever a tool gains a write.
- ✅ Derive every retryable `requestId` (core) or `operationId` (Cloudflare) from something stable, such as an inbound event id, a job id, or `` `subagent:${api.taskId}` ``.
- ✅ Memoize a parked tool's external idempotency key with `api.memo()` before the external call, so a crash before the park finds the same build or charge.
- ✅ Wait for people and webhooks with signals or a `beforeTool` gate. Memoize deadlines and hook decisions with `api.memo()`, and decide whether each guard fails open or closed when its judge is unreachable.
- ✅ Keep system prompt sections stable. Only changed sections are resent, which keeps provider prompt caches warm.
- ✅ Keep app state in `defineDoc` documents instead of side tables, so state and transcript commit together, and choose each document's `fork` policy explicitly when forks matter.
- ✅ Give subagents a cheaper model and remove the subagent extension from the child, so it can't recurse.
- ✅ Bound loops: set `maxTurns` per conversation, and cap automatic continues, `onYield` reviews, and fix runs yourself, since each starts a fresh turn budget.
- ✅ Tune `settings.progress`: `persistWithinMs` bounds how much streamed output a crash loses (`0` stores each partial at once), and larger `partialIntervalMs`/`outputIntervalMs` (for example `500`) suit remote storage.
- ✅ Restrict `callers` on tools that must not recurse, and check `harness.usage(context)` for per-model and per-tool spend.
- ✅ Defer large tool sets (`deferred: true` plus `tool_search`), or route them through code mode, instead of offering every schema on every request.
- ✅ Put a cheap classifier and code-owned thresholds in front of a proactive agent. The classifier judges each event, code decides when a run starts, and the agent only does the open-ended work.

### Don't

- ❌ Don't open one storage for writing from two processes; there is no cross-process lock. Viewers open with `readOnly: true`.
- ❌ Don't roll back across a storage-format change: 1.4.0 migrates SQLite to schema version 2 (1.3.0 can't open it), and 1.6.0 task versions block on 1.5. Pin exact versions and roll forward.
- ❌ Don't copy code from the durable-pi demo or pre-1.5 posts: `Type.Object`, `content` results, `viewState()`, `watchEvents()`, `taskGraph()`, `runtime.sleep()`, and `end.reason` are gone.
- ❌ Don't poll for a decision with a sleep loop inside a phase; sleep on a signal key with a deadline.
- ❌ Don't render the current time (or anything that changes every request) in a section, because it defeats prompt caching.
- ❌ Don't assume `abort()` returns immediately. It resolves when the conversation is idle, and a tool that ignores its abort signal keeps it busy.
- ❌ Don't confuse the Cloudflare `PiHarness` API (`prompt()`, `operationId`, session `"1"`) with the core API (`root.submit().wait()`, `requestId`), and deliver signals through `PiHarness.signal()`, not `pi().signal()`.
- ❌ Don't rely on `MemoryStorage` outside tests; it persists nothing.
- ❌ Don't treat a classifier guard as a sandbox, or a client token for a remote agent as anything less than shell access to its machine.

## Quick Command Reference

Core harness (`@earendil-works/pi-durable`):

| Call | Use |
|---|---|
| `Harness.open(storage, { models, registry, env, settings, onReport, onWake, readOnly }, context)` | Open a harness over a storage backend |
| `harness.root(context, { agent })` | Root conversation, created on first use and the same after restart |
| `harness.resume()` | Start the scheduler and continue unfinished runs |
| `conversation.submit(input, context)` → `submission.wait(context)` | Durably admit input, then wait for `done` / `unanswered` |
| `conversation.admit(tx, draft)` | Admit a submission inside your own commit |
| `harness.closed` | Settles on `close()` or a storage failure (`end.kind === "failed"`), the point to reopen |
| `harness.submission(id, context)` | Get a submission back by id after a restart |
| `conversation.configure(change, context)` / `.agent(context)` | Change or read model, tools, extensions, instructions, `cwd`, `maxTurns`, `compaction` |
| `conversation.fork(entryId, opts, context)` | Branch from an entry; history is shared, not copied |
| `harness.createConversation(opts, context)` · `harness.conversation(id, context)` | New ownerless or task-owned conversation · get one by id |
| `conversation.compact(instructions, context)` · `.reset(note, context)` | Manual compaction (returns a task id) · new context from a handoff note |
| `conversation.abort(context, { background? })` | Stop the current work (and background work with the flag) |
| `conversation.watch(context, window?)` · `new ConversationTranscript(loader)` | Windowed UI view with ops · full client transcript with paging |
| `harness.watchTaskGraph(context)` · `harness.usage(context)` · `harness.inspect(context)` | Live task tree · spend per model and tool · blocked tasks |
| `harness.signal(taskId, token, key, value, context)` | Deliver a signal to a sleeping task or parked call |
| `runtime.sleepUntil(until, checkpoint, context)` · `runtime.readSignal(token, key, context)` | Durable sleep between phases · read a signal after a wake |
| `api.executeTool(name, args, context, { key?, progress?, wait? })` | Nested tool call; `wait: false` returns `{ taskId, result(context) }` |
| `tx.createTask(def, input, { ownership: { kind: "task", taskId } })` · `api.waitForTask(id, context)` | Child task owned by a tool call · wait for its outcome |
| `harness.commit(fn, context)` · `harness.snapshot(Doc, …scope, context)` | Write or read documents |

Builders: `defineExtension`, `defineTool`, `wrapTool`, `wrapSection`, `section`, `hook(ToolTask | GenerationTask | CompactionTask, …)`, `hookTask`, `defineTask`, `defineDoc`, `defineSignal`, `createRegistry`, `CodingTools` / `createBashTool` (from `/tools`), `createCodemodeExtension` (from `/codemode`), `createToolSearchExtension` (from `/tool-search`), `createFitImagesExtension` (from `/images/fit`).

Tool registration keys: `replay: "safe"` · `callers: ["model" | "tools"]` · `deferred: true` · `structuredOutputSchema` · `cancel(args, api, context)`. `execute()` returns a result or a park: `{ kind: "sleep", signals?, until?, checkpoint? }` · `{ kind: "wait", on, policy, checkpoint? }`.

Tagged hook results (1.6.1): `beforeTool` → `{ block }` or `{ sleep: { signals?, until? } }` · `onYield` → `{ kind: "continue", continue }` or `{ kind: "tasks", tasks }` · `beforeCompact` → `{ kind: "decline" }` or `{ kind: "summary", summary }` · `afterRun` / `afterTools` → `{ tasks }`.

Submission input:

| Field | Values |
|---|---|
| `type` | `"input"` (ask the model) · `"write"` (append an entry, no model call) · `"continue"` (answer the context as it is) |
| `requestId` | Stable id; a duplicate returns the existing submission |
| `whenBusy` | `"followUp"` (default) · `"steer"` · `"reject"` |
| `whenIdle` | `"reject"`: throw `ConversationIdle` instead of starting a run |
| `onAbort` | `"withdraw"` (default) · `"keep"`: stay queued through an abort |
| `notify` | `{ taskId, key }`: deliver `SubmissionSettled` to that task when it settles |

Storage backends:

| Backend | Import | Durability |
|---|---|---|
| Memory | `MemoryStorage` (package root) | None |
| SQLite | `openNodeSqliteStorage(file)` from `/storage/sqlite/node` | WAL, `synchronous = NORMAL`; schema v2 since 1.4.0 |
| JSONL | `openNodeJsonlStorage(dir, context, { fsync?, readOnly? })` from `/storage/jsonl/node` | Append-only; `fsync` flushes per commit; whole history held in memory |
| IndexedDB | `IndexedDbStorage.open(name)` from `/storage/indexeddb` | Browser-only; one owner at a time |
| Durable Object | `openDurableObjectSqliteStorage(ctx.storage)` from `/storage/sqlite/cloudflare` | DO storage transactions |
| Chord store | `StoreStorage.open(store, owner, context)` from `/storage/store` | One store transaction per commit call |

Cloudflare `PiHarness` (`agents/harness/pi`, with `Lifecycle` from `agents/lifecycle`):

| Method | Use |
|---|---|
| `prompt(input)` | Submit and wait; returns `text`, `status`, `messages` |
| `submit(input, { operationId, whenBusy, whenIdle, onAbort, entry, notify })` / `wait(operationId)` | Idempotent submit, wait later |
| `steer(input)` · `continue()` · `abort(operationId?)` · `reset(handoff)` | Join running work · answer as is · withdraw/abort · new context |
| `pending()` · `busy()` · `signal(…)` | Unsettled operations (`queued` / `running`) · running? · deliver a signal and schedule the wake-up |
| `root({ agent, init })` · `sessions.create()` · `sessions.fork(id)` · `sessions.list()` | Seed or manage sessions (root is `"1"`; `root()` returns `{ session, created }`) |
| `session(id)` → `watch()` · `entries()` · `messages()` · `setModel()` | View with live state · transcript pages · active transcript · change model |
| `pi()` | The underlying core `Harness` |

Run an official example (from `packages/durable` in a Pi checkout):

```bash
node --conditions=source --experimental-strip-types test/examples/18-json.ts --state "What is in this directory?"
```

Community demo (`disler/durable-pi`, pinned to pi-durable 1.0.3, not part of pi-durable):

| Command | Use |
|---|---|
| `just net up <DEVICE>` | Bring a device online: env file, token, service, registry (idempotent) |
| `just backend run` | This machine's device server on `:4780` |
| `just hub start` | Web UI on `http://localhost:4781` |
| `just proactive take` · `bug` · `stop` | Fresh proactive-demo take · deploy the bad commit now · end the demo |

## Expected Outcomes

- A harness on durable storage whose runs continue after a crash, with exactly-once submissions and a crash-loop guard that ends runaway tasks visibly.
- Crash-safe tools that compose through nested calls, code mode, and `tool_search`.
- Concurrent, forkable conversations with their own model, tools, turn limit, and working directory.
- Hook guards and hook tasks, subagents owned by tool calls, and child tasks that clean up bottom-up.
- Sleeps, signals, parked tools, and approval gates that wait across restarts without holding a process.
- Documents that commit with the transcript, per-model compaction, handoffs, and hot-reloaded extensions.
- Windowed multi-client views, and a Cloudflare Durable Object that wakes itself to finish work.

## Reference

<details>
<summary>Sources & deeper reading</summary>

Official sources (facts and code):

- [Pi Durable announcement](https://earendil.com/posts/pi-durable/) (Earendil, 2026-10-01) · [Pi Durable on Cloudflare](https://earendil.com/posts/pi-durable-on-cloudflare) · [Pi 1.0 announcement](https://earendil.com/posts/pi-1-0/) · [What is a harness?](https://earendil.com/posts/what-is-a-harness/)
- [`@earendil-works/pi-durable` README (v1.7.0)](https://github.com/earendil-works/pi/blob/v1.7.0/packages/durable/README.md) · [CHANGELOG](https://github.com/earendil-works/pi/blob/v1.7.0/packages/durable/CHANGELOG.md) (breaking changes and migrations for 1.4.0–1.6.1) · [spec](https://github.com/earendil-works/pi/blob/v1.7.0/packages/durable/docs/spec.md) · [npm package](https://www.npmjs.com/package/@earendil-works/pi-durable)
- [Runnable examples (`test/examples`, v1.7.0)](https://github.com/earendil-works/pi/tree/v1.7.0/packages/durable/test/examples): 12–33 cover recovery, chat, coding tools, JSON mode, inbox, subagents, child tasks, compaction, plan mode, reviewer, reload, transcripts, after-run tests, and turn limits; 38–46 cover signals, asking a person, webhooks, polling, parallel children, waiting subagents, the approval gate, review on yield, and `afterTools`; 47 fits images. Examples were renumbered in 1.4–1.7 (`04-chord-state` removed), so numbers from 1.3 guides are off by one.
- Launch demos at `v1.0.0`: [durable coding agent](https://github.com/earendil-works/pi/tree/v1.0.0/packages/coding-agent/src/experimental/durable) · [vacation planner](https://github.com/earendil-works/pi/tree/v1.0.0/packages/coding-agent/src/experimental/vacation)
- [Cloudflare Agents SDK — Pi harness (`PiHarness`)](https://developers.cloudflare.com/agents/harnesses/pi/) · [Agents SDK quick start](https://developers.cloudflare.com/agents/getting-started/quick-start/) · [`earendil-works/pi-durable-cloudflare`](https://github.com/earendil-works/pi-durable-cloudflare)
- [Pi homepage](https://pi.dev) · [Pi repository](https://github.com/earendil-works/pi)

Hosting & observability options (third-party, not covered by the steps): [Rivet](https://rivet.dev/ecosystem/pi-durable/) · [Hatchet `@hatchet-dev/pi-durable`](https://npmjs.com/package/@hatchet-dev/pi-durable) · [Laminar](https://laminar.sh/docs/integrations/pi-durable) · [exe.dev](https://exe.dev/deploy/pi-durable)

Community walkthroughs:

- [Pi Durable PROACTIVE Agents](https://youtu.be/DNDYYHsypZg) (IndyDevDan, YouTube, 2026-10-12): a classifier-triggered on-call agent that fixes an incident and waits for deploy approval, a multi-device agent network, shared app state, durable jobs, live-toggled extensions, and forks
- [`disler/durable-pi`](https://github.com/disler/durable-pi): the video's code (MIT). It pins pi-durable 1.0.3, so its API predates 1.5: `dpi-backend` and its [v1 API](https://github.com/disler/durable-pi/blob/main/apps/dpi-backend/API.md), the hub, `dpi-tui`, and the [proactive demo](https://github.com/disler/durable-pi/tree/main/apps/proactive-dpi-demo)
- [Pi Durable from the ground up](https://akshayparkhi.net/2026/Oct/20/pi-durable-from-the-ground-up) (Akshay Parkhi, 2026-10-20): a tutorial written against an earlier release

Community discussion: [Hacker News launch thread](https://news.ycombinator.com/item?id=49925969) (library-first versus SDK-style harnesses) · [r/LLMDevs thread](https://www.reddit.com/r/LLMDevs/comments/1wyx4ec/pi_durable_an_experimental_harness_for/) (stale `replay: "safe"` annotations; exactly-once submissions versus side effects) · [explainx.ai — Pi 1.0 + Durable](https://explainx.ai/blog/earendil-pi-1-durable-minimal-harness-2026) (when Durable is worth it)

Omitted areas (see the README, CHANGELOG, and `docs/spec.md`): code-mode internals (`models.*`, `store`/`load`, `describeNamespace()`), images (Photon processors, `fitImage()`), `abandonOnRestart`, deferred commits (`persistence: { kind: "deferred" }`), synchronous observers (`observeConversation()`, `observeDoc()`), telemetry (`HarnessOptions.telemetry`) and `identity`, `beforeProviderRequest`, custom storage and environment adapters (`registerStorageConformance`, `registerEnvConformance`), SQLite table prefixes and Bun facades, the Chord layer (`StoreStorage` hosts, Chord registries), the `pi.live` view schema, the full error model, and benchmarks (`npm run bench:storage`).

- [Related: Pi coding agent cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/pi-dev/pi-dev.md)
- [Related: Harness engineering cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/harness-engineering/harness-engineering.md)

</details>
