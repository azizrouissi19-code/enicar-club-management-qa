/* eslint-disable no-empty-pattern -- Playwright exige la déstructuration du 1er argument, même vide */
/* global process */
// Tests de maintenance — Le système reste-t-il correct après une évolution ?
// Équipe boîte noire (Mohamed Bouchahda). Chaque test vérifie la modification, puis enchaîne une régression.
// Préparation MANUELLE de l'environnement modifié (voir qa/results/plan/maintenance-preparation.md).
import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { API, ADMIN, DATE_FUTURE, capture, jeton, connexion, menu, nouveauMembre, nouvelleSalle, relancer } from "../outils.js";

const R = (exigences) => ({ annotation: [{ type: "responsable", description: "Mohamed Bouchahda" }, { type: "exigences", description: exigences }] });
const sh = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" });
mkdirSync("../qa/results/plan/relances", { recursive: true });

async function regression(ti, nom, args, env, minimum) {
  const tests = relancer(args, env);
  writeFileSync(`../qa/results/plan/relances/${nom}.json`, JSON.stringify(tests, null, 2));
  await ti.attach(`${nom}-regression`, { body: tests.map((t) => `${t.statut.padEnd(8)} [${t.projet}] ${t.titre}`).join("\n"), contentType: "text/plain" });
  expect(tests.length).toBeGreaterThanOrEqual(minimum);
  for (const t of tests) expect.soft(t.statut, `régression : ${t.titre}`).toBe("passed");
}

