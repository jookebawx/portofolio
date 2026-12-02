import routePaths from "./routes.json";

// src/routes.json owns the route paths; scripts/copy-routes.mjs reads the same file.
export { routePaths };

const base = import.meta.env.BASE_URL;

// "research" -> "/portofolio/research/"; "" -> the base itself.
export const hrefFor = (path: string) => (path ? `${base}${path}/` : base);

// "/portofolio/research/" -> "research"; anything outside the base is returned trimmed.
export function pathOf(pathname: string) {
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  return rest.replace(/^\/+|\/+$/g, "");
}
