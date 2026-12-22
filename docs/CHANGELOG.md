# Changelog

This project follows a lightweight changelog for public-facing changes. Dates use `YYYY-MM-DD`.

## Unreleased

### Added

- Pi Roam tool cheatsheet: install and first sign-in, places and roles, the
  daily session loop, instructions, skills and MCP servers, remote access and
  sharing, machines and isolation, and building a plugin, with a prominent
  alpha and no-sandbox warning. It is the first entry with summary images,
  which the cheatsheet page now centers and caps at 40rem. The catalog has
  26 published entries.
- WebMCP support: every page registers `search_cheatsheets`,
  `list_cheatsheets` and `open_cheatsheet` on `document.modelContext` so
  AI agents in the browser can search, list and open cheatsheets; see
  `docs/API.md` (#195).
- UI SDK tool cheatsheet: install and adapters, the `ui-sdk` agent skill,
  the `definePrimitive` → `createParts` pattern with React and Web
  Components examples and the import for each adapter, a behavior quick
  reference, and `createAgent` plus WebMCP, with a prominent beta caveat.
  The README list now also names Amp, Herdr App and Linear, and the
  catalog has 25 published entries (#213).
- App Store Marketing 101 concept cheatsheet: selling iPhone, iPad and Mac
  apps through the App Store, with Apple-verified limits, a Mac
  availability table for Apple's marketing tools, and an agent workflow
  (`asc` CLI plus App Store skills). The catalog now has 21 published
  entries (#203).
- Thirteen post-launch cheatsheets — ASM, Claude Code, Codex, Herdr, Obsidian,
  Oh My Pi (omp), OpenClaw, OpenCode, Agent Skills, Harness Engineering,
  Sub-agents, MCP, and the Prompt Engineering comparison — bringing the
  catalog to 15 entries (6 published, 9 in draft).

### Fixed

- Production dependency audit is clean again (19 advisories, 1 critical):
  astro 7.4, mermaid 12.2 and zod 4.6.7, plus tightened `dompurify`, `vite`
  and new `undici@8` overrides. The e2e web server runs
  `astro preview --ignore-lock` so Astro 7.4 doesn't background it inside AI
  agent shells (#205).
- Link checks no longer flag pages whose host rejects `HEAD`: when HEAD
  returns 403, 404, 405 or 501, the probe retries once with `GET` and
  judges the link by that status (#206).
- Link check probes now cancel the response body before returning and run
  through a bounded pool (`MAX_IN_FLIGHT = 8`) instead of an unbounded
  `Promise.all` fan-out — no more leaked keep-alive sockets or descriptor
  storms on link-heavy sheets (#139).
- Step checkboxes no longer crash when `cheatsheet-progress:*` localStorage
  holds a non-object JSON payload; malformed values reset to empty progress
  (#139).

### Changed

- Validator `ValidateOptions`: replaced the `skipLinks` boolean with a
  `links: "check" | "skip"` mode string (`LinkCheckMode`). The
  `pnpm cheatsheet:lint --no-links` flag and the
  `CHEATSHEET_LINT_SKIP_LINKS=1` environment variable are unchanged.

### Planned

- More contributor-facing examples and validation fixtures as the catalog grows.

## 0.1.0 — 2026-05-19

Initial public launch readiness baseline.

### Added

- Astro-powered static catalog for structured AI tool and concept cheatsheets.
- Published launch cheatsheets for Hermes Agent and Pi.
- Locked cheatsheet template contract with a seven-section structure.
- `pnpm cheatsheet:lint` CLI for validating cheatsheet markdown.
- TypeScript validator rules for frontmatter, required sections, one-liner, references, Mermaid, and links.
- Freshness metadata and weekly freshness scanner for opening `needs-update` issues.
- Pagefind search index generated during build.
- GitHub Actions workflows for CI, cheatsheet linting, freshness scanning, and GitHub Pages deployment.
- No-CDN gate for generated `dist/` output.
- Brand assets and public catalog README.

### Documentation

- Root README with problem statement, quick start, roadmap, contribution flow, and license notes.
- Contributor tutorial for the `/cheatsheet-scribe` authoring workflow.
- Launch checklist and soft-launch tracker.

### Licenses

- Code: MIT.
- Cheatsheet/content prose, diagrams, and examples: CC BY 4.0.
