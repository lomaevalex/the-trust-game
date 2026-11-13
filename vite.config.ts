// @lovable.dev/vite-tanstack-config already includes tanstackStart, viteReact, tailwindcss,
// tsConfigPaths, nitro, etc. — do NOT add them manually.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  // Amvera: plain Node server (node .output/server/index.mjs), listens on 0.0.0.0:$PORT.
  nitro: {
    preset: "node-server",
    output: { dir: ".output", serverDir: ".output/server", publicDir: ".output/public" },
  },
});
