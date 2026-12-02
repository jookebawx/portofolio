import { useEffect, useRef, useState } from "react";
import type { Lang } from "./content/i18n";
import { profile, sections, ui } from "./content/site";
import { useLang, useT } from "./i18n/LanguageProvider";
import { useReveal } from "./motion/useReveal";
import { ExternalLink, NotFoundPage } from "./pages";
import { hrefFor, pathOf, routePaths } from "./paths";
import { notFoundTitle, routes } from "./routes";

function LanguageSwitch() {
  const { lang, setLang } = useLang();
  const t = useT();
  const options: ReadonlyArray<[Lang, string]> = [
    ["en", "EN"],
    ["ja", "日本語"],
  ];
  return (
    <div className="lang-switch" role="group" aria-label={t(ui.language)}>
      {options.map(([code, text]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function SiteHeader({ path }: { path: string }) {
  const t = useT();
  const { lang } = useLang();
  return (
    <header className="site-header">
      <div className="header-utility">
        <LanguageSwitch />
      </div>
      <div className="header-row">
        <p className="header-brand">
          <a className="header-name" href={hrefFor(routePaths.home)}>
            {profile.name}
          </a>
          {lang === "ja" && (
            <span className="header-kana" lang="ja">
              {profile.nameKana}
            </span>
          )}
        </p>
        <nav className="header-nav" aria-label={t(ui.navLabel)}>
          {routes
            .filter((route) => route.path !== routePaths.home)
            .map((route) => (
              <a
                key={route.id}
                href={hrefFor(route.path)}
                aria-current={route.path === path ? "page" : undefined}
              >
                {t(route.label)}
              </a>
            ))}
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  const t = useT();
  return (
    <footer className="site-footer">
      <p className="footer-contact">
        <strong>{t(sections.contact)}</strong>
        <a href={`mailto:${profile.email}`}>{t(ui.email)}</a>
        <ExternalLink href={profile.github} label="GitHub">
          GitHub
        </ExternalLink>
        <ExternalLink href={profile.linkedin} label="LinkedIn">
          LinkedIn
        </ExternalLink>
      </p>
      <p>{t(ui.footer)}</p>
    </footer>
  );
}

// `path` is the route path relative to the base ("" is Home). Without it the page reads the URL.
export function App({ path: initialPath }: { path?: string }) {
  const t = useT();
  const { lang } = useLang();
  const [path, setPath] = useState(
    () => initialPath ?? (typeof window === "undefined" ? "" : pathOf(location.pathname)),
  );
  const route = routes.find((r) => r.path === path);
  const shownPath = useRef(path);
  useReveal(path);

  // Same-origin clicks on links to another known page become pushState navigations.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      const next = pathOf(url.pathname);
      if (!routes.some((r) => r.path === next)) return;
      event.preventDefault();
      history.pushState(null, "", url.href);
      setPath(next);
    };
    const onPopState = () => setPath(pathOf(location.pathname));
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  useEffect(() => {
    document.title = t((route ?? { title: notFoundTitle }).title);
  }, [route, lang]);

  // After a navigation (not the first load): scroll to the anchor or top, and focus <main>.
  useEffect(() => {
    if (shownPath.current === path) return;
    shownPath.current = path;
    const anchor = location.hash && document.getElementById(location.hash.slice(1));
    if (anchor) anchor.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [path]);

  const Page = route?.Page ?? NotFoundPage;
  return (
    <>
      <a className="skip-link" href="#main-content">
        {t(ui.skip)}
      </a>
      <div className="page">
        <SiteHeader path={path} />
        <main id="main-content" tabIndex={-1}>
          <Page key={route?.id ?? "not-found"} />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
