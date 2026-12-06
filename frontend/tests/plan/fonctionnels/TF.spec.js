// Tests fonctionnels — Que fait le système ?
// Équipe boîte noire (Mohamed Hosni Missaoui) : tests conçus à partir des exigences EF, sans lire le code.
// Exécutés dans Microsoft Edge et dans Firefox.
import { test, expect } from "@playwright/test";
import { ADMIN, PRESIDENT, DATE_FUTURE, uid, capture, connexion, deconnexion, menu, nouveauMembre, nouvelleSalle } from "../outils.js";

const R = (exigences) => ({ annotation: [{ type: "responsable", description: "Mohamed Hosni Missaoui" }, { type: "exigences", description: exigences }] });

test.describe("Tests fonctionnels", () => {
  // Système · Partitions d'équivalence : identifiants valides / mot de passe erroné / e-mail inconnu
  test("TF-01 : Connexion avec des identifiants valides et invalides", { tag: ["@TF", "@système"], ...R("EF-01") }, async ({ page }, ti) => {
    await test.step("Classe valide : admin@enicar.tn / admin123", async () => {
      await connexion(page, ADMIN);
      await expect(page.getByText("Bienvenue, Admin ENICarthage")).toBeVisible();
      await capture(page, ti, "TF-01-1-connexion-valide");
      await deconnexion(page);
    });
    for (const [classe, email, mdp] of [["mot de passe erroné", ADMIN.email, "mauvais1"], ["e-mail inconnu", `inconnu${uid()}@enicar.tn`, "secret1"]]) {
      await test.step(`Classe invalide : ${classe}`, async () => {
        await page.goto("/login");
        await page.getByPlaceholder("ton@enicar.tn").fill(email);
        await page.getByPlaceholder("••••••").fill(mdp);
        await page.getByRole("button", { name: /se connecter/i }).click();
        await expect(page.getByText("Email ou mot de passe incorrect")).toBeVisible();
        await expect(page).toHaveURL(/\/login/);
      });
    }
    await capture(page, ti, "TF-01-2-connexion-refusee");
  });

  // Système · Valeurs limites (mot de passe de 5 / 6 caractères), partitions (@enicar.tn / @gmail.com)
  test("TF-02 : Inscription : adresse institutionnelle et longueur du mot de passe", { tag: ["@TF", "@système"], ...R("EF-02") }, async ({ page }, ti) => {
    const remplir = async (email, mdp) => {
      await page.goto("/register");
      await page.getByPlaceholder("Prénom Nom").fill("Amira Ben Salah");
      await page.getByPlaceholder("prenom@enicar.tn").fill(email);
      await page.getByPlaceholder("min. 6 caractères").fill(mdp);
      await page.getByRole("button", { name: /s'inscrire/i }).click();
    };
    await test.step("Valeur limite invalide : mot de passe de 5 caractères", async () => {
      await remplir(`amira${uid()}@enicar.tn`, "abcde");
      await expect(page.getByText("Mot de passe trop court (min. 6 caractères)")).toBeVisible();
      await capture(page, ti, "TF-02-1-mot-de-passe-5");
    });
    await test.step("Partition invalide : adresse @gmail.com", async () => {
      await remplir(`amira${uid()}@gmail.com`, "secret1");
      await expect(page.getByText(/@enicar\.tn/).last()).toBeVisible();
      await expect(page).toHaveURL(/\/register/);
      await capture(page, ti, "TF-02-2-adresse-gmail");
    });
    await test.step("Valeur limite valide : 6 caractères et adresse @enicar.tn", async () => {
      await remplir(`amira${uid()}@enicar.tn`, "abcdef");
      await expect(page.getByText("Bienvenue, Amira Ben Salah")).toBeVisible();
      await expect(page.locator("aside").getByText("CLUB_MEMBER")).toBeVisible();
      await capture(page, ti, "TF-02-3-inscription-valide");
    });
  });

  // Système · Valeurs limites (40 / 41 participants pour 40 places)
  test("TF-03 : Création d'un événement dans la limite de capacité de la salle", { tag: ["@TF", "@système"], ...R("EF-06") }, async ({ page, request }, ti) => {
    const salle = await nouvelleSalle(request, 40);
    await connexion(page, PRESIDENT);
    await menu(page, "Événements");
    const creer = async (titre, participants) => {
      await page.getByRole("button", { name: /nouvel événement/i }).click();
      const champs = page.locator(".fixed input");
      await champs.nth(0).fill(titre);
      await champs.nth(1).fill(salle.name);
      await champs.nth(2).fill(DATE_FUTURE());
      await champs.nth(3).fill(String(participants));
      await page.getByRole("button", { name: "Créer" }).click();
    };
    await test.step("Valeur limite invalide : 41 participants", async () => {
      await creer(`Hackathon ${uid()}`, 41);
      await expect(page.getByRole("alert")).toContainText("entre 0 et 40");
      await capture(page, ti, "TF-03-1-41-participants");
    });
    await test.step("Valeur limite valide : 40 participants", async () => {
      const titre = `Atelier Arduino ${uid()}`;
      await creer(titre, 40);
      const carte = page.locator("div", { has: page.getByRole("heading", { name: titre }) }).last();
      await expect(carte).toBeVisible();
      await expect(carte.getByText("PENDING")).toBeVisible();
      await capture(page, ti, "TF-03-2-40-participants");
    });
  });

  // Acceptation · Transitions d'états (PENDING → APPROVED), scénario à deux profils
  test("TF-04 : Réservation d'une salle puis approbation par l'administration", { tag: ["@TF", "@acceptation"], ...R("EF-09") }, async ({ page, request }, ti) => {
    const salle = await nouvelleSalle(request, 30);
    const date = DATE_FUTURE(Math.floor(Math.random() * 300));
    const reserver = async () => {
      await menu(page, "Réservations");
      await page.getByRole("button", { name: /nouvelle réservation/i }).click();
      await page.getByPlaceholder("Ex: 1").fill(String(salle.id));
      await page.locator(".fixed input[type=date]").fill(date);
      await page.getByRole("button", { name: "Réserver" }).click();
    };
    await test.step("Un membre réserve la salle : statut PENDING", async () => {
      await connexion(page, await nouveauMembre(request));
      await reserver();
      await expect(page.locator("tr", { hasText: `ID: ${salle.id}` }).last().getByText("PENDING")).toBeVisible();
      await capture(page, ti, "TF-04-1-reservation-pending");
      await deconnexion(page);
    });
    await test.step("L'administration approuve : PENDING → APPROVED", async () => {
      await connexion(page, ADMIN);
      await menu(page, "Réservations");
      const ligne = page.locator("tr", { hasText: `ID: ${salle.id}` }).last();
      await ligne.getByRole("button", { name: "Approuver" }).click();
      await expect(ligne.getByText("APPROVED")).toBeVisible();
      await capture(page, ti, "TF-04-2-reservation-approuvee");
      await deconnexion(page);
    });
    await test.step("Un autre membre réserve la même salle à la même date : refus", async () => {
      await connexion(page, await nouveauMembre(request));
      await reserver();
      await expect(page.getByRole("alert")).toContainText(/déjà réservée/i);
      await capture(page, ti, "TF-04-3-double-reservation-refusee");
    });
  });

  // Système · Table de décision rôle × action
  test("TF-05 : Actions visibles selon le rôle (membre, président, administration)", { tag: ["@TF", "@système"], ...R("EF-03, EF-04, EF-05, EF-07") }, async ({ page, request }, ti) => {
    // Règles de la table de décision : [page, bouton, membre, président, administration]
    const TABLE = [
      ["Clubs", /nouveau club/i, false, false, true],
      ["Salles", /nouvelle salle/i, false, false, true],
      ["Événements", /nouvel événement/i, false, true, true],
      ["Réservations", /nouvelle réservation/i, true, true, false],
    ];
    const profils = [["membre", await nouveauMembre(request), 2], ["président", PRESIDENT, 3], ["administration", ADMIN, 4]];
    for (const [nom, compte, col] of profils) {
      await test.step(`Profil ${nom}`, async () => {
        await connexion(page, compte);
        for (const ligne of TABLE) {
          await menu(page, ligne[0]);
          await page.waitForTimeout(300);
          const visible = await page.getByRole("button", { name: ligne[1] }).isVisible();
          expect.soft(visible, `${nom} — ${ligne[0]} : bouton « ${ligne[1].source} »`).toBe(ligne[col]);
        }
        await menu(page, "Réservations");
        if (nom === "administration") await capture(page, ti, "TF-05-administration-reservations");
        await deconnexion(page);
      });
    }
  });
});
