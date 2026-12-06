/* global process */
// Outils communs aux tests du plan (comptes de test, préparation des données, captures, relance de tests).
import { expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, existsSync } from "node:fs";

export const API = process.env.API_URL || "http://localhost:9090/api";
export const ADMIN = { email: "admin@enicar.tn", password: "admin123" };
export const PRESIDENT = { email: "ahmed@enicar.tn", password: "123456" };    // président du club n° 1
export const uid = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
export const DATE_FUTURE = (j = 0) => new Date(Date.now() + (400 + j) * 86400000).toISOString().slice(0, 10);

const CAPTURES = "../qa/results/plan/captures";
mkdirSync(CAPTURES, { recursive: true });

/** Capture d'écran nommée, jointe au rapport Playwright et enregistrée comme preuve d'exécution */
export async function capture(page, testInfo, nom) {
  const path = `${CAPTURES}/${nom}-${testInfo.project.name}.png`;
  await page.screenshot({ path });
  await testInfo.attach(nom, { path, contentType: "image/png" });
}

/** Jeton d'un compte, pour les appels directs à l'API */
export async function jeton(request, compte, api = API) {
  const r = await request.post(`${api}/auth/login`, { data: compte });
  expect(r.status(), `connexion ${compte.email}`).toBe(200);
  return { Authorization: `Bearer ${(await r.json()).token}` };
}

/** Nouveau compte membre (inscription par l'API) */
export async function nouveauMembre(request, api = API) {
  const compte = { email: `membre${uid()}@enicar.tn`, password: "secret1" };
  const r = await request.post(`${api}/auth/register`, { data: { fullName: "Youssef Trabelsi", ...compte } });
  expect(r.status()).toBe(200);
  return { ...compte, id: (await r.json()).user.id };
}

/** Nouvelle salle (par l'administration) */
export async function nouvelleSalle(request, capacite = 40, api = API) {
  const r = await request.post(`${api}/rooms`, { headers: await jeton(request, ADMIN, api), data: { name: `Salle ${capacite} places ${uid()}`, capacity: capacite, type: "SALLE" } });
  expect(r.status()).toBe(200);
  return r.json();
}

/** Nouveau club avec son président (par l'administration) */
export async function nouveauClub(request, api = API) {
  const president = { email: `president${uid()}@enicar.tn`, password: "secret1" };
  const r = await request.post(`${api}/clubs`, { headers: await jeton(request, ADMIN, api),
    data: { name: `Club Test ${uid()}`, description: "Club créé pour les tests", presidentName: "Sami Ben Ali", presidentEmail: president.email, presidentPassword: president.password } });
  expect(r.status(), await r.text()).toBe(200);
  return { club: await r.json(), president };
}

export async function connexion(page, { email, password }) {
  await page.goto("/login");
  await page.getByPlaceholder("ton@enicar.tn").fill(email);
  await page.getByPlaceholder("••••••").fill(password);
  await page.getByRole("button", { name: /se connecter/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

export const deconnexion = (page) => page.locator("aside").getByRole("button", { name: "✕" }).click();

export async function menu(page, nom) {
  await page.locator("aside").getByRole("link", { name: new RegExp(nom) }).click();
  await expect(page.getByRole("heading", { level: 1, name: new RegExp(nom) })).toBeVisible();
}

/**
 * Relance d'autres tests du plan (tests liés aux changements et de maintenance).
 * Renvoie la liste { titre, projet, statut } des tests relancés.
 */
export function relancer(args, env = {}) {
  const sortie = `../qa/results/plan-relances/${uid()}`;
  let json;
  try {
    json = execFileSync("npx", ["playwright", "test", "-c", "playwright.plan.config.js", ...args], {
      encoding: "utf8", shell: true, maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, PW_NESTED: "1", PW_OUTPUT: sortie, ...env },
    });
  } catch (e) {
    json = e.stdout; // des tests en échec donnent un code de sortie non nul
  }
  const r = JSON.parse(json.slice(json.indexOf("{")));
  const tests = [];
  const parcourir = (s) => { for (const spec of s.specs || []) for (const t of spec.tests) tests.push({ titre: spec.title, projet: t.projectName, statut: t.results.at(-1)?.status || "skipped" }); (s.suites || []).forEach(parcourir); };
  r.suites.forEach(parcourir);
  return tests;
}

/** Tests en échec lors de la première exécution de la campagne (pour les tests de confirmation) */
export function echecsInitiaux() {
  const f = "../qa/results/plan/echecs-initiaux.json";
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
}
