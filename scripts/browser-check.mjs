import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { chromium } from "playwright-core";
import { createServer, preview } from "vite";

const executableCandidates = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];

const executablePath = executableCandidates.find(existsSync);

if (!executablePath) {
  throw new Error("No supported system Chromium browser was found");
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

// The headline strings come from the content module itself (it has extensionless imports).
const loader = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "silent",
});
const { profile } = await loader.ssrLoadModule("/src/content/site.ts");
await loader.close();
// src/routes.json owns the route paths ("" is Home).
const routePaths = JSON.parse(readFileSync("src/routes.json", "utf8"));

const screenshotDirectory = join(tmpdir(), "portfolio-browser-check-20260801");
mkdirSync(screenshotDirectory, { recursive: true });

const server = await preview({
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
  },
});

const siteUrl = server.resolvedUrls?.local[0] ?? "http://127.0.0.1:4173/";
const url = (path) => new URL(path ? `${path}/` : "", siteUrl).href;
let browser;

// Motion checks: reveals complete, reduced motion shows everything at once, no overflow at 390px.
async function checkMotion() {
  const revealed = (target) =>
    target
      .evaluate(() =>
        [
          ...document.querySelectorAll(
            "[data-reveal], [data-reveal] .flow-box, .section > :is(h1, h2), .section-body, .hl > span",
          ),
        ].filter((el) => getComputedStyle(el).opacity !== "1"),
      )
      .then((bad) => bad.length);

  // (d) during the load animation, then after it.
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await phone.goto(siteUrl, { waitUntil: "commit" });
  for (const wait of [100, 400, 800, 3000]) {
    await phone.waitForTimeout(wait);
    const o = await phone.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    assert(
      o.content <= o.viewport,
      `Overflow at 390px during load (${wait}ms): ${o.content}px`,
    );
  }
  await phone.close();

  // (b) every reveal element is fully shown after scrolling to the bottom in steps.
  const full = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await full.goto(url(routePaths.about), { waitUntil: "networkidle" });
  const height = await full.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 400) {
    await full.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await full.waitForTimeout(60);
  }
  await full.waitForTimeout(900);
  const total = await full.locator("[data-reveal]").count();
  assert(total >= 4, `Expected reveal targets, found ${total}`);
  assert(
    (await full.locator("[data-reveal]:not([data-revealed])").count()) === 0,
    "A [data-reveal] element was never revealed",
  );
  assert((await revealed(full)) === 0, "A revealed element is not at opacity 1");
  // Reveals also run on a page reached by client navigation.
  await full.getByRole("link", { name: "Research", exact: true }).first().click();
  await full.waitForURL(url(routePaths.research));
  const researchHeight = await full.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= researchHeight; y += 400) {
    await full.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await full.waitForTimeout(60);
  }
  await full.waitForTimeout(900);
  assert(
    (await full.locator("[data-reveal]:not([data-revealed])").count()) === 0 &&
      (await full.locator("[data-reveal]").count()) > 0,
    "Reveals did not run after client navigation",
  );
  assert(
    (await revealed(full)) === 0,
    "An element is not at opacity 1 after client navigation",
  );
  await full.close();

  // (c) reduced motion: everything is shown at once, with no scrolling and no movement.
  const reduced = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const rp = await reduced.newPage();
  for (const path of Object.values(routePaths)) {
    await rp.goto(url(path), { waitUntil: "load" });
    const stuck = await rp.evaluate(
      () =>
        [
          ...document.querySelectorAll(
            "[data-reveal], [data-reveal] .flow-box, .section > :is(h1, h2), .section-body, h1 .hl, h1 .hl > span",
          ),
        ].filter((el) => {
          const style = getComputedStyle(el);
          return (
            style.opacity !== "1" ||
            (style.transform !== "none" && style.transform !== "matrix(1, 0, 0, 1, 0, 0)")
          );
        }).length,
    );
    assert(
      stuck === 0,
      `${stuck} elements are hidden or moved under reduced motion on /${path}`,
    );
  }
  await reduced.close();
}

