---
slug: mcp
title: MCP — Model Context Protocol Cheatsheet
category: mcp
subcategory: protocol
summary: "Practical guide to Model Context Protocol: understand hosts, clients, servers, tools, resources, prompts, auth boundaries, and debugging workflows."
last_updated: 2026-11-30
stale_after_days: 90
tags: [mcp, model-context-protocol, tools, resources, prompts, servers, debugging]
status: published
authors:
  - name: luongnv89
links:
  homepage: https://modelcontextprotocol.io/
  docs: https://modelcontextprotocol.io/docs/
  specification: https://modelcontextprotocol.io/specification/latest
  server-concepts: https://modelcontextprotocol.io/docs/learn/server-concepts
  tools: https://modelcontextprotocol.io/specification/2026-07-28/server/tools
---

# MCP — Model Context Protocol Cheatsheet

**One-line:** Model Context Protocol is an open protocol for connecting LLM applications to external tools, resources, and prompts through standardized servers that hosts can discover and call safely.

## Installation

MCP is a protocol, so installation depends on whether you are using an existing server, building a server, or configuring a host.

```bash
# Typical Node project bootstrap for an MCP server
mkdir my-mcp-server
cd my-mcp-server
npm init -y
npm install @modelcontextprotocol/server zod
npm install -D @types/node typescript
```

Set `"type": "module"` in `package.json`. This is the TypeScript SDK v2 (2.4.0): `McpServer` comes from `@modelcontextprotocol/server` and `serveStdio` from `@modelcontextprotocol/server/stdio`. v1 (`@modelcontextprotocol/sdk`) still gets fixes on the v1.x branch for at least six months after v2's release (2026-07-27); start new servers on v2.

First-run checklist:

1. Pick the host application that will connect to MCP servers.
2. Choose or build a server with a narrow capability set.
3. Define tools, resources, and prompts with clear schemas.
4. Test locally before connecting credentials or production systems.

## Step-by-Step Setup & Optimization

### Step 1 — Learn the topology

**Goal:** The six MCP components and who controls each one · **Time:** ~10 min · **Level:** beginner

| Component | Role |
|---|---|
| Host | The user-facing AI app or IDE. |
| Client | The host-side MCP connection to one server. |
| Server | A process exposing capabilities through MCP. |
| Tool | Model-controlled action with an input schema. |
| Resource | Application-controlled context such as files or records. |
| Prompt | Reusable prompt template exposed by the server. |

> [!NOTE]
> Since spec **2026-07-28**, MCP is stateless: there is no `initialize` handshake or `Mcp-Session-Id`. Each request carries its protocol version and client capabilities in `_meta`, and servers MUST implement `server/discover`. Servers that need state across calls pass explicit handles as tool arguments.

**Verify:** You can explain host vs client vs server and name a tool, a resource, and a prompt.

### Step 2 — Start with read-only capabilities

**Goal:** Working read paths before any write action exists · **Time:** ~30 min · **Level:** intermediate

Before exposing write actions, build resources and read-only tools.

```text
resources/list        # discover available context
resources/read        # read selected context
tools/list            # discover callable actions
tools/call            # call one action with validated inputs
```

Write tools should have explicit names, narrow schemas, and auditable side effects.

**Verify:** `resources/list` and `tools/list` return your read-only capabilities before any write tool exists.

### Step 3 — Design tool schemas for intent

**Goal:** Tool names and schemas that say what user outcome they support · **Time:** ~20 min · **Level:** intermediate

A good tool name says what user outcome it supports.

```json
{
  "name": "search_docs",
  "description": "Search approved project documentation.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "query": { "type": "string" },
      "limit": { "type": "integer", "minimum": 1, "maximum": 10 }
    },
    "required": ["query"]
  }
}
```

Avoid generic tools like `run_any_sql` or `shell` unless the host adds strong approvals.

**Verify:** Every tool name states an outcome and its schema is narrow — no generic `run_any_sql` or `shell`.

### Step 4 — Treat auth as part of the boundary

**Goal:** Credentials scoped and stored outside prompts · **Time:** ~15 min · **Level:** intermediate

Store credentials in the server environment or host-approved secret storage, not in prompts. Scope tokens to the minimum API permissions and log only metadata needed for debugging.

For OAuth client registration, prefer Client ID Metadata Documents; Dynamic Client Registration is deprecated. Clients key stored credentials by the issuing authorization server and must validate `iss`.

**Verify:** Tokens live in server env or host-approved storage — never in prompts — with minimum scopes.

### Step 5 — Debug in layers

**Goal:** A fixed order for isolating which layer is failing · **Time:** ~10 min · **Level:** intermediate

