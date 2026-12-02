import { describe, expect, it } from "vitest";
import type { Localized } from "./i18n";
import {
  awards,
  cv,
  demo,
  experience,
  profile,
  projects,
  publications,
  researchFigures,
  sections,
  STATUS,
  ui,
} from "./site";

// Collect every Localized leaf (an object with string en and ja) in a content tree.
function localizedLeaves(node: unknown, found: Localized[] = []): Localized[] {
  if (node && typeof node === "object") {
    const record = node as Record<string, unknown>;
    if (typeof record.en === "string" && typeof record.ja === "string") {
      found.push(record as unknown as Localized);
    } else {
      Object.values(record).forEach((child) => localizedLeaves(child, found));
    }
  }
  return found;
}

const allLinks = [
  ...publications.flatMap((p) => p.links.map((l) => l.href)),
  ...projects.map((p) => p.href),
  profile.github,
  profile.linkedin,
];

describe("bilingual content", () => {
  it("has non-empty English and Japanese text in every Localized value", () => {
    const leaves = localizedLeaves({
      sections,
      profile,
      publications,
      researchFigures,
      projects,
      experience,
      awards,
      cv,
      demo,
      ui,
      STATUS,
    });
    expect(leaves.length).toBeGreaterThan(100);
    for (const leaf of leaves) {
      expect(leaf.en.trim(), JSON.stringify(leaf)).not.toBe("");
      expect(leaf.ja.trim(), JSON.stringify(leaf)).not.toBe("");
    }
  });
});

describe("publication provenance", () => {
  it("gives every publication a known status", () => {
    for (const pub of publications) {
      expect(Object.keys(STATUS)).toContain(pub.status);
    }
  });

  it("marks exactly the in-press and published statuses as peer reviewed", () => {
    const reviewed = Object.entries(STATUS)
      .filter(([, status]) => status.peerReviewed)
      .map(([id]) => id)
      .sort();
    expect(reviewed).toEqual(["in-press", "published"]);
  });

  it("links the published paper to doi.org", () => {
    const published = publications.find((p) => p.status === "published");
    expect(published?.links.some((l) => new URL(l.href).hostname === "doi.org")).toBe(true);
  });

  it("never links or hosts a PDF", () => {
    for (const href of allLinks) {
      expect(new URL(href).pathname.toLowerCase().endsWith(".pdf")).toBe(false);
    }
  });
});

describe("software", () => {
  it("links every project to github.com", () => {
    for (const project of projects) {
      expect(new URL(project.href).hostname).toBe("github.com");
    }
  });
});
