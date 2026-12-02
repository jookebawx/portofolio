// Post-build: GitHub Pages serves a folder's index.html, so each route gets a copy of the app
// shell, and 404.html lets unknown paths render the app's not-found view.
// Usage: node scripts/copy-routes.mjs [distDir]
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dist = process.argv[2] ?? "dist";
const routePaths = JSON.parse(
  readFileSync(new URL("../src/routes.json", import.meta.url), "utf8"),
);
const shell = join(dist, "index.html");

for (const path of Object.values(routePaths).filter(Boolean)) {
  mkdirSync(join(dist, path), { recursive: true });
  copyFileSync(shell, join(dist, path, "index.html"));
}
copyFileSync(shell, join(dist, "404.html"));
