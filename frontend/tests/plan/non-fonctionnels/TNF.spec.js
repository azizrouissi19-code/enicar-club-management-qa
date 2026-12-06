// Tests non fonctionnels — Comment le système fonctionne-t-il ?
// Équipe boîte noire (Mohamed Bouchahda) : une caractéristique de qualité par test, sans lire le code.
import { test, expect, chromium, firefox } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { API, ADMIN, PRESIDENT, DATE_FUTURE, uid, capture, jeton, connexion, menu, nouveauMembre, nouvelleSalle } from "../outils.js";

const R = (exigences) => ({ annotation: [{ type: "responsable", description: "Mohamed Bouchahda" }, { type: "exigences", description: exigences }] });

test.describe("Tests non fonctionnels", () => {
  // Performance · Système · Mesure sous charge
  test("TNF-01 : Temps de réponse sous 50 requêtes simultanées", { tag: ["@TNF", "@système", "@api"], ...R("ENF-03") }, async ({ request }, ti) => {
    const mesures = await Promise.all(Array.from({ length: 50 }, async (_, i) => {
      const debut = performance.now();
      const r = await request.get(`${API}/${["clubs", "events", "rooms"][i % 3]}`);
      return { statut: r.status(), ms: performance.now() - debut };
    }));
    const temps = mesures.map((m) => m.ms).sort((a, b) => a - b);
    const p95 = temps[Math.ceil(0.95 * temps.length) - 1];
    const bilan = { requetes: 50, erreurs: mesures.filter((m) => m.statut !== 200).length, min: +temps[0].toFixed(1), moyenne: +(temps.reduce((a, b) => a + b) / 50).toFixed(1), p95: +p95.toFixed(1), max: +temps.at(-1).toFixed(1) };
    await ti.attach("mesures", { body: JSON.stringify(bilan, null, 2), contentType: "application/json" });
    writeFileSync("../qa/results/plan/TNF-01-mesures.json", JSON.stringify(bilan, null, 2));
    expect(bilan.erreurs, "requêtes en erreur").toBe(0);
    expect(p95, "95e centile du temps de réponse (ms)").toBeLessThan(500);
  });

  // Sécurité · Intégration · Inspection des réponses
  test("TNF-02 : Mot de passe haché et jamais renvoyé par l'API", { tag: ["@TNF", "@intégration", "@api"], ...R("ENF-01") }, async ({ request }) => {
    const reponses = {};
    const email = `secu${uid()}@enicar.tn`;
    reponses.inscription = await (await request.post(`${API}/auth/register`, { data: { fullName: "Test Sécurité", email, password: "secret1" } })).text();
    reponses.connexion = await (await request.post(`${API}/auth/login`, { data: { email, password: "secret1" } })).text();
    reponses.clubs = await (await request.get(`${API}/clubs`)).text();
    reponses.reservations = await (await request.get(`${API}/reservations`, { headers: await jeton(request, ADMIN) })).text();
    for (const [nom, texte] of Object.entries(reponses)) {
      expect.soft(texte, `${nom} : champ password`).not.toMatch(/"password"/i);
      expect.soft(texte, `${nom} : hash BCrypt`).not.toMatch(/\$2[aby]\$\d\d\$/);
      expect.soft(texte, `${nom} : mot de passe en clair`).not.toContain("secret1");
    }
  });

  // Utilisabilité · Système · Émulation d'écran (smartphone 360 × 800)
  test.describe(() => {
    test.use({ viewport: { width: 360, height: 800 }, isMobile: false, hasTouch: true });
    test("TNF-03 : Affichage sur smartphone (360 × 800)", { tag: ["@TNF", "@système"], ...R("ENF-04") }, async ({ page }, ti) => {
      await page.goto("/login");
      const pages = [["Connexion", "/login", "form"]];
      for (const [nom, url, zone] of pages) await verifier(nom, url, zone);
      await connexion(page, ADMIN);
      for (const [nom, url] of [["Tableau de bord", "/dashboard"], ["Clubs", "/clubs"], ["Événements", "/events"], ["Réservations", "/reservations"]]) await verifier(nom, url, "main");

      async function verifier(nom, url, zone) {
        await test.step(`${nom} (${url})`, async () => {
          await page.goto(url);
          await page.waitForTimeout(600);
          const debordement = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect.soft(debordement, `${nom} : défilement horizontal (px)`).toBeLessThanOrEqual(0);
          const boite = await page.locator(zone).first().boundingBox();
          expect.soft(boite.width, `${nom} : largeur du contenu (px)`).toBeGreaterThanOrEqual(360 * 0.8 - 32);
          await capture(page, ti, `TNF-03-${url.slice(1)}`);
        });
      }
    });
  });

  // Compatibilité · Système · Mêmes scénarios dans Microsoft Edge et Firefox, résultats comparés
  test("TNF-04 : Mêmes parcours sous Microsoft Edge et Firefox", { tag: ["@TNF", "@système", "@api"], ...R("ENF-05") }, async ({ request, baseURL }, ti) => {
    const salle = await nouvelleSalle(request, 40);
    const membre = await nouveauMembre(request);
    const parcours = async (type, nom) => {
      const navigateur = await type.launch({ channel: nom === "edge" ? "msedge" : undefined });
      const page = await navigateur.newPage({ baseURL, viewport: { width: 1440, height: 900 } });
      const r = {};
      // Scénario de TF-03 : 41 participants refusés, 40 acceptés
      await connexion(page, PRESIDENT);
      await menu(page, "Événements");
      for (const n of [41, 40]) {
        await page.getByRole("button", { name: /nouvel événement/i }).click();
        const champs = page.locator(".fixed input");
        const titre = `Compatibilité ${nom} ${n} ${uid()}`;
        await champs.nth(0).fill(titre);
        await champs.nth(1).fill(salle.name);
        await champs.nth(2).fill(DATE_FUTURE());
        await champs.nth(3).fill(String(n));
        await page.getByRole("button", { name: "Créer" }).click();
        r[`${n} participants`] = n === 41 ? (await page.getByRole("alert").textContent()).trim() : await page.getByRole("heading", { name: titre, exact: true }).isVisible();
      }
      await page.screenshot({ path: `../qa/results/plan/captures/TNF-04-${nom}.png` });
      await ti.attach(`TNF-04-${nom}`, { path: `../qa/results/plan/captures/TNF-04-${nom}.png`, contentType: "image/png" });
      // Scénario de TF-05 : boutons visibles pour un membre
      await page.evaluate(() => localStorage.clear());
      await connexion(page, membre);
      for (const [rubrique, bouton] of [["Clubs", /nouveau club/i], ["Événements", /nouvel événement/i], ["Réservations", /nouvelle réservation/i]]) {
        await menu(page, rubrique);
        await page.waitForTimeout(300);
        r[`membre — ${rubrique}`] = await page.getByRole("button", { name: bouton }).isVisible();
      }
      await navigateur.close();
      return r;
    };
    const edge = await parcours(chromium, "edge");
    const ff = await parcours(firefox, "firefox");
    await ti.attach("comparaison", { body: JSON.stringify({ edge, firefox: ff }, null, 2), contentType: "application/json" });
    expect(edge["41 participants"]).toContain("entre 0 et 40");
    expect(ff, "résultats Firefox identiques à ceux d'Edge").toEqual(edge);
  });

  // Fiabilité · Système · Comparaison avant / après redémarrage — le redémarrage du serveur est fait À LA MAIN par le testeur
  test("TNF-05 : Données conservées après un redémarrage du serveur", { tag: ["@TNF", "@système", "@manuel"], ...R("ENF-08") }, async ({ request }, ti) => {
    test.setTimeout(6 * 60_000);
    const etat = async () => {
      const h = await jeton(request, ADMIN);
      const lire = async (r) => (await (await request.get(`${API}/${r}`, { headers: h })).json()).map((x) => JSON.stringify(x)).sort();
      return { clubs: await lire("clubs"), evenements: await lire("events"), salles: await lire("rooms"), reservations: await lire("reservations") };
    };
    const avant = await etat();
    await ti.attach("avant", { body: JSON.stringify(Object.fromEntries(Object.entries(avant).map(([k, v]) => [k, v.length]))), contentType: "application/json" });
    await test.step("Étape manuelle : le testeur arrête le serveur…", async () => {
      console.log("\n>>> TNF-05 : ARRÊTEZ maintenant le backend (port 9090), puis redémarrez-le.\n");
      await expect.poll(async () => (await request.get(`${API}/clubs`).catch(() => null))?.status() ?? 0, { timeout: 180_000, intervals: [1000] }).toBe(0);
    });
    await test.step("… puis le redémarre", async () => {
      await expect.poll(async () => (await request.get(`${API}/clubs`).catch(() => null))?.status() ?? 0, { timeout: 180_000, intervals: [2000] }).toBe(200);
    });
    const apres = await etat();
    await ti.attach("apres", { body: JSON.stringify(Object.fromEntries(Object.entries(apres).map(([k, v]) => [k, v.length]))), contentType: "application/json" });
    expect(apres).toEqual(avant);
  });
});
