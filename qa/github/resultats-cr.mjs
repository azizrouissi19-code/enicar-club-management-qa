// Reporte les résultats de l'exécution du plan dans GitHub : commentaire de résultat, cases cochées,
// libellé « à écrire » retiré, libellé de verdict, issue fermée. Idempotent (une issue fermée est ignorée).
import { execFileSync } from "node:child_process";
import { RESULTATS } from "../resultats-plan.mjs";
const REPO = "azizrouissi19-code/enicar-club-management-qa";
const gh = (...a) => execFileSync("gh", a, { encoding: "utf8" }).trim();
const labels = new Set(JSON.parse(gh("label", "list", "-R", REPO, "--limit", "200", "--json", "name")).map((l) => l.name));
for (const [n, c, d] of [["réussi", "0e8a16", "Test exécuté avec succès"], ["réussi après correction", "fbca04", "Échec, anomalie corrigée, puis succès"], ["sans objet", "cfd3d7", "Aucun cas à exécuter"]])
  if (!labels.has(n)) gh("label", "create", n, "-R", REPO, "--color", c, "--description", d);
const issues = JSON.parse(gh("issue", "list", "-R", REPO, "--milestone", "CR2 — Plan de test", "--state", "all", "--limit", "100", "--json", "number,title,state,body"));
for (const i of issues) {
  const id = i.title.match(/^\[([A-Z]+-\d+)\]/)?.[1];
  const r = RESULTATS[id];
  if (!r || i.state === "CLOSED") continue;
  gh("issue", "comment", String(i.number), "-R", REPO, "--body", `### Résultat d'exécution — ${r.verdict}\n\n| Itération(s) | Navigateurs | Mode |\n|---|---|---|\n| ${r.it} | ${r.nav} | ${r.mode} |\n\n**Résultat obtenu :** ${r.obtenu}${r.anomalie ? `\n\n**Anomalie :** ${r.anomalie}` : ""}\n\nPreuves : \`qa/results/plan/\` (résultats Playwright, captures).`);
  const corps = r.verdict === "Sans objet" ? i.body.replace("- [ ] Test écrit", "- [x] Test écrit") : i.body.replaceAll("- [ ]", "- [x]");
  gh("issue", "edit", String(i.number), "-R", REPO, "--body", corps, "--remove-label", "à écrire", "--add-label", r.verdict.toLowerCase());
  gh("issue", "close", String(i.number), "-R", REPO, "--reason", r.verdict === "Sans objet" ? "not planned" : "completed");
  console.log(id, "#" + i.number, r.verdict);
}
