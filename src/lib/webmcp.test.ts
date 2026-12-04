import { describe, expect, it, vi } from "vitest";

import {
  createSiteTools,
  getModelContext,
  parseLlmsTxt,
  registerTools,
  stripTags,
  type ModelContext,
  type SiteToolDeps,
  type WebMcpTool,
} from "./webmcp.js";

const LLMS = [
  "# Awesome AI Cheatsheets",
  "",
  "- [Catalog](https://luongnv.com/awesome-cheatsheets/): All published cheatsheets with search and filters",
  "",
  "## Tools",
  "",
  "- [Claude Code](https://luongnv.com/awesome-cheatsheets/cheatsheets/claude-code/): Set up Claude Code (v2.1). (updated 2026-11-20)",
  "",
  "## MCP",
  "",
  "- [MCP](https://luongnv.com/awesome-cheatsheets/cheatsheets/mcp/): Build an MCP server. (updated 2026-11-01)",
  "",
].join("\n");

function deps(overrides: Partial<SiteToolDeps> = {}): SiteToolDeps {
  return {
    origin: "https://luongnv.com",
    baseUrl: "/awesome-cheatsheets/",
    loadPagefind: vi.fn(async () => ({
      search: async () => ({
        results: [
          { data: async () => ({ url: "/awesome-cheatsheets/cheatsheets/mcp/", excerpt: "build an <mark>MCP</mark> server", meta: { title: "MCP" } }) },
          { data: async () => ({ url: "/awesome-cheatsheets/cheatsheets/codex/", excerpt: "x" }) },
        ],
      }),
    })),
    fetchText: vi.fn(async () => LLMS),
    navigate: vi.fn(),
    ...overrides,
  };
}

function tool(tools: WebMcpTool[], name: string): WebMcpTool {
  const found = tools.find((t) => t.name === name);
  if (!found) throw new Error(`missing tool ${name}`);
  return found;
}

function payload(result: { content: { text: string }[] }): any {
  return JSON.parse(result.content[0]!.text);
}

describe("parseLlmsTxt", () => {
  it("reads entries under category headings and skips the top-level links", () => {
    expect(parseLlmsTxt(LLMS)).toEqual([
      { title: "Claude Code", url: "https://luongnv.com/awesome-cheatsheets/cheatsheets/claude-code/", summary: "Set up Claude Code (v2.1).", category: "tool", last_updated: "2026-11-20" },
      { title: "MCP", url: "https://luongnv.com/awesome-cheatsheets/cheatsheets/mcp/", summary: "Build an MCP server.", category: "mcp", last_updated: "2026-11-01" },
    ]);
  });

  it("ignores unknown sections", () => {
    expect(parseLlmsTxt("## Other\n- [A](https://x/): b (updated 2026-01-01)")).toEqual([]);
  });
});

describe("stripTags", () => {
  it("drops markup and collapses whitespace", () => {
    expect(stripTags("a <mark>b</mark>\n  c")).toBe("a b c");
  });

  it("decodes entities after removing tags, keeping escaped markup as text", () => {
    expect(stripTags("&lt;div&gt; &amp;&amp; &quot;x&quot; &#39;y&#39; <mark>z</mark>")).toBe(`<div> && "x" 'y' z`);
  });
});

