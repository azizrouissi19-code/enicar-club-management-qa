// Tests structurels (boîte blanche) — Comment le système est-il construit ?
// Équipe boîte blanche (Mohamed Aziz Rouissi) : chaque cas est déduit d'une décision, d'une condition ou d'un chemin
// du code source (backend/src/main/java/com/example/backend). Les commentaires « Dn » renvoient au code.
import { test, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { API, ADMIN, PRESIDENT, DATE_FUTURE, uid, jeton, nouveauMembre, nouvelleSalle, nouveauClub, connexion, menu, deconnexion } from "../outils.js";

const R = (exigences) => ({ annotation: [{ type: "responsable", description: "Mohamed Aziz Rouissi" }, { type: "exigences", description: exigences }] });
const tableau = (lignes) => lignes.map((l) => `${l.cas.padEnd(62)} attendu ${l.attendu}  obtenu ${l.obtenu}`).join("\n");

/** Exécute une table de cas { cas, attendu, appel } et vérifie chaque code de réponse */
async function couvrir(ti, nom, cas) {
  const lignes = [];
  for (const c of cas) {
    const r = await c.appel();
    const corps = await r.text();
    const obtenu = r.status();
    lignes.push({ cas: c.cas, attendu: c.attendu, obtenu, ...(c.verif ? { detail: c.verif(corps) } : {}) });
    expect.soft(obtenu, `${c.cas} — ${corps.slice(0, 120)}`).toBe(c.attendu);
    if (c.verif && obtenu === 200) expect.soft(c.verif(corps), `${c.cas} — contenu`).toBe(true);
  }
  await ti.attach(`${nom}-cas`, { body: tableau(lignes), contentType: "text/plain" });
  return lignes;
}

test.describe("Tests structurels (boîte blanche)", () => {
  // ReservationController.createReservation : D1 switch(type) ROOM/EQUIPMENT/défaut · D2 id != null · D3 existsById
  // D4 date vide · D5 déjà réservée (statut ≠ REJECTED) · instruction finale : statut forcé à PENDING
  test("TST-01 : Décisions de ReservationController.createReservation", { tag: ["@TST", "@intégration", "@api"], ...R("EF-09, ENF-02") }, async ({ request }, ti) => {
    const membre = await jeton(request, await nouveauMembre(request));
    const admin = await jeton(request, ADMIN);
    const salle = await nouvelleSalle(request, 20);
    const equipement = await (await request.post(`${API}/equipment`, { headers: admin, data: { name: `Projecteur ${uid()}`, type: "Vidéo", status: "AVAILABLE" } })).json();
    const d1 = DATE_FUTURE(1), d2 = DATE_FUTURE(2), d3 = DATE_FUTURE(3);
    const res = (data) => () => request.post(`${API}/reservations`, { headers: membre, data: { clubId: 1, ...data } });
    let refusee;
    await couvrir(ti, "TST-01", [
      { cas: "D1=ROOM, D3 vrai, D4 faux, D5 faux → enregistrée PENDING", attendu: 200, appel: res({ resourceType: "ROOM", resourceId: salle.id, date: d1, status: "APPROVED" }), verif: (c) => JSON.parse(c).status === "PENDING" },
      { cas: "D1=ROOM, D5 vrai (même salle, même date) → conflit", attendu: 409, appel: res({ resourceType: "ROOM", resourceId: salle.id, date: d1 }) },
      { cas: "D1=ROOM, D3 faux (salle inexistante)", attendu: 400, appel: res({ resourceType: "ROOM", resourceId: 99999999, date: d1 }) },
      { cas: "D1=ROOM, D2 faux (identifiant absent)", attendu: 400, appel: res({ resourceType: "ROOM", date: d1 }) },
      { cas: "D1=EQUIPMENT, D3 vrai → enregistrée", attendu: 200, appel: res({ resourceType: "EQUIPMENT", resourceId: equipement.id, date: d1 }) },
      { cas: "D1=EQUIPMENT, D3 faux (équipement inexistant)", attendu: 400, appel: res({ resourceType: "EQUIPMENT", resourceId: 99999999, date: d1 }) },
      { cas: "D1=défaut (type inconnu « BUS »)", attendu: 400, appel: res({ resourceType: "BUS", resourceId: salle.id, date: d1 }) },
      { cas: "D1=défaut (type absent)", attendu: 400, appel: res({ resourceId: salle.id, date: d1 }) },
      { cas: "D4 vrai (date vide)", attendu: 400, appel: res({ resourceType: "ROOM", resourceId: salle.id, date: " " }) },
      { cas: "D5 : réservation existante REJECTED → nouvelle réservation acceptée", attendu: 200, appel: async () => {
        refusee = await (await res({ resourceType: "ROOM", resourceId: salle.id, date: d2 })()).json();
        await request.put(`${API}/reservations/${refusee.id}/status`, { headers: admin, data: { status: "REJECTED" } });
        return res({ resourceType: "ROOM", resourceId: salle.id, date: d2 })();
      } },
      { cas: "D5 : réservation existante APPROVED → conflit", attendu: 409, appel: async () => {
        const r = await (await res({ resourceType: "ROOM", resourceId: salle.id, date: d3 })()).json();
        await request.put(`${API}/reservations/${r.id}/status`, { headers: admin, data: { status: "APPROVED" } });
        return res({ resourceType: "ROOM", resourceId: salle.id, date: d3 })();
      } },
    ]);
  });

  // EventController.createEvent : C1 titre vide · C2 clubId null ou club inexistant · C3 salle inexistante
  // C4 participants null → 0 · C5 participants < 0 ou > capacité · C6 date absente / invalide / passée
  // Règle EF-06 « le président crée un événement POUR SON CLUB » : aucune condition ne la vérifie dans le code (condition oubliée ?)
  test("TST-02 : Conditions de EventController.createEvent", { tag: ["@TST", "@intégration", "@api"], ...R("EF-06") }, async ({ request }, ti) => {
    const president = await jeton(request, PRESIDENT);              // président du club n° 1
    const autre = await nouveauClub(request);                       // club présidé par quelqu'un d'autre
    const salle = await nouvelleSalle(request, 40);
    const ev = (data) => () => request.post(`${API}/events`, { headers: president, data: { title: `Événement ${uid()}`, clubId: 1, room: salle.name, date: DATE_FUTURE(), attendees: 10, ...data } });
    const hier = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    await couvrir(ti, "TST-02", [
      { cas: "Chemin nominal → enregistré, statut forcé à PENDING", attendu: 200, appel: ev({ status: "APPROVED" }), verif: (c) => JSON.parse(c).status === "PENDING" },
      { cas: "C1 vrai : titre vide", attendu: 400, appel: ev({ title: "  " }) },
      { cas: "C2 vrai : clubId absent", attendu: 400, appel: ev({ clubId: null }) },
      { cas: "C2 vrai : club inexistant", attendu: 400, appel: ev({ clubId: 99999999 }) },
      { cas: "C3 vrai : salle inexistante", attendu: 400, appel: ev({ room: `Salle fantôme ${uid()}` }) },
      { cas: "C4 : participants absents → 0, accepté", attendu: 200, appel: ev({ attendees: null }), verif: (c) => JSON.parse(c).attendees === 0 },
      { cas: "C5 vrai : participants = -1", attendu: 400, appel: ev({ attendees: -1 }) },
      { cas: "C5 faux (limite) : participants = 0", attendu: 200, appel: ev({ attendees: 0 }) },
      { cas: "C5 faux (limite) : participants = capacité (40)", attendu: 200, appel: ev({ attendees: 40 }) },
      { cas: "C5 vrai : participants = capacité + 1 (41)", attendu: 400, appel: ev({ attendees: 41 }) },
      { cas: "C6 vrai : date absente", attendu: 400, appel: ev({ date: null }) },
      { cas: "C6 vrai : date invalide « 15/03/2031 »", attendu: 400, appel: ev({ date: "15/03/2031" }) },
      { cas: "C6 vrai : date passée (hier)", attendu: 400, appel: ev({ date: hier }) },
      { cas: "EF-06 : président du club 1 → événement du club d'un autre président", attendu: 403, appel: ev({ clubId: autre.club.id }) },
    ]);
  });

  // AuthController.register : B1 nom vide · B2 e-mail absent ou non institutionnel · B3 mot de passe < 6
  // B4 e-mail déjà utilisé · chemin nominal : e-mail mis en minuscules, rôle forcé à CLUB_MEMBER
  test("TST-03 : Branches de AuthController.register", { tag: ["@TST", "@intégration", "@api"], ...R("EF-02") }, async ({ request }, ti) => {
    const reg = (data) => () => request.post(`${API}/auth/register`, { data: { fullName: "Salma Gharbi", email: `salma${uid()}@enicar.tn`, password: "secret1", ...data } });
    const email = `Majuscules${uid()}@ENICAR.tn`;
    await couvrir(ti, "TST-03", [
      { cas: "B1 vrai : nom vide", attendu: 400, appel: reg({ fullName: " " }) },
      { cas: "B2 vrai : e-mail absent", attendu: 400, appel: reg({ email: null }) },
      { cas: "B2 vrai : e-mail @gmail.com", attendu: 400, appel: reg({ email: `salma${uid()}@gmail.com` }) },
      { cas: "B2 vrai : e-mail « x@enicar.tn.fr »", attendu: 400, appel: reg({ email: `salma${uid()}@enicar.tn.fr` }) },
      { cas: "B3 vrai : mot de passe de 5 caractères", attendu: 400, appel: reg({ password: "abcde" }) },
      { cas: "B3 faux (limite) : 6 caractères, rôle ADMINISTRATOR envoyé → CLUB_MEMBER", attendu: 200, appel: reg({ password: "abcdef", role: "ADMINISTRATOR" }), verif: (c) => JSON.parse(c).user.role === "CLUB_MEMBER" },
      { cas: "Chemin nominal : e-mail en majuscules → enregistré en minuscules", attendu: 200, appel: reg({ email }), verif: (c) => JSON.parse(c).user.email === email.toLowerCase() },
      { cas: "B4 vrai : même e-mail (casse différente) déjà utilisé", attendu: 400, appel: reg({ email: email.toLowerCase() }) },
    ]);
  });

  // TokenAuthenticationFilter.doFilterInternal : P1 sans en-tête · P2 en-tête sans « Bearer » · P3 jeton inconnu
  // P4 jeton valide → authentifié avec le rôle ROLE_<role> (contrôlé ensuite par SecurityConfig)
  test("TST-04 : Chemins du filtre TokenAuthenticationFilter", { tag: ["@TST", "@intégration", "@api"], ...R("EF-03, ENF-02") }, async ({ request }, ti) => {
    const membre = await jeton(request, await nouveauMembre(request));
    const admin = await jeton(request, ADMIN);
    const lire = (h) => () => request.get(`${API}/reservations`, { headers: h });
    const salle = (h) => () => request.post(`${API}/rooms`, { headers: h, data: { name: `Salle ${uid()}`, capacity: 10, type: "SALLE" } });
    await couvrir(ti, "TST-04", [
      { cas: "P1 : sans en-tête Authorization", attendu: 401, appel: lire({}) },
      { cas: "P2 : en-tête « Basic … » (pas Bearer)", attendu: 401, appel: lire({ Authorization: "Basic YWRtaW46YWRtaW4xMjM=" }) },
      { cas: "P2 : en-tête « bearer » en minuscules", attendu: 401, appel: lire({ Authorization: membre.Authorization.replace("Bearer", "bearer") }) },
      { cas: "P3 : jeton inconnu", attendu: 401, appel: lire({ Authorization: "Bearer jeton-inconnu" }) },
      { cas: "P3 : « Bearer » sans jeton", attendu: 401, appel: lire({ Authorization: "Bearer " }) },
      { cas: "P4 : jeton valide (membre) → ressource authentifiée", attendu: 200, appel: lire(membre) },
      { cas: "P4 : jeton valide (membre) → action d'administration", attendu: 403, appel: salle(membre) },
      { cas: "P4 : jeton valide (administration) → action d'administration", attendu: 200, appel: salle(admin) },
    ]);
  });

  // Couverture des instructions du code React servi par Vite, mesurée par le moteur V8 d'Edge (page.coverage)
  test("TST-05 : Couverture des instructions du frontend pendant les scénarios", { tag: ["@TST", "@système", "@chromium"], ...R("ENF-06") }, async ({ page, request }, ti) => {
    test.setTimeout(180_000);
    await page.coverage.startJSCoverage({ resetOnNavigation: false });
    // Scénarios : les trois profils parcourent toutes les rubriques et utilisent les formulaires
    await page.goto("/register");
    await page.getByPlaceholder("Prénom Nom").fill("Couverture Test");
    await page.getByPlaceholder("prenom@enicar.tn").fill(`cov${uid()}@enicar.tn`);
    await page.getByPlaceholder("min. 6 caractères").fill("abc");
    await page.getByRole("button", { name: /s'inscrire/i }).click();
    await page.getByPlaceholder("min. 6 caractères").fill("secret1");
    await page.getByRole("button", { name: /s'inscrire/i }).click();
    await expect(page).toHaveURL(/dashboard/);
    const salle = await nouvelleSalle(request, 30);
    for (const rub of ["Clubs", "Événements", "Salles", "Équipements", "Réservations"]) await menu(page, rub);
    await page.getByRole("button", { name: /nouvelle réservation/i }).click();
    await page.getByPlaceholder("Ex: 1").fill(String(salle.id));
    await page.locator(".fixed input[type=date]").fill(DATE_FUTURE(5));
    await page.getByRole("button", { name: "Réserver" }).click();
    for (const href of ["/profile", "/settings", "/notifications"]) { await page.goto(href); await page.waitForTimeout(400); }
    await page.goto("/dashboard");
    await deconnexion(page);
    await page.goto("/login");
    await page.getByPlaceholder("ton@enicar.tn").fill("admin@enicar.tn");
    await page.getByPlaceholder("••••••").fill("faux");
    await page.getByRole("button", { name: /se connecter/i }).click();
    await page.waitForTimeout(800);
    await connexion(page, PRESIDENT);
    await menu(page, "Événements");
    await page.getByRole("button", { name: /nouvel événement/i }).click();
    const champs = page.locator(".fixed input");
    await champs.nth(0).fill(`Couverture ${uid()}`); await champs.nth(1).fill(salle.name); await champs.nth(2).fill(DATE_FUTURE()); await champs.nth(3).fill("10");
    await page.getByRole("button", { name: "Créer" }).click();
    await page.waitForTimeout(600);
    await deconnexion(page);
    await connexion(page, ADMIN);
    for (const rub of ["Clubs", "Salles", "Équipements"]) {
      await menu(page, rub);
      await page.getByRole("button", { name: /^\+ Nouve/ }).first().click();
      await page.getByRole("button", { name: "Annuler" }).click();
    }
    await menu(page, "Réservations");
    const ligne = page.locator("tr", { hasText: `ID: ${salle.id}` }).last();
    await ligne.getByRole("button", { name: "Approuver" }).click();
    await page.waitForTimeout(600);
    const entrees = await page.coverage.stopJSCoverage();

    // Calcul de la couverture par fichier source (octets exécutés / octets du fichier transformé)
    const fichiers = {};
    for (const e of entrees) {
      const m = e.url.match(/\/src\/(.+?\.jsx?)(\?|$)/);
      if (!m || !e.source) continue;
      const couvert = new Uint8Array(e.source.length);
      for (const f of e.functions) for (const r of f.ranges) couvert.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset);
      const total = e.source.length, ok = couvert.reduce((a, b) => a + b, 0);
      const prec = fichiers[m[1]];
      if (!prec || prec.total < total || ok > prec.ok) fichiers[m[1]] = { total, ok };
    }
    const lignes = Object.entries(fichiers).map(([f, v]) => ({ fichier: f, couverture: +(100 * v.ok / v.total).toFixed(1) })).sort((a, b) => a.couverture - b.couverture);
    const T = Object.values(fichiers).reduce((a, v) => ({ total: a.total + v.total, ok: a.ok + v.ok }), { total: 0, ok: 0 });
    const global = +(100 * T.ok / T.total).toFixed(1);
    const bilan = { global, fichiers: lignes, non_couverts: lignes.filter((l) => l.couverture < 70).map((l) => l.fichier) };
    writeFileSync("../qa/results/plan/TST-05-couverture.json", JSON.stringify(bilan, null, 2));
    await ti.attach("couverture", { body: JSON.stringify(bilan, null, 2), contentType: "application/json" });
    expect(global, "couverture globale des instructions (%)").toBeGreaterThanOrEqual(70);
  });
});
