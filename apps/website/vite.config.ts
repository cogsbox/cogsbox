import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    dedupe: ["react", "react-dom"],
    // The Shape plugin must read and write the same State store as the examples.
    alias: [
      {
        find: /^cogsbox-state$/,
        replacement: fileURLToPath(
          new URL("../../packages/cogsbox-state/src/index.ts", import.meta.url),
        ),
      },
    ],
  },
  plugins: [cloudflare({ viteEnvironment: { name: "ssr" } }), tanstackStart(), react()],
});
