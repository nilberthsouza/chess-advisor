import { defineConfig } from '@playwright/test';

const viewports = { celular: [360, 740], tablet: [768, 1024], desktop: [1280, 800] };

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173/chess-advisor/' },
  projects: Object.entries(viewports).map(([name, [width, height]]) => ({
    name,
    use: { viewport: { width, height }, hasTouch: width < 1024 },
  })),
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/chess-advisor/',
    reuseExistingServer: false,
  },
});