try {
  browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-first-run"],
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const consoleErrors = [];
  const pageErrors = [];
  const failedLocalRequests = [];
  const remoteRequests = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(siteUrl)) {
      remoteRequests.push(request.url());
    }
  });
  page.on("requestfailed", (request) => {
    if (request.url().startsWith(siteUrl)) {
      failedLocalRequests.push(`${request.method()} ${request.url()}`);
    }
  });

  await page.goto(siteUrl, { waitUntil: "networkidle" });

  assert((await page.title()) === "Samuel Sanjaya — Blockchain researcher", "Unexpected title");
  assert((await page.locator("h1").count()) === 1, "Expected exactly one h1");
  assert(
    (await page.locator("h1").textContent()) === profile.name,
    "Home h1 should be the name",
  );
  assert(await page.locator("h1").isVisible(), "Hero heading is not visible");
  assert((await page.locator("html").getAttribute("lang")) === "en", "Expected html lang en");
  assert((await page.locator(".name-kana").count()) === 0, "English shows no katakana name");

  const externalLinks = await page.locator('a[target="_blank"]').evaluateAll((links) =>
    links.map((link) => ({
      href: link.getAttribute("href"),
      rel: link.getAttribute("rel"),
      label: link.getAttribute("aria-label"),
    })),
  );
  assert(externalLinks.length >= 3, "Expected the paper and profile links");
  assert(
    externalLinks.every((link) => link.rel?.includes("noreferrer")),
    "Unsafe external link rel",
  );
  assert(
    externalLinks.every((link) => link.label?.includes("opens in a new tab")),
    "External link lacks an accessible warning",
  );

  await page.goto(url(routePaths.demo), { waitUntil: "networkidle" });
  assert((await page.locator("h1").textContent()) === "Demo", "Demo page h1 is wrong");
  await page.getByRole("button", { name: "Different image" }).click();
  const verdict = await page.getByRole("status").textContent();
  assert(/(Passes|Fails) Gate/.test(verdict ?? ""), "Demo verdict is missing");
  assert((await page.locator(".demo-table tbody tr").count()) === 4, "Expected four hash rows");

  assert((await page.locator(".bit-grid").count()) === 4, "Expected one bit grid per hash");

  // Manipulations: Reset gives distance 0 on every hash, flips cancel a half turn.
  const distances = () =>
    page
      .locator(".demo-table tbody tr td:nth-child(2)")
      .allTextContents()
      .then((cells) => cells.map(Number));
  const toggle = (name) => page.getByRole("button", { name, exact: true });
  const different = toggle("Different image");
  if ((await different.getAttribute("aria-pressed")) === "true") await different.click();
  await toggle("Reset").click();
  assert(
    (await distances()).length === 4 && (await distances()).every((d) => d === 0),
    `Reset should give distance 0 on all hashes, got ${await distances()}`,
  );
  assert(
    /Passes Gate/.test((await page.getByRole("status").textContent()) ?? ""),
    "Reset copy should pass the Gate",
  );
  // What the hash sees: five views, each explanation quotes the table's distance, and after
  // Reset the pixel difference is 0%.
  const sees = page.locator(".sees");
  assert((await sees.locator(".sees-tabs button").count()) === 5, "Expected five view buttons");
  assert(
    (await page.getByRole("heading", { name: "What the hash sees" }).count()) === 1,
    "Panel heading is missing",
  );
  await page.getByRole("button", { name: "Pixel difference", exact: true }).click();
  assert(
    (await sees.locator("[data-pixels-changed]").textContent()) === "0%",
    `Pixel difference after Reset should be 0%, got ${await sees.locator("[data-pixels-changed]").textContent()}`,
  );
  await toggle("Flip horizontally").click();
  const tableDistances = await distances();
  const views = ["pHash", "aHash", "HSV hash", "sHash"];
  for (const [i, name] of views.entries()) {
    await page.getByRole("button", { name, exact: true }).click();
    assert(
      (await sees.locator(".sees-tabs [aria-pressed=true]").count()) === 1,
      `Only ${name} should be pressed`,
    );
    const text = (await sees.locator("[data-explain]").textContent()) ?? "";
    assert(
      new RegExp(String.raw`\b${tableDistances[i]}\b`).test(text),
      `${name} explanation should quote distance ${tableDistances[i]}: ${text}`,
    );
    assert((await sees.locator("canvas").count()) > 0, `${name} view draws no canvas`);
  }
  await page.getByRole("button", { name: "Pixel difference", exact: true }).click();
  assert(
    (await sees.locator("[data-pixels-changed]").textContent()) !== "0%",
    "A flipped copy should change pixels",
  );
  await toggle("Flip horizontally").click();
  assert(
    (await distances()).every((d) => d === 0),
    "Un-flipping should return every distance to 0",
  );
  await toggle("Flip horizontally").click();
  assert(
    (await distances()).some((d) => d > 0),
    "Flip horizontally changed no distance",
  );
  await toggle("Flip vertically").click();
  await toggle("180°").click();
  assert(
    (await distances()).every((d) => d === 0),
    `Both flips and a half turn should cancel, got ${await distances()}`,
  );
  await toggle("Flip vertically").click();
  await toggle("180°").click();
  assert(
    (await toggle("Flip horizontally").getAttribute("aria-pressed")) === "true",
    "Flip horizontally should stay pressed",
  );
  const rows = await page.locator("[data-score-row]").count();
  assert(rows === 4, `Expected a score row for each hash, got ${rows}`);
  const scores = (await page.locator("[data-score-row] .score").allTextContents()).map(Number);
  const total = Number(await page.locator("[data-score-total]").textContent());
  // Each shown score is rounded to two decimals, so the sum can differ from the total by up to 0.02.
  assert(
    Math.abs(scores.reduce((a, b) => a + b, 0) - total) <= 0.021,
    `Scores ${scores} do not add up to the total ${total}`,
  );
  await toggle("Reset").click();
  const wide = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".demo-controls").first().scrollIntoViewIfNeeded();
  const narrow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert(
    narrow.content <= narrow.viewport,
    `Overflow at 390px with the demo: ${narrow.content}px`,
  );
  await page.setViewportSize(wide);

  // Resolver demo: the sample is registered on two chains, a one-pixel edit is not, and a broken
  // metadata URL empties the NFT card without touching the lookup.
  await page.goto(url(routePaths.demo), { waitUntil: "networkidle" });
  assert((await page.locator("h1").count()) === 1, "Demo page should keep one h1");
  assert(
    (await page.locator("main h2").allTextContents()).join("|") ===
      "Try the resolver contract|Try the Gate stage",
    "Demo page should show the resolver demo, then the Gate demo",
  );
  const resolverPanel = page.locator("#resolver");
  const hashShown = () => resolverPanel.locator("[data-hash]").textContent();
  await resolverPanel.getByRole("button", { name: "Use the sample artwork" }).click();
  await resolverPanel.locator("[data-records] li").first().waitFor();
  const records = await resolverPanel.locator("[data-records]").textContent();
  assert(
    (await resolverPanel.locator("[data-records] li").count()) === 2 &&
      /Ethereum mainnet/.test(records ?? "") &&
      /Polygon/.test(records ?? ""),
    `Sample artwork should have records on two chains, got ${records}`,
  );
  const sampleHash = await hashShown();
  assert(/^[0-9a-f]{64}$/.test(sampleHash ?? ""), `Unexpected hash ${sampleHash}`);
  await resolverPanel.getByRole("button", { name: "Use a one-pixel edit" }).click();
  await resolverPanel.locator("[data-no-record]").waitFor();
  assert((await hashShown()) !== sampleHash, "A one-pixel edit should change the hash");
  assert(
    /No NFT record for this exact file/.test(
      (await resolverPanel.locator("[data-no-record]").textContent()) ?? "",
    ),
    "A one-pixel edit should have no record",
  );
  assert((await resolverPanel.locator("[data-empty-nft]").count()) === 0, "NFT starts intact");
  await resolverPanel.getByRole("button", { name: "Break the metadata URL" }).click();
  await resolverPanel.locator("[data-empty-nft]").waitFor();
  assert(
    (await resolverPanel.locator(".resolver-nft canvas").count()) === 0,
    "A broken URL should remove the image",
  );
  assert(
    (await resolverPanel.locator("[data-no-record]").count()) === 1,
    "The toggle should not change the lookup result",
  );
  await resolverPanel.getByRole("button", { name: "Use the sample artwork" }).click();
  await resolverPanel.locator("[data-records] li").first().waitFor();
  assert(
    (await resolverPanel.locator("[data-records] li").count()) === 2 &&
      (await hashShown()) === sampleHash,
    "With the URL broken, the sample should still resolve to two records",
  );
  await resolverPanel.getByRole("button", { name: "Use a one-pixel edit" }).click();
  await resolverPanel.getByRole("button", { name: "Register this file" }).click();
  assert(
    (await resolverPanel.locator("[data-records] li").count()) === 1,
    "Registering the edit should add one record for it",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  const resolverNarrow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert(
    resolverNarrow.content <= resolverNarrow.viewport,
    `Overflow at 390px with the resolver demo: ${resolverNarrow.content}px`,
  );
  await page.setViewportSize(wide);

  // Presets: Flipped moves a distance and is marked pressed until a control is touched by hand;
  // Exact copy gives four zero distances.
  await toggle("Flipped").click();
  assert(
    (await distances()).some((d) => d > 0),
    "The Flipped preset changed no distance",
  );
  assert(
    (await toggle("Flipped").getAttribute("aria-pressed")) === "true",
    "The chosen preset should be pressed",
  );
  await page.locator("#demo-crop").fill("25");
  assert(
    (await toggle("Flipped").getAttribute("aria-pressed")) === "false",
    "Moving a slider should clear the preset",
  );
  await toggle("Exact copy").click();
  assert(
    (await distances()).length === 4 && (await distances()).every((d) => d === 0),
    `Exact copy should give four zero distances, got ${await distances()}`,
  );

  // Deep links: every URL loads directly with 200 and its own h1.
  const h1Of = {
    home: profile.name,
    research: "Research",
    demo: "Demo",
    publications: "Publications and talks",
    about: "About",
  };
  for (const [id, path] of Object.entries(routePaths)) {
    const response = await page.goto(url(path), { waitUntil: "networkidle" });
    assert(response?.status() === 200, `/${path}: expected 200, got ${response?.status()}`);
    assert((await page.locator("h1").count()) === 1, `/${path}: expected one h1`);
    assert(
      (await page.locator("h1").textContent()) === h1Of[id],
      `/${path}: h1 is ${await page.locator("h1").textContent()}`,
    );
    assert(
      (await page.locator("footer a[href^='mailto:']").count()) === 1,
      `/${path}: footer lacks the email link`,
    );
  }
  for (const path of ["404.html", "no-such-page/"]) {
    const response = await page.goto(new URL(path, siteUrl).href, { waitUntil: "networkidle" });
    assert(response?.status() === 200, `/${path}: expected the app shell`);
    assert(
      (await page.locator("h1").textContent()) === "Page not found.",
      `/${path}: expected the not-found view`,
    );
    assert(
      (await page.getByRole("link", { name: "Back to home" }).getAttribute("href")) ===
        new URL(siteUrl).pathname,
      "Not-found link does not go home",
    );
  }

  // Client navigation: URL, h1, title, aria-current and focus change; the document does not reload.
  await page.goto(siteUrl, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    window.__marker = "alive";
  });
  const nav = page.locator("nav.header-nav");
  const goTo = async (id, label) => {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await page.waitForURL(url(routePaths[id]));
    assert((await page.locator("h1").textContent()) === h1Of[id], `Client nav to ${id}: h1`);
    assert(
      (await page.title()) === `${label} — Samuel Sanjaya`,
      `Client nav to ${id}: title is ${await page.title()}`,
    );
    assert(
      (await nav.locator('[aria-current="page"]').textContent()) === label,
      `Client nav to ${id}: aria-current`,
    );
    assert((await page.evaluate(() => window.__marker)) === "alive", `${id}: full reload`);
    assert(
      (await page.evaluate(() => document.activeElement?.id)) === "main-content",
      `${id}: focus did not move to main`,
    );
    assert((await page.evaluate(() => window.scrollY)) === 0, `${id}: did not scroll to top`);
  };
  await goTo("research", "Research");
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
  await goTo("demo", "Demo");
  await goTo("publications", "Publications");
  await goTo("about", "About");
  await page.goBack();
  await page.waitForURL(url(routePaths.publications));
  assert(
    (await page.locator("h1").textContent()) === h1Of.publications,
    "Back did not return to Publications",
  );
  assert((await page.evaluate(() => window.__marker)) === "alive", "Back reloaded the page");
  await page.getByRole("link", { name: "Samuel Sanjaya", exact: true }).first().click();
  await page.waitForURL(siteUrl);
  assert((await page.locator("h1").textContent()) === profile.name, "Wordmark did not go Home");
  await page.getByRole("link", { name: /Preliminary Study/ }).click();
  await page.waitForURL(`${url(routePaths.publications)}#css-2026`);
  assert(
    await page.locator("#css-2026").isVisible(),
    "Working block did not reach its publication",
  );

  // Language: switching on /demo/ and navigating on keeps Japanese and the katakana name.
  await page.goto(url(routePaths.demo), { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "日本語" }).click();
  await page.waitForFunction(() => document.documentElement.lang === "ja");
  assert(
    await page.getByRole("heading", { name: "ハッシュから見た画像", level: 4 }).isVisible(),
    "Japanese panel heading is not visible",
  );
  assert(
    await page
      .getByRole("heading", { name: "リゾルバコントラクトを試す", level: 2 })
      .isVisible(),
    "Japanese resolver title is not visible",
  );
  assert(
    (await page.locator(".header-kana").textContent()) === profile.nameKana,
    "Header lacks the katakana name",
  );
  await nav.getByRole("link", { name: "経歴", exact: true }).click();
  await page.waitForURL(url(routePaths.about));
  assert((await page.locator("html").getAttribute("lang")) === "ja", "Language was lost");
  assert((await page.locator("h1").textContent()) === "経歴", "Japanese About h1");
  assert((await page.title()) === `経歴 — ${profile.nameKana}`, "Japanese title");
  assert(
    (await page.locator(".header-kana").textContent()) === profile.nameKana,
    "Katakana name missing on About",
  );
  assert(
    (await page.evaluate(() => localStorage.getItem("lang"))) === "ja",
    "Language choice was not stored",
  );
  await page.getByRole("link", { name: "Samuel Sanjaya", exact: true }).first().click();
  await page.waitForURL(siteUrl);
  assert(
    (await page.locator("h1").textContent()) === `${profile.nameKana} ${profile.name}`,
    "Japanese Home h1 should hold both names",
  );
  const kanaAbove = await page.evaluate(() => {
    const kana = document.querySelector(".name-kana")?.getBoundingClientRect();
    const latin = document.querySelector(".name-latin")?.getBoundingClientRect();
    return Boolean(kana && latin && kana.bottom <= latin.top + 1);
  });
  assert(kanaAbove, "Katakana line should sit above the Latin name");
  assert(
    await page.getByText(profile.headline.ja).isVisible(),
    "Japanese lead line is not visible",
  );
  await page.getByRole("button", { name: "EN" }).click();
  await page.waitForFunction(() => document.documentElement.lang === "en");
  assert(
    (await page.locator("html").getAttribute("lang")) === "en",
    "Switching back to English failed",
  );

  await page.goto(siteUrl, { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  assert(
    (await page.locator(":focus").textContent())?.trim() === "Skip to main content",
    "Skip link is not the first keyboard target",
  );
  await page.keyboard.press("Enter");
  assert(
    (await page.locator(":focus").getAttribute("id")) === "main-content",
    "Skip link did not move focus to main",
  );

  await page.goto(url(routePaths.about), { waitUntil: "networkidle" });
  const cvHref = await page
    .getByRole("link", { name: "Download CV (PDF)" })
    .getAttribute("href");
  const cv = await page.request.get(new URL(cvHref ?? "", siteUrl).href);
  assert(
    cv.ok() && (cv.headers()["content-type"] ?? "").includes("pdf"),
    "CV download link does not serve a PDF",
  );

  const desktopScreenshot = join(screenshotDirectory, "desktop.png");
  await page.goto(siteUrl, { waitUntil: "networkidle" });
  await page.screenshot({ path: desktopScreenshot, fullPage: true });

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(siteUrl, { waitUntil: "networkidle" });
  const tabletOverflow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert(
    tabletOverflow.content <= tabletOverflow.viewport,
    `Tablet horizontal overflow: ${tabletOverflow.content}px > ${tabletOverflow.viewport}px`,
  );
  const tabletScreenshot = join(screenshotDirectory, "tablet.png");
  await page.screenshot({ path: tabletScreenshot, fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(siteUrl, { waitUntil: "networkidle" });

  const overflow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  assert(
    overflow.content <= overflow.viewport,
    `Mobile horizontal overflow: ${overflow.content}px > ${overflow.viewport}px`,
  );
  for (const path of Object.values(routePaths)) {
    await page.goto(url(path), { waitUntil: "networkidle" });
    const o = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    assert(o.content <= o.viewport, `Overflow at 390px on /${path}: ${o.content}px`);
  }
  await page.goto(siteUrl, { waitUntil: "networkidle" });

  await checkMotion();

  const touchTargets = await page.locator("a:not(.skip-link), button").evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return { label: element.textContent?.trim(), width: rect.width, height: rect.height };
    }),
  );
  assert(
    touchTargets.every((target) => target.width >= 44 && target.height >= 44),
    "A primary touch target is smaller than 44px",
  );

  const mobileScreenshot = join(screenshotDirectory, "mobile.png");
  await page.screenshot({ path: mobileScreenshot, fullPage: true });

  assert(remoteRequests.length === 0, `Remote requests: ${remoteRequests.join(" | ")}`);
  assert(consoleErrors.length === 0, `Console errors: ${consoleErrors.join(" | ")}`);
  assert(pageErrors.length === 0, `Page errors: ${pageErrors.join(" | ")}`);
  assert(
    failedLocalRequests.length === 0,
    `Failed local requests: ${failedLocalRequests.join(" | ")}`,
  );

  console.log(
    JSON.stringify(
      {
        browser: executablePath,
        siteUrl,
        viewports: ["1440x1000", "768x1024", "390x844"],
        externalLinks: externalLinks.length,
        touchTargets: touchTargets.length,
        consoleErrors: consoleErrors.length,
        pageErrors: pageErrors.length,
        failedLocalRequests: failedLocalRequests.length,
        screenshots: [desktopScreenshot, tabletScreenshot, mobileScreenshot],
      },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
  await new Promise((resolve, reject) => {
    server.httpServer.close((error) => (error ? reject(error) : resolve()));
  });
}