test.describe("Tests de maintenance", () => {
  test.describe.configure({ timeout: 15 * 60_000 });

  // Migration · Intégration : même application (jar inchangé) sur MariaDB 10.4 (conteneur tm01-mariadb, backend sur le port 9091)
  test("TM-01 : Migration de la base de données vers MariaDB (XAMPP)", { tag: ["@TM", "@intégration", "@maintenance"], ...R("ENF-10, ENF-08") }, async ({ request }, ti) => {
    const API1 = "http://localhost:9091/api";
    await test.step("La base de l'application est bien MariaDB", async () => {
      const version = sh("docker", ["exec", "tm01-mariadb", "mariadb", "-uroot", "-N", "-e", "SELECT VERSION()"]).trim();
      await ti.attach("version-sgbd", { body: version, contentType: "text/plain" });
      expect(version).toMatch(/MariaDB/i);
      expect((await request.get(`${API1}/clubs`)).status()).toBe(200);
    });
    await test.step("Régression de l'API sur MariaDB : TST-01 à TST-04 et TNF-02", () => regression(ti, "TM-01", ["--project=edge", "--grep", '"TST-0[1-4]|TNF-02"'], { API_URL: API1 }, 5));
    await test.step("Les données écrites sont dans MariaDB", async () => {
      const n = +sh("docker", ["exec", "tm01-mariadb", "mariadb", "-uroot", "-N", "-e", "SELECT COUNT(*) FROM enicar_clubs.reservations"]).trim();
      expect(n).toBeGreaterThan(0);
    });
  });

  // Mise à jour · Système : copie du frontend avec dépendances mises à jour (npm update), servie sur le port 5174
  test("TM-02 : Mise à jour des dépendances du frontend", { tag: ["@TM", "@système", "@maintenance"], ...R("ENF-07") }, async ({}, ti) => {
    const copie = process.env.TM02_DIR || "C:/Users/HP/atelier-test/frontend-maj";
    const versions = (dir) => { const l = JSON.parse(readFileSync(`${dir}/package-lock.json`, "utf8")).packages; return Object.fromEntries(["react", "react-dom", "react-router-dom", "axios", "vite"].map((p) => [p, l[`node_modules/${p}`]?.version])); };
    const avant = versions("."), apres = versions(copie);
    await ti.attach("versions", { body: JSON.stringify({ avant, apres }, null, 2), contentType: "application/json" });
    expect(Object.keys(avant).some((p) => avant[p] !== apres[p]), "au moins une dépendance mise à jour").toBe(true);
    await regression(ti, "TM-02", ["--project=edge", "--grep", "@TF"], { BASE_URL: "http://localhost:5174" }, 5);
  });

  // Mise à jour · Intégration : même jar exécuté par Java 21 (conteneur tm03-jdk21, port 9092)
  test("TM-03 : Montée de version de Java (JDK 17 → 21)", { tag: ["@TM", "@intégration", "@maintenance"], ...R("ENF-10") }, async ({ request }, ti) => {
    const journal = sh("docker", ["logs", "tm03-jdk21"]);
    const java = journal.match(/using Java ([\d.]+)/)?.[1];
    await ti.attach("version-java", { body: `Java ${java}`, contentType: "text/plain" });
    expect(java, "version de Java du serveur").toMatch(/^21\./);
    expect((await request.get("http://localhost:9092/api/clubs")).status()).toBe(200);
    await regression(ti, "TM-03", ["--project=edge", "--grep", '"TST-0[1-4]|TNF-02"'], { API_URL: "http://localhost:9092/api" }, 5);
  });

  // Modification · Système : nouveau statut CANCELLED (annulation d'une réservation par l'administration)
  test("TM-04 : Ajout d'un statut CANCELLED aux réservations", { tag: ["@TM", "@système", "@maintenance"], ...R("EF-09") }, async ({ page, request }, ti) => {
    const admin = await jeton(request, ADMIN);
    const membre = await jeton(request, await nouveauMembre(request));
    const salle = await nouvelleSalle(request, 20);
    const date = DATE_FUTURE(7);
    const reserver = () => request.post(`${API}/reservations`, { headers: membre, data: { clubId: 1, resourceType: "ROOM", resourceId: salle.id, date } });
    await test.step("API : une réservation APPROVED peut être annulée", async () => {
      const r = await (await reserver()).json();
      await request.put(`${API}/reservations/${r.id}/status`, { headers: admin, data: { status: "APPROVED" } });
      const a = await request.put(`${API}/reservations/${r.id}/status`, { headers: admin, data: { status: "CANCELLED" } });
      expect(a.status()).toBe(200);
      expect((await a.json()).status).toBe("CANCELLED");
    });
    await test.step("API : une réservation annulée libère la salle", async () => {
      expect((await reserver()).status()).toBe(200);
    });
    await test.step("API : un statut inconnu reste refusé", async () => {
      const r = await (await request.post(`${API}/reservations`, { headers: membre, data: { clubId: 1, resourceType: "ROOM", resourceId: salle.id, date: DATE_FUTURE(8) } })).json();
      expect((await request.put(`${API}/reservations/${r.id}/status`, { headers: admin, data: { status: "ANNULEE" } })).status()).toBe(400);
    });
    await test.step("Interface : l'administration annule une réservation", async () => {
      await connexion(page, ADMIN);
      await menu(page, "Réservations");
      // la ligne est repérée par sa position (le texte « PENDING » disparaît après l'annulation)
      const lignes = page.locator("tr", { hasText: `ID: ${salle.id}` });
      const textes = await lignes.allInnerTexts();
      const ligne = lignes.nth(textes.findLastIndex((t) => t.includes("PENDING")));
      await ligne.getByRole("button", { name: "Annuler" }).click();
      await expect(ligne.getByText("CANCELLED")).toBeVisible();
      await capture(page, ti, "TM-04-reservation-annulee");
    });
    await test.step("Régression : TF-04 et TST-01", () => regression(ti, "TM-04", ["--project=edge", "--grep", '"TF-04|TST-01"'], {}, 2));
  });

  // Configuration · Système : backend sur le port 9093 (SERVER_PORT) avec CORS_ORIGINS=http://localhost:4000,
  // frontend servi sur le port 4000 avec VITE_API_URL=http://localhost:9093/api
  test("TM-05 : Changement de configuration (port, origine CORS, base) par variables d'environnement", { tag: ["@TM", "@système", "@maintenance"], ...R("ENF-09") }, async ({ page, request }, ti) => {
    const API5 = "http://localhost:9093/api";
    await test.step("Le backend répond sur le nouveau port", async () => {
      expect((await request.get(`${API5}/clubs`)).status()).toBe(200);
    });
    await test.step("CORS : l'origine configurée est acceptée, l'ancienne est refusée", async () => {
      const pre = (origin) => request.fetch(`${API5}/clubs`, { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "GET" } });
      const ok = await pre("http://localhost:4000");
      expect(ok.status()).toBe(200);
      expect(ok.headers()["access-control-allow-origin"]).toBe("http://localhost:4000");
      expect((await pre("http://localhost:5173")).status()).toBe(403);
    });
    await test.step("Le frontend (port 4000) utilise l'API configurée", async () => {
      const appels = [];
      page.on("request", (r) => { if (new URL(r.url()).pathname.startsWith("/api/")) appels.push(r.url()); }); // appels à l'API (pas les fichiers src/api/*.js)
      await page.goto("http://localhost:4000/login");
      await page.getByPlaceholder("ton@enicar.tn").fill(ADMIN.email);
      await page.getByPlaceholder("••••••").fill(ADMIN.password);
      await page.getByRole("button", { name: /se connecter/i }).click();
      await page.waitForTimeout(1500);
      await ti.attach("appels-api", { body: appels.join("\n"), contentType: "text/plain" });
      expect(appels.length).toBeGreaterThan(0);
      expect(appels.every((u) => u.startsWith("http://localhost:9093/")), "tous les appels vont vers le port 9093").toBe(true);
      await expect(page).toHaveURL(/\/dashboard/);
      await capture(page, ti, "TM-05-frontend-port-4000");
    });
  });
});
