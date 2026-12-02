import { flushSync } from "react-dom";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang, Localized } from "../content/i18n";
import { ui } from "../content/site";

interface LanguageValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

const LanguageContext = createContext<LanguageValue>({ lang: "en", setLang: () => {} });

function initialLang(): Lang {
  if (typeof window === "undefined") return "en";
  try {
    const stored = window.localStorage.getItem("lang");
    if (stored === "en" || stored === "ja") return stored;
  } catch {
    // Storage can be blocked; fall through to the browser language.
  }
  return navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = ui.pageTitle[lang];
  }, [lang]);

  const setLang = (next: Lang) => {
    const apply = () => setLangState(next);
    // Cross-fade the text where the browser can; otherwise, or under reduced motion, switch at once.
    if (
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      document.startViewTransition(() => flushSync(apply));
    } else {
      apply();
    }
    try {
      window.localStorage.setItem("lang", next);
    } catch {
      // The choice still applies for this visit.
    }
  };

  return <LanguageContext value={{ lang, setLang }}>{children}</LanguageContext>;
}

export const useLang = () => useContext(LanguageContext);

export function useT(): (text: Localized) => string {
  const { lang } = useLang();
  return (text) => text[lang];
}
