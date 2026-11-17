import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    allowedHosts: true, // Do not use in Production, allow requests from any hostname
    hmr: {
      clientPort: 80,
      protocol: "ws",
    },
    watch: {
      usePolling: true,
      interval: 300,
      ignored: ["node_modules"],
    },
  },
});
