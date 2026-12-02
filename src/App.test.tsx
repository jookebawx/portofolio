import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { LanguageProvider } from "./i18n/LanguageProvider";

const html = renderToStaticMarkup(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);
const count = (pattern: RegExp) => html.match(pattern)?.length ?? 0;

describe("portfolio document", () => {
  it("has one h1 and the page landmarks", () => {
    expect(count(/<h1[ >]/g)).toBe(1);
    for (const tag of ["header", "nav", "main", "footer"]) {
      expect(count(new RegExp(`<${tag}[ >]`, "g")), tag).toBe(1);
    }
  });

  it("has every section id", () => {
    for (const id of [
      "research",
      "publications",
      "software",
      "experience",
      "awards",
      "cv",
      "contact",
    ]) {
      expect(count(new RegExp(`<section id="${id}"`, "g")), id).toBe(1);
    }
  });

  it("offers a skip link, a language switch and a CV download", () => {
    expect(html).toContain('class="skip-link" href="#main-content"');
    expect(count(/<button[^>]*aria-pressed/g)).toBeGreaterThanOrEqual(2);
    expect(html).toMatch(
      /href="[^"]*cv\/Samuel_Sanjaya_CV\.pdf" download="Samuel_Sanjaya_CV\.pdf">Download CV \(PDF\)</,
    );
  });

  it("labels every slider", () => {
    const ids = [...html.matchAll(/<input id="([^"]+)" type="range"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(10);
    for (const id of ids) {
      expect(html).toContain(`for="${id}"`);
    }
  });

  it("opens every external link safely", () => {
    const external = html.match(/<a [^>]*target="_blank"[^>]*>/g) ?? [];
    expect(external.length).toBeGreaterThanOrEqual(5);
    for (const tag of external) {
      expect(tag).toContain('rel="noreferrer"');
    }
  });
});
