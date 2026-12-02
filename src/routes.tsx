import type { ComponentType } from "react";
import type { Localized } from "./content/i18n";
import { pages, profile, ui } from "./content/site";
import { AboutPage, DemoPage, HomePage, PublicationsPage, ResearchPage } from "./pages";
import { routePaths } from "./paths";

export interface Route {
  id: keyof typeof routePaths;
  path: string;
  label: Localized;
  title: Localized; // document.title
  Page: ComponentType;
}

const titled = (label: Localized): Localized => ({
  en: `${label.en} — ${profile.name}`,
  ja: `${label.ja} — ${profile.nameKana}`,
});

// The one route table: nav, document.title, active state and not-found all derive from it.
export const routes: ReadonlyArray<Route> = [
  { id: "home", path: routePaths.home, label: pages.home, title: ui.pageTitle, Page: HomePage },
  {
    id: "research",
    path: routePaths.research,
    label: pages.research,
    title: titled(pages.research),
    Page: ResearchPage,
  },
  {
    id: "demo",
    path: routePaths.demo,
    label: pages.demo,
    title: titled(pages.demo),
    Page: DemoPage,
  },
  {
    id: "publications",
    path: routePaths.publications,
    label: pages.publications,
    title: titled(pages.publications),
    Page: PublicationsPage,
  },
  {
    id: "about",
    path: routePaths.about,
    label: pages.about,
    title: titled(pages.about),
    Page: AboutPage,
  },
];

export const notFoundTitle = titled(ui.notFound);
