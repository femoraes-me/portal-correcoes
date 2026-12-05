const fs = require("fs");
const { defineConfig } = require("@playwright/test");

const CHROMIUM_FALLBACK =
    "/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell";

const executablePath =
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (fs.existsSync(CHROMIUM_FALLBACK) ? CHROMIUM_FALLBACK : undefined);

module.exports = defineConfig({
    testDir: "./tests/e2e",
    timeout: 30000,
    fullyParallel: false,
    retries: 0,
    reporter: [["list"]],
    use: {
        baseURL: "http://127.0.0.1:3100",
        headless: true,
        viewport: { width: 768, height: 1024 },
        launchOptions: {
            ...(executablePath ? { executablePath } : {}),
            args: ["--no-sandbox", "--disable-setuid-sandbox"]
        }
    },
    webServer: {
        command: "node server.js",
        url: "http://127.0.0.1:3100",
        reuseExistingServer: false,
        env: {
            PORT: "3100"
        }
    }
});
