// Saisit le plan de test (CR2) dans l'outil de gestion des tests (GitHub) :
// un jalon « CR2 — Plan de test », des libellés (type, équipe, responsable) et une issue par test.
// Idempotent : une issue déjà existante (même identifiant [XX-nn] dans le titre) n'est pas recréée.
// Usage : node qa/github/plan-cr2.mjs
import { execFileSync } from "node:child_process";
import { PLAN, TYPES } from "../plan-evaluation.mjs";

const REPO = "azizrouissi19-code/enicar-club-management-qa";
const LOGIN = { "Mohamed Aziz Rouissi": "azizrouissi19-code" }; // membres collaborateurs du dépôt (assignables)
const gh = (...a) => execFileSync("gh", a, { encoding: "utf8" }).trim();
const api = (...a) => gh("api", ...a);

const TYPE_LABEL = { "Fonctionnel": "type: fonctionnel", "Non fonctionnel": "type: non fonctionnel", "Structurel": "type: structurel", "Lié aux changements": "type: changements", "Maintenance": "type: maintenance" };
const respLabel = (n) => "responsable: " + n.replace(/^Mohamed /, "");
const niveauLabel = (n) => "niveau: " + n.toLowerCase();

// 1. Libellés
const existants = new Set(JSON.parse(gh("label", "list", "-R", REPO, "--limit", "200", "--json", "name")).map((l) => l.name));
const LIBELLES = [
  ...Object.values(TYPE_LABEL).map((n) => [n, "1d76db", "Type de test (cours, chapitre 2)"]),
  ["équipe boîte noire", "24292f", "Tests conçus à partir des exigences, sans lire le code"],
  ["équipe boîte blanche", "f6f8fa", "Tests conçus à partir du code source"],
  ...[...new Set(PLAN.map((t) => t.resp))].map((n) => [respLabel(n), "fbca04", "Responsable du test"]),
  ["à écrire", "c5def5", "Test planifié, pas encore écrit"],
];
for (const [name, color, description] of LIBELLES)
  if (!existants.has(name)) { gh("label", "create", name, "-R", REPO, "--color", color, "--description", description); console.log("libellé créé :", name); }

// 2. Jalon
const TITRE_JALON = "CR2 — Plan de test";
let jalon = JSON.parse(api(`repos/${REPO}/milestones?state=all&per_page=100`)).find((m) => m.title === TITRE_JALON);
if (!jalon) jalon = JSON.parse(api(`repos/${REPO}/milestones`, "-f", `title=${TITRE_JALON}`, "-f", "description=Plan de test présenté au CR2 : 25 tests, 5 par type de test du cours, exécutés avec Playwright.", "-f", "due_on=2026-12-12T23:00:00Z"));
console.log("jalon :", jalon.number, jalon.title);

// 3. Issues
const numEx = Object.fromEntries(JSON.parse(gh("issue", "list", "-R", REPO, "--state", "all", "--label", "exigence", "--limit", "100", "--json", "number,title"))
  .map((i) => [i.title.match(/^\[([A-Z]+-\d+)\]/)?.[1], i.number]));
const dejaLa = new Set(JSON.parse(gh("issue", "list", "-R", REPO, "--state", "all", "--milestone", TITRE_JALON, "--limit", "100", "--json", "title")).map((i) => i.title.match(/^\[([A-Z]+-\d+)\]/)?.[1]));
const DOSSIER = { "Fonctionnel": "fonctionnels", "Non fonctionnel": "non-fonctionnels", "Structurel": "structurels", "Lié aux changements": "changements", "Maintenance": "maintenance" };

const creees = [];
for (const t of PLAN) {
  if (dejaLa.has(t.id)) { console.log("existe déjà :", t.id); continue; }
  const y = TYPES.find((x) => x.famille === t.famille);
  const corps = `**Type de test :** ${y.titre} — *${y.question}*
**Équipe :** ${y.equipe}
**Responsable :** ${t.resp}

| Niveau | Technique | Outil |
|---|---|---|
| ${t.niveau} | ${t.tech} | Playwright — ${t.outil} |
${t.carac ? `\n**Caractéristique :** ${t.carac}\n` : ""}${t.sorte ? `\n**Catégorie :** ${t.sorte}\n` : ""}
**Vérifie :** ${t.ex.map((e) => `${e} (#${numEx[e]})`).join(", ")}

**Résultat attendu :** ${t.attendu}

**Fichier Playwright :** \`frontend/tests/plan/${DOSSIER[t.famille]}/${y.prefixe}.spec.js\` (déclaré avec \`test.fixme\` : à écrire)

---
- [ ] Test écrit
- [ ] Test exécuté sur Edge et Firefox
- [ ] Résultat ajouté en commentaire`;
  const args = ["issue", "create", "-R", REPO, "--title", `[${t.id}] ${t.titre}`, "--body", corps, "--milestone", TITRE_JALON,
    "--label", [TYPE_LABEL[t.famille], niveauLabel(t.niveau), y.equipe.toLowerCase().replace("équipe", "équipe"), respLabel(t.resp), "à écrire"].join(",")];
  if (LOGIN[t.resp]) args.push("--assignee", LOGIN[t.resp]);
  const url = gh(...args);
  creees.push(url); console.log(t.id, url);
}
console.log(creees.length, "issues créées");
