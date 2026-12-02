import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves the site at https://jookebawx.github.io/portofolio/.
  base: "/portofolio/",
  build: {
    target: "es2022",
  },
  server: {
    host: "127.0.0.1",
  },
});
