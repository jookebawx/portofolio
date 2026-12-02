import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { profile } from "./content/site";
import { LanguageProvider } from "./i18n/LanguageProvider";
import { routes } from "./routes";

const render = (path: string) =>
  renderToStaticMarkup(
    <LanguageProvider>
      <App path={path} />
    </LanguageProvider>,
  );
const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0;

describe.each(routes)("page $id", ({ id, path, label }) => {
  const html = render(path);

  it("has one h1 and the page landmarks", () => {
    expect(count(html, /<h1[ >]/g)).toBe(1);
    for (const tag of ["header", "nav", "main", "footer"]) {
      expect(count(html, new RegExp(`<${tag}[ >]`, "g")), tag).toBe(1);
    }
  });

  it("marks only its own nav item as the current page", () => {
    const current = html.match(/<a [^>]*aria-current="page"[^>]*>[^<]*<\/a>/g) ?? [];
    if (id === "home") expect(current).toHaveLength(0);
    else {
      expect(current).toHaveLength(1);
      expect(current[0]).toContain(`>${label.en}<`);
    }
  });

  it("has contact links in the footer", () => {
    const footer = html.slice(html.indexOf("<footer"));
    expect(footer).toContain(`href="mailto:${profile.email}"`);
    expect(footer).toContain(`href="${profile.github}"`);
    expect(footer).toContain(`href="${profile.linkedin}"`);
  });

  it("offers a skip link and a language switch", () => {
    expect(html).toContain('class="skip-link" href="#main-content"');
    expect(count(html, /<button[^>]*aria-pressed/g)).toBeGreaterThanOrEqual(2);
  });

  it("opens every external link safely", () => {
    const external = html.match(/<a [^>]*target="_blank"[^>]*>/g) ?? [];
    expect(external.length).toBeGreaterThanOrEqual(2);
    for (const tag of external) expect(tag).toContain('rel="noreferrer"');
  });
});

describe("page content", () => {
  it("names the researcher in the Home h1", () => {
    expect(render("")).toMatch(/<h1[^>]*>.*?Samuel.*?Sanjaya.*?<\/h1>/);
    expect(render("").replace(/<[^>]+>/g, "")).toContain("Samuel Sanjaya");
    const h1 = render("").match(/<h1[^>]*>(.*?)<\/h1>/)?.[1] ?? "";
    expect(h1.replace(/<[^>]+>/g, "")).toBe("Samuel Sanjaya");
  });

  it("links Home to every other page with real hrefs", () => {
    const html = render("");
    for (const route of routes.filter((r) => r.path)) {
      expect(html).toContain(`href="/${route.path}/"`);
    }
  });

  it("puts the demo, with labelled sliders, only on the Demo page", () => {
    const html = render("demo");
    const ids = [...html.matchAll(/<input id="([^"]+)" type="range"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(10);
    for (const id of ids) expect(html).toContain(`for="${id}"`);
    expect(render("research")).not.toContain('type="range"');
  });

  it("puts the CV download on the About page", () => {
    expect(render("about")).toMatch(
      /href="[^"]*cv\/Samuel_Sanjaya_CV\.pdf" download="Samuel_Sanjaya_CV\.pdf">Download CV \(PDF\)</,
    );
  });

  it("has every publication on the Publications page", () => {
    const html = render("publications");
    expect(count(html, /<article id="/g)).toBe(4);
  });

  it("renders a not-found view with a link home for unknown paths", () => {
    const html = render("nope");
    expect(count(html, /<h1[ >]/g)).toBe(1);
    expect(html).toContain("Page not found.");
    expect(html).toContain('href="/">Back to home<');
    expect(html).not.toContain("aria-current");
  });
});
