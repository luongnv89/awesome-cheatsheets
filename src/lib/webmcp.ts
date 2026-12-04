/**
 * WebMCP tools — expose the catalog's key actions to in-browser AI agents
 * (issue #195).
 *
 * WebMCP (https://webmachinelearning.github.io/webmcp/) lets a page register
 * tools on `document.modelContext` that an agent driving the browser can call.
 * This module holds the tool definitions and the registration routine; the
 * `WebMcpTools.astro` component runs it on every page load.
 *
 * Tools:
 *  - `search_cheatsheets` — full-text search through the Pagefind index.
 *  - `list_cheatsheets`   — published entries (optionally one category),
 *                            read from the build-time `llms.txt`.
 *  - `open_cheatsheet`    — navigate the tab to one cheatsheet by slug.
 *
 * Registration happens synchronously on load; Pagefind and `llms.txt` load
 * lazily inside `execute`, so a scanner that only watches for
 * `registerTool` calls never waits on a network request.
 */

export const CATEGORIES = ["tool", "mcp", "concept", "comparison"] as const;
export type Category = (typeof CATEGORIES)[number];

/** Section headings `llms.txt` uses for each category (src/pages/llms.txt.ts). */
const CATEGORY_LABELS: Record<string, Category> = {
  Tools: "tool",
  MCP: "mcp",
  Concepts: "concept",
  Comparisons: "comparison",
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_QUERY_LENGTH = 200;
const DEFAULT_SEARCH_LIMIT = 5;
const MAX_SEARCH_LIMIT = 10;

export interface ToolResult {
  content: { type: "text"; text: string }[];
  isError?: boolean;
}

export interface WebMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
}

export interface ModelContext {
  registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => unknown;
}

export interface PagefindHit {
  url: string;
  excerpt?: string;
  meta?: { title?: string };
}

export interface PagefindRuntime {
  search: (query: string) => Promise<{ results: { data: () => Promise<PagefindHit> }[] }>;
}

export interface CatalogEntry {
  title: string;
  url: string;
  summary: string;
  category: Category;
  last_updated: string;
}

export interface SiteToolDeps {
  /** Site origin, e.g. `https://luongnv.com`. */
  origin: string;
  /** Astro base path with a trailing slash, e.g. `/awesome-cheatsheets/`. */
  baseUrl: string;
  loadPagefind: () => Promise<PagefindRuntime>;
  fetchText: (url: string) => Promise<string>;
  navigate: (url: string) => void;
}

function ok(value: unknown): ToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

function fail(message: string): ToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", nbsp: " " };

/**
 * Pagefind excerpts are entity-escaped HTML with `<mark>` highlighting;
 * agents get plain text. Entities decode after tags are removed, so an
 * escaped `&lt;tag&gt;` in a code snippet survives as literal text.
 */
export function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|#x27|nbsp);/g, (_, name: string) => ENTITIES[name] ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Parse the `- [Title](url): summary (updated YYYY-MM-DD)` lines of llms.txt. */
export function parseLlmsTxt(text: string): CatalogEntry[] {
  const entries: CatalogEntry[] = [];
  let category: Category | null = null;
  for (const line of text.split("\n")) {
    const heading = /^##\s+(.+?)\s*$/.exec(line);
    if (heading) {
      category = CATEGORY_LABELS[heading[1] ?? ""] ?? null;
      continue;
    }
    if (!category) continue;
    const item = /^- \[(.+?)\]\((\S+?)\): (.*) \(updated (\d{4}-\d{2}-\d{2})\)$/.exec(line);
    if (!item) continue;
    entries.push({
      title: item[1] ?? "",
      url: item[2] ?? "",
      summary: item[3] ?? "",
      category,
      last_updated: item[4] ?? "",
    });
  }
  return entries;
}

