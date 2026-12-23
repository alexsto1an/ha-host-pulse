import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// Vite 8 transpiles TypeScript with Oxc, which ignores tsconfig's decorator flags. Lit's decorators
// need legacy decorators and class fields that assign, or the fields shadow the reactive accessors.
export default defineConfig({
  oxc: {
    decorator: { legacy: true },
    assumptions: { setPublicClassFields: true },
    typescript: { removeClassFieldsWithoutInitializer: true },
  },
  define: { __CARD_VERSION__: JSON.stringify(pkg.version) },
  // Some sandboxed launchers don't deliver file system events; PULSE_POLL=1 polls.
  server: { watch: { usePolling: process.env.PULSE_POLL === "1" } },
  build: {
    // The integration serves the card, so the bundle lives inside it.
    outDir: "custom_components/host_pulse/frontend",
    emptyOutDir: true,
    target: "es2021",
    lib: { entry: "src/index.ts", formats: ["es"], fileName: () => "host-pulse.js" },
    // Keeps Lit's license notice
    rolldownOptions: { output: { comments: { legal: true } } },
  },
  test: { include: ["test/**/*.test.ts"], environment: "node" },
});
