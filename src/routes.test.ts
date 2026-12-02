import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { routes } from "./routes";

describe("route table", () => {
  it("has unique paths and an en and ja label and title for each route", () => {
    expect(new Set(routes.map((r) => r.path)).size).toBe(routes.length);
    for (const r of routes) {
      for (const text of [r.label, r.title]) {
        expect(text.en.length).toBeGreaterThan(0);
        expect(text.ja.length).toBeGreaterThan(0);
      }
    }
  });

  it("matches the folders the copy script creates", () => {
    const dist = mkdtempSync(join(tmpdir(), "routes-"));
    writeFileSync(join(dist, "index.html"), "<html></html>");
    execFileSync(process.execPath, ["scripts/copy-routes.mjs", dist]);
    for (const { path } of routes.filter((r) => r.path)) {
      expect(existsSync(join(dist, path, "index.html")), path).toBe(true);
    }
    expect(existsSync(join(dist, "404.html"))).toBe(true);
  });
});
