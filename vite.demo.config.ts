import { defineConfig } from "vite";
import cards from "./vite.config";

// The live demo and the setup guide: the real cards on made-up machines, assembled in _site/ for
// GitHub Pages. Paths are relative, so the site works under /ha-host-pulse/ and from any folder.
export default defineConfig({
  root: "demo",
  base: "./",
  oxc: cards.oxc,
  server: cards.server,
  build: {
    outDir: "../_site",
    emptyOutDir: true,
    target: "es2021",
    rollupOptions: { input: ["demo/index.html", "demo/setup/index.html"] },
  },
});
