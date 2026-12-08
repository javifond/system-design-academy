import { defineConfig, devices } from '@playwright/test';

// Each parallel-week worktree sets its own PW_PORT so their preview servers don't collide.
const port = process.env['PW_PORT'] ?? '4321';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    // The offline worker precaches the whole site (about 12 MB) on first visit; in every test's
    // fresh context that would swamp the shared preview server. offline.spec.ts opts back in.
    serviceWorkers: 'block',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // `--ignore-lock` keeps the server in the foreground so Playwright owns it. Without it, Astro
    // backgrounds the preview when it detects an AI agent, and Playwright reports "exited early".
    command: `pnpm preview --host 127.0.0.1 --port ${port} --ignore-lock`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: true,
  },
});
