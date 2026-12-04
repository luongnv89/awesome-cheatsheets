import { test, expect } from "@playwright/test";

/**
 * WebMCP tool registration (issue #195).
 *
 * isitagentready.com's `checks.discovery.webMcp` loads the page in a browser
 * and looks for `document.modelContext.registerTool()` calls. Chromium here
 * has no WebMCP, so an init script installs a recording stub before any page
 * script runs; the tests then assert the tools were registered on load and
 * that they work against the built site (Pagefind index, llms.txt).
 */

type Registered = { name: string; description: string; inputSchema: { type: string } };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const tools: Record<string, { execute: (input: unknown) => Promise<unknown> }> = {};
    const registered: unknown[] = [];
    Object.assign(window, { __webmcpTools: tools, __webmcpRegistered: registered });
    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: {
        registerTool(tool: { name: string; description: string; inputSchema: unknown; execute: (input: unknown) => Promise<unknown> }) {
          tools[tool.name] = tool;
          registered.push({ name: tool.name, description: tool.description, inputSchema: tool.inputSchema });
          return Promise.resolve();
        },
      },
    });
  });
});

async function registered(page: import("@playwright/test").Page): Promise<Registered[]> {
  await page.waitForFunction(() => (window as unknown as { __webmcpRegistered: unknown[] }).__webmcpRegistered.length >= 3);
  return page.evaluate(() => (window as unknown as { __webmcpRegistered: Registered[] }).__webmcpRegistered);
}

async function call(page: import("@playwright/test").Page, name: string, input: unknown): Promise<{ isError?: boolean; data: any }> {
  return page.evaluate(
    async ([n, i]) => {
      const tools = (window as unknown as { __webmcpTools: Record<string, { execute: (x: unknown) => Promise<{ isError?: boolean; content: { text: string }[] }> }> }).__webmcpTools;
      const result = await tools[n as string]!.execute(i);
      let data: unknown = result.content[0]?.text;
      try { data = JSON.parse(String(data)); } catch { /* error text */ }
      return { isError: result.isError, data };
    },
    [name, input] as const,
  );
}

test("catalog page registers the WebMCP tools on load", async ({ page }) => {
  await page.goto("./");
  const tools = await registered(page);
  expect(tools.map((t) => t.name).sort()).toEqual(["list_cheatsheets", "open_cheatsheet", "search_cheatsheets"]);
  for (const t of tools) {
    expect(t.description.length).toBeGreaterThan(20);
    expect(t.inputSchema.type).toBe("object");
  }
});

test("cheatsheet and about pages register the tools too", async ({ page }) => {
  for (const path of ["about/", "cheatsheets/mcp/"]) {
    await page.goto(path);
    expect((await registered(page)).map((t) => t.name)).toContain("search_cheatsheets");
  }
});

test("list_cheatsheets and search_cheatsheets return catalog entries", async ({ page }) => {
  await page.goto("./");
  await registered(page);
  const list = await call(page, "list_cheatsheets", {});
  expect(list.isError).toBeUndefined();
  expect(list.data.count).toBeGreaterThan(0);
  expect(list.data.cheatsheets[0].url).toMatch(/\/awesome-cheatsheets\/cheatsheets\/[a-z0-9-]+\/$/);

  const search = await call(page, "search_cheatsheets", { query: "MCP" });
  expect(search.isError).toBeUndefined();
  expect(search.data.results.length).toBeGreaterThan(0);
  expect(search.data.results[0].url).toContain("/awesome-cheatsheets/");
});

test("open_cheatsheet navigates to the slug and rejects unsafe input", async ({ page }) => {
  await page.goto("./");
  await registered(page);
  expect((await call(page, "open_cheatsheet", { slug: "../about" })).isError).toBe(true);
  await Promise.all([
    page.waitForURL(/\/awesome-cheatsheets\/cheatsheets\/mcp\/$/),
    call(page, "open_cheatsheet", { slug: "mcp" }),
  ]);
});
