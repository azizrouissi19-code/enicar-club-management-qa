// Configuration Playwright du plan de test (CR2) : 25 tests, 5 par type de test du cours.
// Lancement : npx playwright test -c playwright.plan.config.js        (ligne de commande)
//             npx playwright test -c playwright.plan.config.js --ui   (interface graphique UI Mode)
// Étiquettes : @api (module request seul), @manuel (intervention du testeur), @maintenance (environnement modifié),
//              @regression (relance d'autres tests) : ces tests ne s'exécutent que dans le projet edge.
import { defineConfig } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://localhost:5173";

export default defineConfig({
  testDir: "./tests/plan",          // fonctionnels/, non-fonctionnels/, structurels/, changements/, maintenance/
  outputDir: process.env.PW_OUTPUT || "../qa/results/plan-artifacts",
  timeout: 60000,
  workers: 1,                       // exécution séquentielle : les tests partagent la même base de données
  reporter: process.env.PW_NESTED
    ? [["json"]]
    : [["list"], ["json", { outputFile: "../qa/results/plan/resultats.json" }], ["html", { outputFolder: "../qa/results/plan-report", open: "never" }]],
  use: {
    baseURL: BASE_URL,              // frontend React (Vite)
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    viewport: { width: 1440, height: 900 },
    locale: "fr-FR",
  },
  projects: [
    { name: "edge", use: { channel: "msedge" } },                                            // Microsoft Edge installé sur le poste
    { name: "firefox", use: { browserName: "firefox" }, grepInvert: /@api|@manuel|@maintenance|@regression|@chromium/ }, // Firefox téléchargé par « npx playwright install firefox »
  ],
  webServer: {
    command: `npx vite --port ${new URL(BASE_URL).port} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 60000,
  },
});
