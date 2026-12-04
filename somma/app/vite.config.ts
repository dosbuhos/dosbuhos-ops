import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// Builds the PWA into ../public, which is what the Worker's `assets` binding
// serves. Replit's dev-only plugins (runtime error modal, cartographer, dev
// banner) are gone, and so is the old requirement for PORT and BASE_PATH env
// vars — the app is served from the root of its own domain here.
export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // Was ../../attached_assets in the Replit monorepo. The two images the app
      // actually imports now live with the source.
      "@assets": path.resolve(import.meta.dirname, "src", "assets"),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "..", "public"),
    emptyOutDir: true,
  },
  server: { host: "0.0.0.0" },
  preview: { host: "0.0.0.0" },
});