export function createSiteTools(deps: SiteToolDeps): WebMcpTool[] {
  const base = deps.baseUrl.endsWith("/") ? deps.baseUrl : `${deps.baseUrl}/`;
  const absolute = (path: string) => new URL(path, deps.origin).href;

  const search: WebMcpTool = {
    name: "search_cheatsheets",
    description:
      "Full-text search across the Awesome AI Cheatsheets catalog (setup guides for AI coding agents, MCP and related concepts). Returns matching cheatsheets with title, URL and a text excerpt.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search terms, e.g. 'claude code hooks'.", minLength: 1, maxLength: MAX_QUERY_LENGTH },
        limit: { type: "integer", description: "Maximum results to return.", minimum: 1, maximum: MAX_SEARCH_LIMIT, default: DEFAULT_SEARCH_LIMIT },
      },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    async execute(input) {
      const query = typeof input.query === "string" ? input.query.trim() : "";
      if (query === "") return fail("query must be a non-empty string.");
      if (query.length > MAX_QUERY_LENGTH) return fail(`query must be at most ${MAX_QUERY_LENGTH} characters.`);
      const rawLimit = typeof input.limit === "number" && Number.isFinite(input.limit) ? Math.floor(input.limit) : DEFAULT_SEARCH_LIMIT;
      const limit = Math.min(Math.max(rawLimit, 1), MAX_SEARCH_LIMIT);
      try {
        const pagefind = await deps.loadPagefind();
        const response = await pagefind.search(query);
        const hits = await Promise.all(response.results.slice(0, limit).map((r) => r.data()));
        return ok({
          query,
          results: hits.map((hit) => ({
            title: hit.meta?.title ?? hit.url,
            url: absolute(hit.url),
            excerpt: stripTags(hit.excerpt ?? ""),
          })),
        });
      } catch {
        return fail("Search index unavailable; use list_cheatsheets instead.");
      }
    },
  };

  const list: WebMcpTool = {
    name: "list_cheatsheets",
    description:
      "List every published cheatsheet in the catalog with title, URL, summary, category and last-updated date, newest first. Optionally filter by category.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", enum: [...CATEGORIES], description: "Only return entries in this category." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    async execute(input) {
      const category = input.category;
      if (category !== undefined && !(CATEGORIES as readonly unknown[]).includes(category)) {
        return fail(`category must be one of: ${CATEGORIES.join(", ")}.`);
      }
      try {
        const text = await deps.fetchText(absolute(`${base}llms.txt`));
        const entries = parseLlmsTxt(text)
          .filter((e) => category === undefined || e.category === category)
          .sort((a, b) => b.last_updated.localeCompare(a.last_updated));
        return ok({ count: entries.length, cheatsheets: entries });
      } catch {
        return fail("Catalog index unavailable.");
      }
    },
  };

  const open: WebMcpTool = {
    name: "open_cheatsheet",
    description:
      "Open one cheatsheet in this browser tab by its slug (the last path segment of its URL, e.g. 'claude-code'). Use list_cheatsheets or search_cheatsheets to find slugs.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Cheatsheet slug: lowercase letters, digits and hyphens.", pattern: SLUG_PATTERN.source },
      },
      required: ["slug"],
      additionalProperties: false,
    },
    async execute(input) {
      const slug = input.slug;
      if (typeof slug !== "string" || !SLUG_PATTERN.test(slug)) {
        return fail("slug must contain only lowercase letters, digits and single hyphens.");
      }
      const url = absolute(`${base}cheatsheets/${slug}/`);
      deps.navigate(url);
      return ok({ opened: url });
    },
  };

  return [search, list, open];
}

/** `document.modelContext`, falling back to the older `navigator.modelContext`. */
export function getModelContext(doc: unknown, nav: unknown): ModelContext | null {
  for (const host of [doc, nav]) {
    const ctx = (host as { modelContext?: unknown } | null | undefined)?.modelContext;
    if (ctx && typeof (ctx as ModelContext).registerTool === "function") {
      return ctx as ModelContext;
    }
  }
  return null;
}

/**
 * Register every tool synchronously. `registerTool` returns a Promise in
 * current builds; a throw or rejection is swallowed so a WebMCP failure can
 * never break the page. Returns the names whose call did not throw.
 */
export function registerTools(ctx: ModelContext, tools: WebMcpTool[], signal?: AbortSignal): string[] {
  const registered: string[] = [];
  for (const tool of tools) {
    try {
      const result = ctx.registerTool(tool, signal ? { signal } : undefined);
      Promise.resolve(result).catch(() => {});
      registered.push(tool.name);
    } catch {
      // Duplicate name or unsupported shape — skip this tool, keep the rest.
    }
  }
  return registered;
}
