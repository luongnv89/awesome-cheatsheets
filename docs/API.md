# API and CLI Reference

This repository is primarily a static site, but it includes reusable TypeScript tooling for validating cheatsheets and scanning freshness.

## Validator API

Entry point:

```ts
import { validate } from "./tools/validator/index.js";

const result = await validate("src/content/cheatsheets/hermes-agent/hermes-agent.md", {
  links: "skip",
});
```

Result shape:

```ts
interface ValidationResult {
  ok: boolean;
  errors: {
    rule: string;
    message: string;
    line?: number;
  }[];
}
```

Options:

| Option | Type | Description |
|---|---|---|
| `links` | `"check" \| "skip"` | External link-check mode (`"check"` is the default). Also available with `CHEATSHEET_LINT_SKIP_LINKS=1`. |
| `linkTimeoutMs` | `number` | Override the default external link timeout. |

Rules are implemented under `tools/validator/rules/` and exported rule IDs live in `tools/validator/rules.ts`.

## CLI: `pnpm cheatsheet:lint`

Usage:

```bash
pnpm cheatsheet:lint <path-or-glob>... [options]
```

Options:

| Option | Description |
|---|---|
| `--format=human` | Human-readable output, the default. |
| `--format=json` | Single JSON document suitable for automation. |
| `--no-links` | Skip external link checks. |
| `--link-timeout-ms=<n>` | Set external link timeout in milliseconds. |
| `-h`, `--help` | Show help. |

Exit codes:

| Code | Meaning |
|---:|---|
| `0` | All files passed. |
| `1` | At least one file failed validation. |
| `2` | Usage error, such as no inputs or an unknown flag. |

Examples:

```bash
pnpm cheatsheet:lint src/content/cheatsheets/hermes-agent/hermes-agent.md
pnpm cheatsheet:lint 'src/content/cheatsheets/**/*.md' --no-links
pnpm --silent cheatsheet:lint src/content/cheatsheets/pi-dev/pi-dev.md --format=json
```

## Content schema

Astro validates cheatsheet frontmatter in `src/content.config.ts`.

Important fields:

| Field | Description |
|---|---|
| `title` | Display title. |
| `category` | One of `tool`, `mcp`, `concept`, `comparison`. |
| `summary` | Catalog-card summary. |
| `last_updated` | ISO date used for freshness. |
| `stale_after_days` | Freshness budget. |
| `tags` | Kebab-case tags. |
| `status` | `poc`, `published`, or `deprecated`. |
| `links.homepage` | Required homepage URL. |

## Freshness scanner

Script:

```bash
pnpm freshness:scan -- --dry-run
```

The non-dry-run mode expects GitHub Actions environment variables:

| Variable | Purpose |
|---|---|
| `GITHUB_TOKEN` | Opens or searches issues. |
| `GITHUB_REPOSITORY` | Target repo in `owner/repo` format. |
| `CONTENT_DIR` | Optional override for tests/fixtures. |
| `FRESHNESS_DRY_RUN=1` | Dry-run mode without writes. |

## No-CDN checker

Script:

```bash
pnpm check:no-cdn
```

It scans `dist/` for third-party CDN URLs after build. The policy and host list are documented in `docs/contributing.md`.

## WebMCP tools (browser)

Every page registers three [WebMCP](https://webmachinelearning.github.io/webmcp/) tools on `document.modelContext` (falling back to `navigator.modelContext`) so AI agents driving a browser can use the catalog. Browsers without WebMCP skip registration. Definitions live in `src/lib/webmcp.ts`; `src/components/WebMcpTools.astro` registers them on load in both layouts.

| Tool | Input | Returns |
|---|---|---|
| `search_cheatsheets` | `query` (string, required), `limit` (1-10, default 5) | Pagefind matches: `title`, absolute `url`, plain-text `excerpt` |
| `list_cheatsheets` | `category` (optional: `tool`, `mcp`, `concept`, `comparison`) | Published entries from `llms.txt`: `title`, `url`, `summary`, `category`, `last_updated` |
| `open_cheatsheet` | `slug` (lowercase letters, digits, hyphens) | Navigates the tab to `/awesome-cheatsheets/cheatsheets/<slug>/` |

Results use the MCP content shape (`{ content: [{ type: "text", text }] }`, JSON text); invalid input returns `isError: true`. Check the live site with `curl -s -X POST https://isitagentready.com/api/scan -H 'Content-Type: application/json' -d '{"url":"https://luongnv.com/awesome-cheatsheets/"}'` and read `checks.discovery.webMcp.status`.