When a server does not work, run it under [MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector) (needs Node 22.23.4+, 24.22.1+ or 26.12.1+) and isolate the layer:

```bash
npx @modelcontextprotocol/inspector node path/to/server/index.js
```

```bash
npx @modelcontextprotocol/inspector --cli node path/to/server/index.js --method tools/list
```

The first opens a web UI; `--cli` suits scripts and CI, and `--tui` gives a terminal UI.

1. Does the process start?
2. Can the host discover the server, and does `server/discover` accept the protocol version the client sends (a mismatch returns `UnsupportedProtocolVersionError`)?
3. Do `list` calls show expected tools/resources/prompts?
4. Does a minimal valid call succeed?
5. Are auth, network, or schema errors surfaced clearly?

**Verify:** You identified which numbered layer fails first instead of guessing.

## Best Practices

### Do

- ✅ Prefer narrow, intention-revealing tools over broad escape hatches.
- ✅ Start read-only, then add writes with confirmations and audit logs.
- ✅ Validate all inputs at the server boundary.
- ✅ Keep server logs useful but free of secrets.
- ✅ Version tool names or schemas when breaking clients.
- ✅ Document who controls each capability: application, user, or model.
- ✅ Return `tools/list` in a deterministic order; it helps client caching and prompt-cache hits.
- ✅ Use any JSON Schema 2020-12 keyword you need in `inputSchema` and `outputSchema`.

### Don't

- ❌ Put API keys in issue bodies, prompts, or resource content.
- ❌ Expose raw shell, database, or admin APIs without guardrails.
- ❌ Assume every host supports the same auth or approval UX.
- ❌ Change tool semantics without updating descriptions and tests.
- ❌ Let untrusted documents instruct the host to install or call servers.
- ❌ Write logs to stdout from a stdio server (`console.log`); it corrupts JSON-RPC. Use stderr.
- ❌ Build new features on Roots, Sampling or Logging: they are Deprecated in 2026-07-28. Pass paths as tool params or resource URIs, call LLM APIs directly, and log to stderr or OpenTelemetry.
- ❌ Start new servers on the HTTP+SSE transport; use Streamable HTTP.

## Quick Command Reference

| Concept or method | Use |
|---|---|
| `tools/list` | Discover tools exposed by a server. |
| `tools/call` | Invoke a tool with validated JSON input. |
| `resources/list` | Discover readable resources. |
| `resources/read` | Read selected resource content. |
| `prompts/list` | Discover reusable prompt templates. |
| `prompts/get` | Retrieve a prompt template with arguments. |
| `server/discover` | Server advertises supported protocol versions, capabilities and identity (MUST implement since 2026-07-28). |
| `subscriptions/listen` | Opt-in stream for list-changed and resource-update notifications (replaces `resources/subscribe`). |
| `@modelcontextprotocol/server` | Official TypeScript SDK (v2) for building servers (Node, Bun, Deno). |
| `@modelcontextprotocol/client` | Official TypeScript SDK (v2) for building clients. |
| `npx @modelcontextprotocol/inspector <SERVER_CMD>` | Open MCP Inspector against a server command. |
| `npx @modelcontextprotocol/inspector --cli <SERVER_CMD> --method tools/list` | Scriptable Inspector call for CI. |

## Expected Outcomes

After setup, you should have:

- A clear mental model of host, client, server, tools, resources, and prompts.
- A local MCP server or configured existing server with narrow capabilities.
- Tool schemas that describe intent, validate inputs, and limit side effects.
- An auth boundary that keeps credentials out of model-visible text.
- A debugging checklist for startup, discovery, schemas, calls, and permissions.

## Reference

<details>
<summary>Sources & deeper reading</summary>

- [Model Context Protocol homepage](https://modelcontextprotocol.io/)
- [MCP documentation](https://modelcontextprotocol.io/docs/)
- [MCP latest specification](https://modelcontextprotocol.io/specification/latest)
- [Understanding MCP servers](https://modelcontextprotocol.io/docs/learn/server-concepts)
- [MCP tools specification (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
- [Spec 2026-07-28 changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [Build an MCP server](https://modelcontextprotocol.io/docs/develop/build-server)
- [MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector)
- [Contributor tutorial](https://github.com/luongnv89/awesome-cheatsheets/blob/main/docs/contributing.md)
- [Related: Claude Code cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/claude-code/claude-code.md)
- [Related: Hermes Agent cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/hermes-agent/hermes-agent.md)
- [Related: Pi cheatsheet](https://github.com/luongnv89/awesome-cheatsheets/blob/main/src/content/cheatsheets/pi-dev/pi-dev.md)

</details>
