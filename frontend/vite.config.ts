import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev: Vite serves the app with hot reload and forwards /api to the Go server.
// Prod: `npm run build` writes dist/, which the Go server serves.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: { "/api": "http://localhost:8090" },
  },
});
