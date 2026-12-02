import "@fontsource-variable/inter-tight";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { LanguageProvider } from "./i18n/LanguageProvider";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element was not found");
}

// Hidden start states in styles.css apply only under these classes, so without JavaScript every
// element is visible. "intro" scopes the load sequence and is removed once it has finished.
const root = document.documentElement;
root.classList.add("motion", "intro");
window.setTimeout(() => root.classList.remove("intro"), 2400);

createRoot(rootElement).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
