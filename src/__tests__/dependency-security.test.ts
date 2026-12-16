import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const root = process.cwd();
const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const lockfile = readFileSync(resolve(root, "pnpm-lock.yaml"), "utf8");

function versionParts(version: string): number[] {
  return version.split(".").map((part) => Number.parseInt(part, 10));
}

function isAtLeast(version: string, minimum: string): boolean {
  const actual = versionParts(version);
  const required = versionParts(minimum);
  for (let index = 0; index < required.length; index += 1) {
    const diff = (actual[index] ?? 0) - required[index];
    if (diff !== 0) return diff > 0;
  }
  return true;
}

function dompurifyOverride(): string {
  const override = packageJson.pnpm?.overrides?.dompurify;
  expect(override, "pnpm.overrides.dompurify is missing").toBeTypeOf("string");
  return override;
}

describe("dompurify supply-chain regression (GHSA-hrxw-jjj6-2g2j)", () => {
  it("keeps the pnpm override at or above 3.5.0 within dompurify v3", () => {
    const override = dompurifyOverride();
    const match = override.match(/^>=(\d+\.\d+\.\d+)\s+<(\d+)$/);
    expect(match, `unexpected dompurify override range: ${override}`).toBeTruthy();
    expect(isAtLeast(match![1], "3.5.0")).toBe(true);
    expect(match![2]).toBe("4");
  });

  it("does not hide the advisory through the audit ignore list", () => {
    const ignored = packageJson.pnpm?.auditConfig?.ignoreGhsas ?? [];
    expect(ignored).not.toContain("GHSA-hrxw-jjj6-2g2j");
  });

  it("keeps the lockfile override in sync with package.json", () => {
    const override = dompurifyOverride();
    const escaped = override.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    expect(lockfile).toMatch(new RegExp(`^  dompurify: '${escaped}'$`, "m"));
  });

  it("resolves every top-level dompurify package entry to a patched v3 release", () => {
    const resolved = [...lockfile.matchAll(/^ {2}dompurify@(\d+\.\d+\.\d+):$/gm)].map(
      (match) => match[1],
    );
    expect(resolved.length).toBeGreaterThan(0);
    for (const version of resolved) {
      expect(isAtLeast(version, "3.5.0")).toBe(true);
      expect(versionParts(version)[0]).toBe(3);
    }
  });
});
