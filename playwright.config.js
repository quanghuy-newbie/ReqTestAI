import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { baseURL: "http://127.0.0.1:3101", headless: true },
  webServer: {
    command: "node server.js",
    url: "http://127.0.0.1:3101",
    env: { PORT: "3101", REQTESTAI_DATA: "./data/e2e" },
    reuseExistingServer: false,
  },
});
