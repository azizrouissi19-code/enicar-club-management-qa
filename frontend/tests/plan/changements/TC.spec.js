/* eslint-disable no-empty-pattern -- Playwright exige la déstructuration du 1er argument, même vide */
// Tests liés aux changements — La correction fonctionne-t-elle sans rien casser ?
// Équipe boîte noire (Mohamed Hosni Missaoui). Confirmation : rejouer, sans les modifier, les tests qui avaient échoué.
// Régression : rejouer les tests existants après une correction. Les tests sont relancés par Playwright lui-même.
import { test, expect } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import { relancer, echecsInitiaux } from "../outils.js";

const R = (exigences) => ({ annotation: [{ type: "responsable", description: "Mohamed Hosni Missaoui" }, { type: "exigences", description: exigences }] });
const echappe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
mkdirSync("../qa/results/plan/relances", { recursive: true });

async function verifier(ti, nom, tests, minimum = 1) {
  writeFileSync(`../qa/results/plan/relances/${nom}.json`, JSON.stringify(tests, null, 2));
  await ti.attach(`${nom}-tests-relances`, { body: tests.map((t) => `${t.statut.padEnd(8)} [${t.projet}] ${t.titre}`).join("\n"), contentType: "text/plain" });
  expect(tests.length, "nombre de tests relancés").toBeGreaterThanOrEqual(minimum);
  for (const t of tests) expect.soft(t.statut, `[${t.projet}] ${t.titre}`).toBe("passed");
}

test.describe("Tests liés aux changements", () => {
  test.describe.configure({ timeout: 20 * 60_000 });

  // Confirmation · Système : tests fonctionnels (TF) en échec lors de la première exécution
  test("TC-01 : Confirmation d'une anomalie fonctionnelle corrigée", { tag: ["@TC", "@système", "@regression"], ...R("EF-01, EF-02, EF-03, EF-06, EF-09") }, async ({}, ti) => {
    const aConfirmer = echecsInitiaux().filter((t) => /^TF-/.test(t.titre));
    test.skip(aConfirmer.length === 0, "Aucun test fonctionnel en échec lors de la première exécution : pas d'anomalie fonctionnelle à confirmer");
    await verifier(ti, "TC-01", relancer(["--grep", `"${aConfirmer.map((t) => echappe(t.titre.split(" :")[0])).join("|")}"`]));
  });

  // Confirmation · Intégration : tests de l'API (TNF, TST) en échec lors de la première exécution
  test("TC-02 : Confirmation d'une anomalie de l'API corrigée", { tag: ["@TC", "@intégration", "@regression"], ...R("ENF-02") }, async ({}, ti) => {
    const aConfirmer = echecsInitiaux().filter((t) => /^(TNF|TST)-/.test(t.titre));
    test.skip(aConfirmer.length === 0, "Aucun test de l'API en échec lors de la première exécution");
    await verifier(ti, "TC-02", relancer(["--project=edge", "--grep", `"${aConfirmer.map((t) => echappe(t.titre.split(" :")[0])).join("|")}"`]));
  });

  // Régression · Système : TF-01 à TF-05 après chaque correctif
  test("TC-03 : Régression fonctionnelle après chaque correctif", { tag: ["@TC", "@système", "@regression"], ...R("EF-01, EF-02, EF-03, EF-06, EF-09") }, async ({}, ti) => {
    await verifier(ti, "TC-03", relancer(["--project=edge", "--grep", "@TF"]), 5);
  });

  // Régression · Intégration : TST-01 à TST-04 et TNF-02 après une modification du backend
  test("TC-04 : Régression de l'API après une modification du backend", { tag: ["@TC", "@intégration", "@regression"], ...R("EF-03, EF-06, EF-09, ENF-01, ENF-02") }, async ({}, ti) => {
    await verifier(ti, "TC-04", relancer(["--project=edge", "--grep", '"TST-0[1-4]|TNF-02"']), 5);
  });

  // Régression complète · Système : toute la suite, Edge et Firefox (sans les tests manuels, de maintenance et de régression)
  test("TC-05 : Régression complète sur deux navigateurs avant une version", { tag: ["@TC", "@système", "@regression"], ...R("ENF-05") }, async ({}, ti) => {
    await verifier(ti, "TC-05", relancer(["--grep-invert", '"@regression|@manuel|@maintenance"']), 15);
  });
});
