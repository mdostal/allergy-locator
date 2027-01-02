import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * The grass score is fit to one person's logged reactions, so no public text
 * may call it (or any other score) "validated". Scans every tracked text file
 * that ships or is read by users and agents: the site, the story pages, the
 * data docs, the MCP server and the skill. .pHive/ (dated planning records)
 * and tests/ (which assert the word's absence) are excluded.
 */
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_PATHS = [
  "README.md",
  "REQUIREMENTS.md",
  "TOOLING.md",
  "docs",
  "data",
  "src",
  "scripts",
  "mcp-server/README.md",
  "mcp-server/src",
  ".claude/skills",
];
const TEXT_FILE = /\.(md|html|ts|tsx|js|mjs|json|py|css|ya?ml)$/;

describe("no public text calls a score validated", () => {
  const files = execFileSync("git", ["ls-files", "--", ...PUBLIC_PATHS], { cwd: ROOT, encoding: "utf8" })
    .split("\n")
    .filter((f) => TEXT_FILE.test(f));

  it("finds the files it is meant to scan", () => {
    expect(files).toContain("mcp-server/src/index.ts");
    expect(files).toContain(".claude/skills/allergy-locator/SKILL.md");
    expect(files).toContain("docs/index.html");
  });

  it.each(files)("%s", (file) => {
    const hits = readFileSync(path.join(ROOT, file), "utf8")
      .split("\n")
      .map((line, i) => ({ line: i + 1, text: line.trim() }))
      .filter(({ text }) => /\bvalidated\b/i.test(text));
    expect(hits).toEqual([]);
  });
});
