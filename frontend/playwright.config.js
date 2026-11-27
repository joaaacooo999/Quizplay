import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  // El equipo Windows de revisión tiene 4 GB de RAM; evitar competir entre navegadores.
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5175',
    viewport: { width: 1440, height: 900 },
    launchOptions: process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
    screenshot: 'only-on-failure',
    // Conservar DOM/red en la traza sin capturas continuas en este equipo.
    // La captura del estado fallido sigue habilitada arriba.
    trace: { mode: 'retain-on-failure', screenshots: false },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5175 --strictPort',
    url: 'http://127.0.0.1:5175',
    // Cada ejecución usa esta copia; un puerto ocupado debe fallar explícitamente.
    reuseExistingServer: false,
  },
})
