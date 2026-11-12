import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    env: {
      MONGODB_URI: "mongodb://127.0.0.1:27017/eyeopsy_test",
      JWT_SECRET: "test_super_secret_jwt_key_at_least_32_chars_long",
      APP_URL: "http://localhost:3000",
      CRON_SECRET: "test_cron_secret_key_at_least_16_chars",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