describe("createSiteTools", () => {
  it("defines the three tools with JSON Schema inputs", () => {
    const tools = createSiteTools(deps());
    expect(tools.map((t) => t.name)).toEqual(["search_cheatsheets", "list_cheatsheets", "open_cheatsheet"]);
    for (const t of tools) {
      expect(t.description.length).toBeGreaterThan(20);
      expect(t.inputSchema.type).toBe("object");
      expect(typeof t.execute).toBe("function");
    }
  });

  it("search returns absolute URLs and plain-text excerpts, honoring limit", async () => {
    const d = deps();
    const result = await tool(createSiteTools(d), "search_cheatsheets").execute({ query: " mcp ", limit: 1 });
    expect(result.isError).toBeUndefined();
    expect(payload(result)).toEqual({
      query: "mcp",
      results: [{ title: "MCP", url: "https://luongnv.com/awesome-cheatsheets/cheatsheets/mcp/", excerpt: "build an MCP server" }],
    });
  });

  it("search rejects an empty or oversized query without loading Pagefind", async () => {
    const d = deps();
    const search = tool(createSiteTools(d), "search_cheatsheets");
    expect((await search.execute({ query: "  " })).isError).toBe(true);
    expect((await search.execute({ query: "x".repeat(201) })).isError).toBe(true);
    expect(d.loadPagefind).not.toHaveBeenCalled();
  });

  it("search reports an error when Pagefind cannot load", async () => {
    const d = deps({ loadPagefind: async () => { throw new Error("404"); } });
    const result = await tool(createSiteTools(d), "search_cheatsheets").execute({ query: "mcp" });
    expect(result.isError).toBe(true);
  });

  it("list reads llms.txt under the base path and filters by category", async () => {
    const d = deps();
    const list = tool(createSiteTools(d), "list_cheatsheets");
    const all = payload(await list.execute({}));
    expect(all.count).toBe(2);
    expect(all.cheatsheets.map((e: { last_updated: string }) => e.last_updated)).toEqual(["2026-11-20", "2026-11-01"]);
    const reordered = deps({ fetchText: async () => LLMS.replace("2026-11-01", "2026-12-01") });
    const newest = payload(await tool(createSiteTools(reordered), "list_cheatsheets").execute({}));
    expect(newest.cheatsheets.map((e: { title: string }) => e.title)).toEqual(["MCP", "Claude Code"]);
    expect(d.fetchText).toHaveBeenCalledWith("https://luongnv.com/awesome-cheatsheets/llms.txt");
    const mcpOnly = payload(await list.execute({ category: "mcp" }));
    expect(mcpOnly.cheatsheets.map((e: { title: string }) => e.title)).toEqual(["MCP"]);
    expect((await list.execute({ category: "bogus" })).isError).toBe(true);
  });

  it("list reports an error when llms.txt cannot be fetched", async () => {
    const d = deps({ fetchText: async () => { throw new Error("HTTP 500"); } });
    expect((await tool(createSiteTools(d), "list_cheatsheets").execute({})).isError).toBe(true);
  });

  it("open navigates to the slug under the base path", async () => {
    const d = deps({ baseUrl: "/awesome-cheatsheets" });
    const result = await tool(createSiteTools(d), "open_cheatsheet").execute({ slug: "claude-code" });
    expect(d.navigate).toHaveBeenCalledWith("https://luongnv.com/awesome-cheatsheets/cheatsheets/claude-code/");
    expect(payload(result).opened).toBe("https://luongnv.com/awesome-cheatsheets/cheatsheets/claude-code/");
  });

  it.each(["../about", "https://evil.example", "Claude", "a--b", "", "//evil.example", 42])(
    "open rejects unsafe slug %j without navigating",
    async (slug) => {
      const d = deps();
      const result = await tool(createSiteTools(d), "open_cheatsheet").execute({ slug });
      expect(result.isError).toBe(true);
      expect(d.navigate).not.toHaveBeenCalled();
    },
  );
});

describe("getModelContext", () => {
  const ctx: ModelContext = { registerTool: () => undefined };

  it("prefers document.modelContext", () => {
    const other: ModelContext = { registerTool: () => undefined };
    expect(getModelContext({ modelContext: ctx }, { modelContext: other })).toBe(ctx);
  });

  it("falls back to navigator.modelContext", () => {
    expect(getModelContext({}, { modelContext: ctx })).toBe(ctx);
  });

  it("returns null when the API is absent or incomplete", () => {
    expect(getModelContext({}, {})).toBeNull();
    expect(getModelContext({ modelContext: {} }, undefined)).toBeNull();
  });
});

describe("registerTools", () => {
  it("registers every tool with the abort signal", () => {
    const registerTool = vi.fn(async () => undefined);
    const signal = new AbortController().signal;
    const names = registerTools({ registerTool }, createSiteTools(deps()), signal);
    expect(names).toEqual(["search_cheatsheets", "list_cheatsheets", "open_cheatsheet"]);
    expect(registerTool).toHaveBeenCalledTimes(3);
    expect(registerTool.mock.calls[0]?.[1]).toEqual({ signal });
  });

  it("keeps going when one registration throws or rejects", async () => {
    const registerTool = vi.fn((t: WebMcpTool) => {
      if (t.name === "search_cheatsheets") throw new Error("duplicate");
      if (t.name === "list_cheatsheets") return Promise.reject(new Error("denied"));
      return undefined;
    });
    const names = registerTools({ registerTool }, createSiteTools(deps()));
    expect(names).toEqual(["list_cheatsheets", "open_cheatsheet"]);
    await Promise.resolve();
  });
});
