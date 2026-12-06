// Rapport FINAL (objectifs 1 à 5) — généré à partir de build-conception.mjs + partie 4 (exécution).
// Rapport d'évaluation : description du projet, architecture, conception et plan de test.
// Ne contient aucun résultat d'exécution (phase suivante du projet).
// Usage : node qa/report/build-final.mjs  →  qa/report/Rapport_Final_Atelier_Test_Logiciel.html
import { writeFileSync, readFileSync } from "node:fs";
import { EXIGENCES, CAS, RESPONSABLE } from "../referentiel.mjs";
import { PLAN, TYPES, EQUIPES } from "../plan-evaluation.mjs";
import { ITERATIONS, ANOMALIES, RESULTATS, STATIQUE } from "../resultats-plan.mjs";
const lireJSON = (f) => JSON.parse(readFileSync(new URL("../results/plan/" + f, import.meta.url), "utf8"));
const fr = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? String(v).replace(".", ",") : v]));
const PERF1 = fr(lireJSON("TNF-01-mesures-iteration1.json")), PERF2 = fr(lireJSON("TNF-01-mesures-v110-TC02.json"));
const COUV0 = lireJSON("TST-05-couverture.json"), COUV = { ...COUV0, global: String(COUV0.global).replace(".", ","), fichiers: COUV0.fichiers.map((f) => ({ ...f, couverture: String(f.couverture).replace(".", ",") })) };

const window = {};
new Function("window", readFileSync(new URL("../../suivi/donnees.js", import.meta.url), "utf8"))(window);
const SUIVI = window.SUIVI;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const code = (s) => `<pre>${esc(s.trim())}</pre>`;
let fig = 0;
const img = (src, cap, w = 100) => `<figure style="width:${w}%"><img src="${src}"><figcaption>Figure ${++fig} – ${cap}</figcaption></figure>`;
const casOf = (e) => CAS.filter((c) => c.ex.includes(e)).map((c) => c.id);
const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const fmt = (iso) => { if (!iso) return "—"; const [y, m, d] = iso.split("-").map(Number); return `${d} ${MOIS[m - 1]} ${y}`; };
const EF = EXIGENCES.filter((e) => e.id.startsWith("EF")), ENF = EXIGENCES.filter((e) => e.id.startsWith("ENF"));
const weeks = [...new Set(SUIVI.taches.map((t) => t.semaine))].sort();
const phaseOf = (w) => (SUIVI.semaines.find((s) => s.semaine === w) || {}).phase || (SUIVI.phases || {})[w] || "";
const startOf = (w) => (SUIVI.semaines.find((s) => s.semaine === w) || {}).date_debut;
const fonctionnels = CAS.filter((c) => /^Fonctionnel/.test(c.type));
const nonFonctionnels = CAS.filter((c) => /Non fonctionnel|Sécurité/.test(c.type));

const short = (n) => n.replace(/^Mohamed /, "M. ");
const M_ = PLAN.find((t) => t.famille === "Fonctionnel").resp, B_ = PLAN.find((t) => t.famille === "Non fonctionnel").resp;
const ids = (f) => PLAN.filter(f).map((t) => t.id).join(", ");
const respOf = (fam) => [...new Set(PLAN.filter((t) => t.famille === fam).map((t) => short(t.resp)))].join(", ");
const rowT = (t) => `<tr><td style="white-space:nowrap"><b>${t.id}</b>${t.carac || t.sorte ? `<br><span style="color:#0e7c86;font-size:8.5pt">${t.carac || t.sorte}</span>` : ""}</td><td>${esc(t.titre)}</td><td>${esc(t.attendu)}</td><td>${t.niveau}</td><td>${esc(t.tech)}</td><td>${t.ex.join(", ")}</td><td>${short(t.resp)}</td></tr>`;
const tableType = (fam) => `<table><tr><th>Test</th><th>Objet</th><th>Résultat attendu</th><th>Niveau</th><th>Technique</th><th>Exigences</th><th>Responsable</th></tr>${PLAN.filter((t) => t.famille === fam).map(rowT).join("")}</table>`;
const row = (t) => `<tr><td style="white-space:nowrap"><b>${t.id}</b></td><td>${esc(t.titre)}</td><td>${esc(t.attendu)}</td><td>${t.niveau}</td><td>${esc(t.tech)}</td><td>${t.ex.join(", ")}</td><td>${short(t.resp)}</td></tr>`;

const API = [
  ["POST", "/api/auth/register", "Inscription d'un étudiant (rôle CLUB_MEMBER)", "Public"],
  ["POST", "/api/auth/login", "Connexion : renvoie un jeton et le profil", "Public"],
  ["GET", "/api/clubs", "Liste des clubs", "Public"],
  ["POST", "/api/clubs", "Création d'un club et du compte de son président", "ADMINISTRATOR"],
  ["DELETE", "/api/clubs/{id}", "Suppression d'un club", "ADMINISTRATOR"],
  ["GET", "/api/events", "Liste des événements", "Public"],
  ["POST", "/api/events", "Création d'un événement (statut PENDING)", "CLUB_PRESIDENT, ADMINISTRATOR"],
  ["DELETE", "/api/events/{id}", "Suppression d'un événement", "CLUB_PRESIDENT, ADMINISTRATOR"],
  ["GET", "/api/rooms", "Liste des salles", "Public"],
  ["POST · DELETE", "/api/rooms", "Ajout et suppression d'une salle", "ADMINISTRATOR"],
  ["GET", "/api/equipment", "Liste des équipements", "Public"],
  ["POST · DELETE", "/api/equipment", "Ajout et suppression d'un équipement", "ADMINISTRATOR"],
  ["GET", "/api/reservations", "Liste des réservations", "Utilisateur connecté"],
  ["POST", "/api/reservations", "Demande de réservation d'une salle ou d'un équipement", "Utilisateur connecté"],
  ["PUT", "/api/reservations/{id}/status", "Approbation ou rejet d'une réservation", "ADMINISTRATOR"],
];

const OUTILS = [
  ["Jest 30 + React Testing Library", "Tests unitaires et de composants du frontend (API simulée) ; tests d'intégration de l'API par requêtes HTTP", "Unitaire, intégration", "Fonctionnel, sécurité"],
  ["Postman", "Logiciel de test d'API : collection en deux parties, A — fonctionnels, B — non fonctionnels (performance, sécurité, robustesse) ; Collection Runner et onglet Performance", "Intégration", "Fonctionnel et non fonctionnel"],
  ["Playwright (+ UI Mode)", "Tests système dans un vrai navigateur (Edge, Firefox), interface graphique avec chronologie et captures ; aide aux tests d'acceptation", "Système, acceptation", "Fonctionnel, utilisabilité, compatibilité"],
  ["k6", "Test de charge de l'API (50 utilisateurs virtuels)", "Système", "Non fonctionnel (performance)"],
  ["JaCoCo · couverture Jest", "Couverture des instructions et des branches", "Unitaire, intégration", "Structurel"],
  ["ESLint · PMD/CPD · npm audit", "Analyse statique du code et audit des dépendances", "—", "Statique, maintenabilité, sécurité"],
  ["GitHub (issues, jalons, Pull Requests, Projects)", "Gestion des exigences, des cas de test, des anomalies et des campagnes", "—", "Gestion des tests"],
];

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport final atelier test logiciel</title>
<style>
@page{size:A4;margin:16mm 15mm 16mm 15mm}
:root{--c:#13233f;--c2:#0e7c86;--soft:#e9f3f4;--line:#cfd8e3}
*{box-sizing:border-box}body{font-family:"Segoe UI",Calibri,Arial,sans-serif;font-size:10pt;line-height:1.5;color:#1b1b1b;background:#fff;margin:0}
h1{color:var(--c);font-family:Bahnschrift,"Segoe UI",sans-serif;font-size:19pt;border-bottom:3px solid var(--c2);padding-bottom:4px;margin:0 0 10px;page-break-before:always}
h2{color:var(--c2);font-family:Bahnschrift,"Segoe UI",sans-serif;font-size:13pt;margin:16px 0 6px;page-break-after:avoid}
h3{color:var(--c);font-size:10.8pt;margin:12px 0 4px;page-break-after:avoid}
p{margin:4px 0 7px;text-align:justify}ul,ol{margin:3px 0 8px;padding-left:20px}li{margin:2px 0}
table{width:100%;border-collapse:collapse;margin:6px 0 11px;font-size:8.7pt}tr{page-break-inside:avoid}
th{background:var(--c);color:#fff;text-align:left;padding:4px 6px;font-weight:600}td{border:1px solid var(--line);padding:3px 6px;vertical-align:top}
tr:nth-child(even) td{background:#f6f8fb}
pre{font-family:Consolas,monospace;font-size:8pt;background:#f3f5f8;border-left:3px solid var(--c2);padding:7px 9px;white-space:pre-wrap;margin:5px 0 9px;page-break-inside:avoid}
code{font-family:Consolas,monospace;font-size:8.6pt;background:#eef1f5;padding:0 3px}
figure{margin:8px auto 12px;page-break-inside:avoid;text-align:center}figure img{max-width:100%}
figcaption{font-size:8.4pt;color:#444;margin-top:4px}
.note{background:var(--soft);border-left:4px solid var(--c2);padding:6px 10px;margin:8px 0}
.cover{height:262mm;display:flex;flex-direction:column;justify-content:space-between}
.cover .top{color:var(--c2);font-weight:700;letter-spacing:1.5px;font-size:10pt}
.cover .t{font-family:Bahnschrift,"Segoe UI",sans-serif;font-size:30pt;color:var(--c);font-weight:700;line-height:1.12;margin-top:46px}
.cover .s{font-size:13.5pt;margin-top:12px;color:#333}
.pills{display:flex;gap:8px;flex-wrap:wrap;margin-top:28px}.pills span{border:1.5px solid var(--c2);color:var(--c2);border-radius:999px;padding:3px 12px;font-weight:600;font-size:10pt}
.band{background:var(--c);color:#fff;padding:14px 18px;border-radius:6px}.band div{margin:3px 0}
.toc div{display:flex;justify-content:space-between;border-bottom:1px dotted #aaa;padding:3px 0}.toc .l2{padding-left:18px;font-size:9.3pt;color:#333}
.badge{display:inline-block;padding:0 7px;border-radius:9px;font-size:8pt;font-weight:600;background:#e6ecf3;color:#36495e}
.b-f{background:#dff1e5;color:#17633a}.b-nf{background:#fbeed8;color:#7a4e00}
.part{page-break-before:always;height:250mm;display:flex;flex-direction:column;justify-content:center;border-left:8px solid var(--c2);padding-left:24px}
.part .k{color:var(--c2);font-weight:700;letter-spacing:2px;font-size:11pt}
.part .t{font-family:Bahnschrift,"Segoe UI",sans-serif;font-size:26pt;color:var(--c);font-weight:700;margin:8px 0 14px}
.part ul{font-size:11.5pt;color:#333}
.v{display:inline-block;border-radius:999px;padding:1px 8px;font-weight:700;font-size:8pt;white-space:nowrap}
.v.ok{background:#dcfce7;color:#166534}.v.fix{background:#fef3c7;color:#92400e}.v.na{background:#e5e7eb;color:#374151}
table.res td{font-size:8.3pt}
.kpis{display:flex;gap:10px;margin:10px 0 14px}.kpis div{flex:1;border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:var(--soft)}
.kpis b{display:block;font-size:20pt;color:var(--c)}.kpis span{font-size:9pt;color:#444}
.duo{display:flex;gap:4%;align-items:flex-start}.duo figure{width:48% !important}
.liens td{font-size:8.5pt;word-break:break-all}.liens a{color:#0e5fa8}
</style></head><body>

<section class="cover">
<div>
<div class="top">ÉCOLE NATIONALE D'INGÉNIEURS DE CARTHAGE · ATELIER TEST LOGICIEL</div>
<div class="t">Plateforme de gestion des clubs de l'ENICarthage</div>
<div class="s">Rapport final de l'atelier — objectifs 1 à 5 : projet, besoins, outil de gestion des tests, plan de test et exécution du plan</div>
<div class="pills"><span>Objectifs 1 à 5</span><span>${PLAN.length} tests : 5 par type de test</span><span>Exécution : 4 itérations, ${ANOMALIES.length} anomalies corrigées</span><span>Un outil de test : Playwright</span><span>Gestion des tests : GitHub</span></div>
</div>
<div class="band">
<div><b>Réalisé par :</b> ${SUIVI.equipe.join(" · ")}</div>
<div><b>Chef d'équipe :</b> ${SUIVI.chef}</div>
<div><b>Encadrement :</b> ${SUIVI.encadrant}</div>
<div><b>Outil de test :</b> Playwright · <b>Outil de gestion des tests :</b> GitHub</div>
<div><b>Date :</b> 6 décembre 2026 · Année universitaire 2026 – 2027</div>
</div>
</section>
<section class="toc"><h1 style="page-break-before:always">Sommaire</h1>
<div>1. Introduction</div>
<div><b>Partie 1 — CR1 : description du projet et outil de gestion des tests</b></div>
<div class="l2">2. Description du projet · 3. Outil de gestion des tests : GitHub</div>
<div><b>Partie 2 — CR2 : plan de test</b></div>
<div class="l2">4. Plan de test (document) · 5. Outil de test : Playwright · 6. Le plan de test dans l'outil de gestion</div>
<div><b>Partie 3 — Compléments du rapport</b></div>
<div class="l2">7. Spécification des besoins · 8. Architecture · 9. Conception · 10. Revue formelle du rapport</div>
<div><b>Partie 4 — Exécution du plan de test (objectif 5)</b></div>
<div class="l2">11. Exécution du plan de test : itérations, tests statiques, tests manuels et automatisés, résultats, anomalies, mesures, critères de sortie</div>
<div>12. Conclusion · Annexe — Liens</div>
</section>
<h1>1. Introduction</h1>
<p>Ce rapport présente notre travail pour l'atelier de test logiciel : le test d'une plateforme web de gestion des clubs de l'ENICarthage. Il répond aux cinq objectifs de l'atelier et réunit les comptes rendus CR1 et CR2, les compléments demandés (besoins, architecture, conception, revue formelle) et l'exécution du plan de test.</p>
<table><tr><th>Objectif de l'atelier</th><th>Notre réponse</th><th>Chapitres</th></tr>
<tr><td><b>1.</b> Choisir votre projet</td><td>Plateforme de gestion des clubs de l'ENICarthage (Spring Boot, React, MySQL), trois profils d'utilisateurs</td><td>2</td></tr>
<tr><td><b>2.</b> Présenter textuellement les besoins fonctionnels et non fonctionnels</td><td>${EF.length} exigences fonctionnelles et ${ENF.length} non fonctionnelles, avec criticité et critère vérifiable</td><td>7</td></tr>
<tr><td><b>3.</b> Utiliser un outil de gestion des tests (qui gère aussi les exigences)</td><td>GitHub : exigences, ${PLAN.length} tests, anomalies et corrections reliés par des issues, un jalon et un tableau Projects</td><td>3, 6, 11</td></tr>
<tr><td><b>4.</b> Élaborer un plan de test : niveaux et types</td><td>Niveaux intégration, système et acceptation ; 5 tests pour chacun des 5 types (fonctionnels, non fonctionnels, structurels, liés aux changements, de maintenance) ; équipe boîte noire et équipe boîte blanche</td><td>4, 5</td></tr>
<tr><td><b>5.</b> Exécuter ce plan : techniques statiques et dynamiques, tests manuels et automatisés</td><td>4 itérations avec Playwright ; revue de code, ESLint, PMD, CPD, npm audit ; étapes manuelles ; ${ANOMALIES.length} anomalies détectées, corrigées et confirmées</td><td>11</td></tr></table>
<p>Organisation demandée par l'encadrant : <b>CR1</b> = description du projet + outil de gestion des tests (partie 1) ; <b>CR2</b> = plan de test, sous forme de document et dans l'outil (partie 2) ; <b>CR3</b> = ce rapport, complété par les besoins, l'architecture, la conception et la revue formelle (partie 3) ; puis l'exécution (partie 4).</p>
<p class="note"><b>Liens :</b> dépôt et outil de gestion des tests : <a href="https://github.com/azizrouissi19-code/enicar-club-management-qa">github.com/azizrouissi19-code/enicar-club-management-qa</a> · plan de test et résultats : <a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/milestone/4?closed=1">jalon CR2</a> · tableau de suivi : <a href="https://azizrouissi19-code.github.io/enicar-club-management-qa/suivi/">suivi hebdomadaire</a>. Liste complète en annexe.</p>
<section class="part"><div class="k">PARTIE 1 — COMPTE RENDU 1 (CR1)</div><div class="t">Description du projet et outil de gestion des tests</div><ul><li>2. Description du projet</li><li>3. Outil de gestion des tests : GitHub</li></ul></section>
<h1>2. Description du projet</h1>
<h2>2.1 Contexte et problématique</h2>
<p>La vie associative de l'ENICarthage repose sur de nombreux clubs. Leur gestion (création des clubs, organisation des événements, réservation des salles et du matériel, validation par l'administration) se fait aujourd'hui par des échanges dispersés, sans vue d'ensemble ni traçabilité. Une même salle peut être demandée deux fois pour la même date, et l'administration n'a pas de tableau de bord commun.</p>
<h2>2.2 Objectifs de la plateforme</h2>
<ul><li>Centraliser les clubs, leurs membres et leurs événements dans une seule application web.</li>
<li>Permettre la réservation des salles et des équipements, avec validation par l'administration et sans double réservation.</li>
<li>Donner à chaque profil uniquement les actions qui le concernent.</li>
<li>Offrir à l'administration un tableau de bord de l'activité.</li></ul>
<h2>2.3 Profils d'utilisateurs</h2>
<table><tr><th>Profil</th><th>Rôle technique</th><th>Ce qu'il peut faire</th></tr>
<tr><td>Visiteur</td><td>—</td><td>S'inscrire (adresse institutionnelle @enicar.tn) et se connecter</td></tr>
<tr><td>Membre de club</td><td><code>CLUB_MEMBER</code></td><td>Consulter les clubs et les événements, réserver une salle ou un équipement, suivre ses réservations, consulter son profil</td></tr>
<tr><td>Président de club</td><td><code>CLUB_PRESIDENT</code></td><td>Tout ce que fait un membre, plus créer et supprimer les événements de son club</td></tr>
<tr><td>Administration</td><td><code>ADMINISTRATOR</code></td><td>Créer les clubs et le compte de leur président, gérer les salles et les équipements, approuver ou rejeter les réservations</td></tr></table>
<h2>2.4 Fonctionnalités par module</h2>
<table><tr><th>Module</th><th>Fonctionnalités</th></tr>
<tr><td>Authentification</td><td>Inscription, connexion, déconnexion, session conservée dans le navigateur</td></tr>
<tr><td>Tableau de bord</td><td>Nombre de clubs, d'événements, de salles et de membres ; événements récents ; clubs actifs</td></tr>
<tr><td>Clubs</td><td>Liste ; création d'un club avec le compte de son président ; suppression</td></tr>
<tr><td>Événements</td><td>Liste ; création pour son club (salle, date, nombre de participants) ; suppression</td></tr>
<tr><td>Salles et équipements</td><td>Liste avec capacité et type ; ajout par l'administration</td></tr>
<tr><td>Réservations</td><td>Demande d'un membre ; approbation ou rejet par l'administration</td></tr>
<tr><td>Compte</td><td>Profil, paramètres, notifications</td></tr></table>

<h1>3. Outil de gestion des tests : GitHub</h1>
<p>L'outil de gestion des tests (O.G.T.) retenu est <b>GitHub</b>, qui héberge déjà le code du projet. Il gère dans un même dépôt les exigences, les tests, les campagnes, les anomalies et leurs corrections, avec la traçabilité entre eux.</p>
<h2>3.1 Pourquoi GitHub</h2>
<ul><li>Le code, les tests et leur suivi sont au même endroit : une anomalie peut être reliée au test qui l'a détectée et à la modification de code qui la corrige.</li>
<li>Chaque test peut être <b>assigné</b> à son responsable, qui voit ses tâches dans son espace.</li>
<li>Gratuit, accessible à toute l'équipe et à l'encadrant, utilisable depuis le navigateur ou en ligne de commande (<code>gh</code>).</li></ul>
<h2>3.2 Organisation</h2>
<table><tr><th>Fonction d'un outil de gestion des tests</th><th>Réalisation dans GitHub</th></tr>
<tr><td>Référentiel des exigences</td><td>Une <b>issue</b> par exigence, titrée <code>[EF-xx]</code> ou <code>[ENF-xx]</code>, avec les libellés <code>exigence</code> et sa criticité (<code>critique</code>, <code>majeure</code>, <code>mineure</code>)</td></tr>
<tr><td>Tests</td><td>Une issue par test, titrée <code>[TF-xx]</code>, <code>[TNF-xx]</code> ou <code>[API-xx]</code>, avec le libellé de sa famille (<code>fonctionnel</code>, <code>non fonctionnel</code>, <code>api</code>), l'objet, le résultat attendu, la technique et les exigences vérifiées</td></tr>
<tr><td>Responsable d'un test</td><td>Le champ <b>Assignees</b> de l'issue</td></tr>
<tr><td>Traçabilité</td><td>Dans chaque test, la ligne « Vérifie #n » renvoie aux issues des exigences ; GitHub affiche le lien dans les deux sens</td></tr>
<tr><td>Campagne de test</td><td>Un <b>jalon</b> (milestone) par campagne : il regroupe les tests à exécuter sur une version et affiche leur avancement</td></tr>
<tr><td>Résultats d'exécution</td><td>Un commentaire de résultat sur l'issue du test, puis sa fermeture</td></tr>
<tr><td>Anomalies</td><td>Une issue <code>[ANO-xx]</code> par anomalie : gravité, étapes de reproduction, exigence concernée, test qui l'a détectée</td></tr>
<tr><td>Correction</td><td>Une <b>Pull Request</b> dont la description contient « Fixes #n » : sa fusion ferme automatiquement l'anomalie</td></tr>
<tr><td>Suivi visuel</td><td>Un tableau <b>GitHub Projects</b> avec les colonnes À faire → En cours → Corrigée → Re-testée → Fermée</td></tr></table>
<h2>3.3 Cycle de vie d'une anomalie dans l'outil</h2>
<table><tr><th>Étape</th><th>Dans GitHub</th><th>Qui</th></tr>
<tr><td>Détectée</td><td>Issue <code>[ANO-xx]</code> créée, liée au test et à l'exigence</td><td>Responsable du test</td></tr>
<tr><td>Confirmée</td><td>Reproduite, gravité fixée (libellé), colonne « À faire »</td><td>Chef d'équipe</td></tr>
<tr><td>Corrigée</td><td>Pull Request « Fixes #n », colonne « Corrigée »</td><td>Développeur</td></tr>
<tr><td>Re-testée</td><td>Le test est rejoué ; résultat en commentaire, colonne « Re-testée »</td><td>Responsable du test</td></tr>
<tr><td>Fermée</td><td>Fusion de la Pull Request ; colonne « Fermée »</td><td>Chef d'équipe</td></tr></table>
<section class="part"><div class="k">PARTIE 2 — COMPTE RENDU 2 (CR2)</div><div class="t">Plan de test</div><ul><li>4. Plan de test (document)</li><li>5. Outil de test : Playwright</li><li>6. Le plan de test dans l'outil de gestion</li></ul></section>
<h1>4. Plan de test (document)</h1>
<p>Ce plan suit la structure de la norme IEEE 829 / ISO/IEC/IEEE 29119-3 et les deux premiers chapitres du cours (« Fondamentaux des tests » et « Tester pendant le cycle de vie »). Il prévoit <b>5 tests pour chacun des 5 types de test</b> du cours, soit ${PLAN.length} tests, répartis sur les niveaux d'intégration, système et acceptation.</p>
<h2>4.1 Objet et périmètre</h2>
<table><tr><th>Dans le périmètre</th><th>Hors périmètre</th></tr><tr><td>Authentification, inscription, rôles · clubs · événements · salles · équipements · réservations · tableau de bord · profil, paramètres, notifications · sécurité de l'API · performance · robustesse · affichage mobile · compatibilité · maintenabilité · dépendances · persistance · portabilité de la base</td><td>Déploiement en production ; envoi d'e-mails (non prévu) ; accessibilité avancée (lecteurs d'écran)</td></tr></table>
<h2>4.2 Stratégie : approche basée sur les risques</h2>
<p>Le plan retient ${PLAN.length} tests : ${TYPES.map((y) => `<b>5 ${y.titre.replace(/^Tests /, "tests ").replace(/ \(.*\)/, "")}</b>`).join(", ")}. À l'intérieur de chaque type, les tests sont choisis en priorité sur les risques les plus élevés, de sorte que toutes les exigences critiques soient couvertes.</p>
<table><tr><th>Risque produit</th><th>Probabilité</th><th>Impact</th><th>Priorité</th><th>Tests prévus</th></tr>
<tr><td>Action d'administration par un utilisateur non autorisé</td><td>Élevée</td><td>Critique</td><td>P1</td><td>TF-05, TST-04</td></tr>
<tr><td>Fuite des mots de passe</td><td>Moyenne</td><td>Critique</td><td>P1</td><td>TNF-02, TST-03</td></tr>
<tr><td>Double réservation d'une salle</td><td>Moyenne</td><td>Majeur</td><td>P1</td><td>TF-04, TST-01</td></tr>
<tr><td>Événement dépassant la capacité d'une salle</td><td>Moyenne</td><td>Majeur</td><td>P1</td><td>TF-03, TST-02</td></tr>
<tr><td>Une correction casse une fonction qui marchait</td><td>Élevée</td><td>Majeur</td><td>P1</td><td>TC-01 à TC-05</td></tr>
<tr><td>Lenteur en période d'inscription</td><td>Faible</td><td>Majeur</td><td>P2</td><td>TNF-01</td></tr>
<tr><td>Mauvais affichage sur smartphone</td><td>Moyenne</td><td>Moyen</td><td>P2</td><td>TNF-03</td></tr>
<tr><td>Perte de données au redémarrage ou lors d'une migration</td><td>Faible</td><td>Critique</td><td>P2</td><td>TNF-05, TM-01</td></tr>
<tr><td>Mise à jour (dépendances, Java) qui rend l'application inutilisable</td><td>Moyenne</td><td>Majeur</td><td>P2</td><td>TM-02, TM-03</td></tr></table>

<h2>4.3 Niveaux de test (cycle en V)</h2>
${img("conception/cycleV.svg", "Correspondance entre phases de développement et niveaux de test", 62)}
<table><tr><th>Niveau</th><th>Objectif</th><th>Tests</th><th>Usage de Playwright</th></tr>
<tr><td>Intégration</td><td>Vérifier l'API avec la sécurité et la base de données réelles</td><td>${PLAN.filter((t) => t.niveau === "Intégration").map((t) => t.id).join(", ")}</td><td>Module <code>request</code></td></tr>
<tr><td>Système</td><td>Vérifier l'application complète dans un navigateur</td><td>${PLAN.filter((t) => t.niveau === "Système").map((t) => t.id).join(", ")}</td><td>Navigateur, émulation smartphone, projets Edge / Firefox</td></tr>
<tr><td>Acceptation</td><td>Valider le besoin du point de vue de chaque profil</td><td>${PLAN.filter((t) => t.niveau === "Acceptation").map((t) => t.id).join(", ")}</td><td>Navigateur, scénario multi-profils</td></tr>
<tr><td>Unitaire</td><td>Vérifier chaque composant isolément</td><td>—</td><td>Hors de ce plan : Playwright teste à travers l'interface et l'API (§ 5.5)</td></tr></table>

<h2>4.4 Les cinq types de test du cours</h2>
<p>Le chapitre 2 du cours distingue cinq types de test. Chacun répond à une question différente ; le plan en prévoit 5 de chaque.</p>
<table><tr><th>Type</th><th>Question</th><th>Définition (cours, chapitre 2)</th><th>Tests</th><th>Responsable</th></tr>
${TYPES.map((y) => `<tr><td><b>${y.titre}</b><br><span style="color:#0e7c86;font-size:8.5pt">${y.equipe}</span></td><td><i>${y.question}</i></td><td>${esc(y.def)}</td><td>${ids((t) => t.famille === y.famille)}</td><td>${respOf(y.famille)}</td></tr>`).join("")}</table>

<h2>4.5 Équipe boîte noire et équipe boîte blanche</h2>
<p>À la demande de l'encadrant, l'équipe est organisée en <b>deux équipes de test</b> qui n'abordent pas le logiciel de la même façon :</p>
<ul><li>l'<b>équipe boîte noire</b> teste le logiciel <b>de l'extérieur</b>, comme un utilisateur : elle conçoit ses tests à partir des exigences et observe seulement les entrées et les sorties, <b>sans lire le code</b> ;</li>
<li>l'<b>équipe boîte blanche</b> teste le logiciel <b>de l'intérieur</b> : elle conçoit ses tests en lisant le code source, pour que chaque décision, condition et chemin du code soit exécuté.</li></ul>
<table><tr><th>Équipe</th><th>Membres</th><th>Se base sur</th><th>N'a pas le droit de</th><th>Techniques</th><th>Tests</th></tr>
${EQUIPES.map((e) => `<tr><td><b>${e.nom}</b></td><td>${e.membres.join("<br>")}</td><td>${esc(e.base)}</td><td>${esc(e.interdit)}</td><td>${esc(e.techniques)}</td><td style="white-space:nowrap">${TYPES.filter((y) => y.equipe === e.nom).map((y) => `${y.prefixe}-01 à ${y.prefixe}-05`).join("<br>")}</td></tr>`).join("")}</table>
<h3>Règles de fonctionnement</h3>
<ol><li><b>Séparation :</b> l'équipe boîte noire travaille sur l'application démarrée (navigateur, API) et sur le cahier des exigences ; elle n'ouvre pas les dossiers <code>backend/src</code> et <code>frontend/src</code>.</li>
<li><b>Conception indépendante :</b> chaque équipe conçoit ses tests sans voir ceux de l'autre, puis les saisit dans GitHub avec le libellé de son équipe.</li>
<li><b>Mise en commun :</b> après l'exécution, l'équipe boîte blanche mesure la couverture du code atteinte par les tests de l'équipe boîte noire (TST-05) et signale les parties du code qu'aucun test n'a exécutées ; des tests sont ajoutés pour ces parties.</li>
<li><b>Anomalies :</b> une anomalie trouvée par une équipe est re-testée par la même équipe (tests de confirmation TC-01 et TC-02).</li></ol>
<h3>Exemple : la même fonction testée par les deux équipes</h3>
<table><tr><th></th><th>Équipe boîte noire — TF-04</th><th>Équipe boîte blanche — TST-01</th></tr>
<tr><td>Fonction</td><td colspan="2" style="text-align:center">Réservation d'une salle (exigence EF-09)</td></tr>
<tr><td>Point de départ</td><td>L'exigence EF-09 et le diagramme d'états : une réservation commence à PENDING puis devient APPROVED ou REJECTED</td><td>Le code de <code>ReservationController.createReservation</code> et ses décisions : type de ressource, ressource existante, déjà réservée</td></tr>
<tr><td>Comment les cas sont choisis</td><td>Transitions d'états, comme un utilisateur : un membre réserve, l'administration approuve, une seconde réservation est refusée</td><td>Couverture des décisions : chaque <code>if</code> du code est vrai au moins une fois et faux au moins une fois</td></tr>
<tr><td>Ce que l'équipe observe</td><td>Ce qui s'affiche à l'écran</td><td>Le code de réponse de l'API (200, 400, 409) et les branches du code exécutées</td></tr>
<tr><td>Ce qu'elle peut trouver</td><td>Une fonction qui ne correspond pas au besoin</td><td>Du code jamais exécuté, une condition oubliée, un cas d'erreur mal traité</td></tr></table>
<p class="note">Les deux approches se complètent : la boîte noire vérifie que le logiciel fait ce qui est demandé ; la boîte blanche vérifie que tout le code écrit est testé.</p>

<h2>4.6 Tests fonctionnels (5)</h2>
<p>Ils vérifient <b>ce que fait</b> l'application : les règles métier des exigences fonctionnelles, en boîte noire.</p>
${tableType("Fonctionnel")}

<h2>4.7 Tests non fonctionnels (5)</h2>
<p>Ils vérifient <b>comment se comporte</b> l'application : une caractéristique de qualité par test (performance, sécurité, utilisabilité, compatibilité, fiabilité).</p>
${tableType("Non fonctionnel")}

<h2>4.8 Tests structurels — boîte blanche (5)</h2>
<p>Ils sont conçus en lisant le <b>code</b> : chaque décision, condition ou chemin du code testé est exercé au moins une fois. Les quatre premiers visent les contrôleurs et le filtre de sécurité du backend, à travers l'API ; le cinquième mesure la couverture du code du frontend pendant les scénarios.</p>
${tableType("Structurel")}

<h2>4.9 Tests liés aux changements (5)</h2>
<p>Ils sont exécutés <b>après une modification</b> : les tests de <b>confirmation</b> rejouent le test qui avait échoué pour vérifier la correction ; les tests de <b>régression</b> rejouent les tests existants pour vérifier que rien d'autre n'a été cassé.</p>
${tableType("Lié aux changements")}

<h2>4.10 Tests de maintenance (5)</h2>
<p>Ils portent sur le système existant lorsqu'il <b>évolue</b> : migration de la base, mises à jour, modification d'une fonction, changement de configuration. Chacun teste la modification puis enchaîne une régression.</p>
${tableType("Maintenance")}

<h2>4.11 Techniques de test</h2>
<table><tr><th>Famille</th><th>Technique</th><th>Tests</th></tr>
<tr><td>Statique</td><td>Revue des exigences et revue de code</td><td>Reformulation des besoins en critères mesurables ; lecture du code pour concevoir TST-01 à TST-04 ; revue formelle du rapport (chapitre 10)</td></tr>
<tr><td rowspan="4">Boîte noire</td><td>Partitions d'équivalence</td><td>TF-01, TF-02</td></tr>
<tr><td>Valeurs limites</td><td>TF-02 (mot de passe 5 / 6 caractères), TF-03 (40 / 41 participants)</td></tr>
<tr><td>Table de décision</td><td>TF-05 (rôle × action)</td></tr>
<tr><td>Transitions d'états</td><td>TF-04 (réservation PENDING → APPROVED / REJECTED, § 9.5), TM-04 (nouvel état CANCELLED)</td></tr>
<tr><td rowspan="4">Boîte blanche</td><td>Couverture des décisions</td><td>TST-01</td></tr>
<tr><td>Couverture des conditions</td><td>TST-02</td></tr>
<tr><td>Couverture des branches et des chemins</td><td>TST-03, TST-04</td></tr>
<tr><td>Couverture des instructions</td><td>TST-05</td></tr>
<tr><td>Liés aux changements</td><td>Confirmation et régression</td><td>TC-01 à TC-05 ; la régression termine aussi chaque test de maintenance</td></tr>
<tr><td>Mesure</td><td>Charge, mise en page, navigateurs</td><td>TNF-01 (50 requêtes simultanées), TNF-03 (360 px), TNF-04 (deux navigateurs)</td></tr></table>

<h2>4.12 Répartition des tests dans l'équipe</h2>
<table><tr><th>Membre</th><th>Rôle</th>${TYPES.map((y) => `<th>${y.titre.replace(/^Tests /, "").replace(/ \(.*\)/, "").replace(/^./, (c) => c.toUpperCase())}</th>`).join("")}<th>Total</th></tr>
${SUIVI.equipe.map((m) => `<tr><td><b>${m}</b></td><td>${m === SUIVI.chef ? "Chef d'équipe" : "Membre"}<br><span style="color:#0e7c86;font-size:8.5pt">${(EQUIPES.find((e) => e.membres.includes(m)) || {}).nom || ""}</span></td>${TYPES.map((y) => `<td>${ids((t) => t.resp === m && t.famille === y.famille) || "—"}</td>`).join("")}<td>${PLAN.filter((t) => t.resp === m).length}</td></tr>`).join("")}
<tr><td colspan="${TYPES.length + 2}"><b>Total</b></td><td><b>${PLAN.length}</b></td></tr></table>
<p>La répartition suit les types de test. ${M_} prend les tests fonctionnels et les tests liés aux changements, qui rejouent surtout ses propres tests après chaque correction. ${B_} prend les tests non fonctionnels et les tests de maintenance, qui touchent l'environnement (base, versions, configuration). Le chef d'équipe, ${SUIVI.chef}, prend les tests structurels, qui demandent de lire le code du backend, en plus de la coordination : il relit les tests, suit l'avancement dans le tableau de suivi et valide les critères de sortie.</p>

<h2>4.13 Matrice de traçabilité exigences → tests</h2>
<table><tr><th>Exigence</th><th>Criticité</th><th>Tests qui la vérifieront</th></tr>
${EXIGENCES.map((e) => { const l = PLAN.filter((t) => t.ex.includes(e.id)).map((t) => t.id); return `<tr><td>${e.id} ${esc(e.titre)}</td><td>${e.crit}</td><td>${l.length ? l.join(", ") : "<i>hors périmètre de cette campagne</i>"}</td></tr>`; }).join("")}</table>
<div class="note">Toutes les exigences <b>critiques</b> sont couvertes. Au total, ${EXIGENCES.filter((e) => PLAN.some((t) => t.ex.includes(e.id))).length} exigences sur ${EXIGENCES.length} sont vérifiées par au moins un test. Les autres, de criticité majeure ou mineure, sont hors périmètre de cette campagne et seront ajoutées si le temps le permet.</div>

<h2>4.14 Environnement et données de test</h2>
<ul>
<li><b>Intégration et système :</b> backend réel sur MySQL 8 (Docker) ; chaque test crée ses propres données pour pouvoir être rejoué.</li>
<li><b>Acceptation :</b> base réinitialisée ; comptes admin@enicar.tn et ahmed@enicar.tn.</li>
<li><b>Navigateurs :</b> Microsoft Edge et Firefox, en 1440 × 900 et en 360 × 800 (smartphone).</li></ul>
<h2>4.15 Critères d'entrée, de sortie et de suspension</h2>
<table><tr><th>Critère</th><th>Définition</th></tr>
<tr><td>Entrée</td><td>Application compilée et démarrée ; base de test accessible ; exigences et cas de test publiés sur GitHub</td></tr>
<tr><td>Sortie</td><td>100 % des cas exécutés ; aucune anomalie critique ou majeure ouverte ; 100 % des exigences critiques couvertes ; couverture des instructions ≥ 70 % ; p95 &lt; 500 ms</td></tr>
<tr><td>Suspension</td><td>Environnement indisponible ou anomalie bloquante empêchant plus de 30 % des tests</td></tr>
<tr><td>Reprise</td><td>Correctif livré ; re-test de confirmation puis non-régression complète</td></tr></table>
<h2>4.16 Gestion des anomalies et des tests</h2>
<p><b>Cycle de vie d'une anomalie :</b> Détectée → Confirmée → Corrigée → Re-testée → Fermée. <b>Gravité :</b> critique (sécurité, perte de données), majeure (fonction dégradée), mineure (gêne). Sur GitHub, chaque exigence, chaque cas de test et chaque anomalie est une issue ; une anomalie est liée à l'exigence concernée et au test qui l'a détectée, et la Pull Request qui la corrige la ferme. Les jalons représentent les campagnes de test.</p>

<h1>5. Outil de test : Playwright</h1>
<p>Les ${PLAN.length} tests du plan s'exécutent avec <b>un seul outil : Playwright</b> (version 1.65), déjà installé dans le projet. Playwright pilote un vrai navigateur, envoie des requêtes HTTP directement à l'API et simule différents écrans et navigateurs : il couvre donc les cinq types de test. Pour les tests structurels, il mesure aussi la couverture du code exécuté dans le navigateur (<code>page.coverage</code>).</p>
<h2>5.1 Les trois usages de Playwright dans le plan</h2>
<table><tr><th>Usage</th><th>Ce qu'il fait</th><th>Tests</th><th>Responsable</th></tr>
<tr><td><b>Navigateur</b></td><td>Ouvre l'application dans Microsoft Edge et rejoue un parcours d'utilisateur : saisir, cliquer, vérifier ce qui s'affiche ; peut mesurer la couverture du code exécuté</td><td>${ids((t) => /Navigateur/.test(t.outil))}</td><td>${[...new Set(PLAN.filter((t) => /Navigateur/.test(t.outil)).map((t) => short(t.resp)))].join(", ")}</td></tr>
<tr><td><b>Module <code>request</code></b></td><td>Envoie des requêtes HTTP à l'API REST, sans interface, et vérifie le code de réponse, le contenu et le temps de réponse</td><td>${ids((t) => /request/.test(t.outil))}</td><td>${[...new Set(PLAN.filter((t) => /request/.test(t.outil)).map((t) => short(t.resp)))].join(", ")}</td></tr>
<tr><td><b>Émulation et projets</b></td><td>Simule un écran de smartphone (360 × 800) et rejoue les mêmes tests dans Edge et dans Firefox</td><td>${ids((t) => /smartphone|Projets/.test(t.outil))}</td><td>${[...new Set(PLAN.filter((t) => /smartphone|Projets/.test(t.outil)).map((t) => short(t.resp)))].join(", ")}</td></tr></table>
<h2>5.2 Interface graphique et rapports</h2>
<ul><li><b>UI Mode</b> (<code>npx playwright test --ui</code>) : application graphique qui affiche l'arborescence des tests, les lance d'un clic et montre pour chaque test la liste des actions, une chronologie avec des captures de la page avant et après chaque action, la console et les requêtes réseau.</li>
<li><b>Rapport HTML</b> (<code>npx playwright show-report</code>) : la liste des tests avec leur statut et leur durée, et pour un test en échec la capture d'écran et la trace de l'exécution.</li>
<li><b>Ligne de commande</b> (<code>npx playwright test</code>) : exécution de toute la suite, par exemple avant chaque version.</li></ul>
<h2>5.3 Configuration</h2>
<p>Le fichier <code>frontend/playwright.plan.config.js</code> configure Playwright pour le plan de test :</p>
${code(readFileSync(new URL("../../frontend/playwright.plan.config.js", import.meta.url), "utf8").split("\n").slice(5).join("\n"))}
<table><tr><th>Dossier</th><th>Contenu</th><th>Responsable</th></tr>
${[["fonctionnels", "Fonctionnel"], ["non-fonctionnels", "Non fonctionnel"], ["structurels", "Structurel"], ["changements", "Lié aux changements"], ["maintenance", "Maintenance"]].map(([d, f]) => `<tr><td><code>tests/plan/${d}/</code></td><td>${ids((t) => t.famille === f)}</td><td>${respOf(f)}</td></tr>`).join("")}</table>
<h2>5.4 Exemples de tests prévus</h2>
<h3>Test fonctionnel — TF-03 (navigateur, valeurs limites)</h3>
${code(`test("TF-03 : 41 participants pour une salle de 40 places sont refusés", async ({ page }) => {
  await connecter(page, PRESIDENT);
  await page.getByRole("link", { name: "Événements" }).click();
  await page.getByRole("button", { name: /nouvel événement/i }).click();
  await remplirEvenement(page, { salle: "Salle 40 places", participants: "41" });
  await page.getByRole("button", { name: "Créer" }).click();
  await expect(page.getByRole("alert")).toContainText("entre 0 et 40");
});`)}
<h3>Test non fonctionnel — TNF-01 (performance, module request)</h3>
${code(`test("TNF-01 : 95 % de 50 requêtes simultanées en moins de 500 ms", async ({ request }) => {
  const mesures = await Promise.all(Array.from({ length: 50 }, async () => {
    const debut = Date.now();
    const reponse = await request.get(API + "/clubs");
    expect(reponse.status()).toBe(200);
    return Date.now() - debut;
  }));
  mesures.sort((a, b) => a - b);
  expect(mesures[Math.ceil(0.95 * mesures.length) - 1]).toBeLessThan(500);
});`)}
<h3>Test structurel — TST-04 (chemins du filtre de sécurité, module request)</h3>
${code(`// Un test par chemin de TokenAuthenticationFilter
test("TST-04 : un jeton inconnu laisse la requête non authentifiée (401)", async ({ request }) => {
  const reponse = await request.post(API + "/rooms", {
    headers: { Authorization: "Bearer jeton-inconnu" },
    data: { name: "Salle test", capacity: 10, type: "SALLE" },
  });
  expect(reponse.status()).toBe(401);
});`)}
<h3>Test lié aux changements — TC-03 (régression)</h3>
${code(`# Après chaque correctif : rejouer tous les tests fonctionnels, sans les modifier
npx playwright test tests/fonctionnels --project=edge`)}
<h2>5.5 Limites assumées</h2>
<ul><li><b>Tests unitaires :</b> Playwright teste l'application à travers l'interface et l'API ; les composants isolés ne font pas partie de ce plan.</li>
<li><b>Couverture :</b> TST-05 mesure la couverture du code du frontend (navigateur Chromium/Edge) ; la couverture du backend est visée par la conception des tests TST-01 à TST-04, sans outil de mesure dédié.</li>
<li><b>Charge :</b> TNF-01 envoie 50 requêtes simultanées depuis un seul poste ; c'est une mesure de temps de réponse sous charge, plus légère qu'un outil de charge dédié.</li></ul>

<h2>5.6 Installation sur le poste</h2>
<p>Playwright est installé sur le poste de l'équipe (Windows 11 Pro) comme dépendance de développement du frontend. Les captures ci-dessous sont des captures réelles du poste.</p>
<table><tr><th>Étape</th><th>Commande</th><th>Rôle</th></tr>
<tr><td>1. Prérequis</td><td><code>node -v</code> · <code>npm -v</code></td><td>Vérifier Node.js (v24) et npm, nécessaires à Playwright</td></tr>
<tr><td>2. Installation</td><td><code>npm install --save-dev @playwright/test@1.65.0</code></td><td>Ajouter Playwright au projet (dossier <code>frontend</code>)</td></tr>
<tr><td>3. Navigateurs</td><td><code>npx playwright install firefox</code></td><td>Télécharger Firefox pour Playwright ; Microsoft Edge, déjà installé, est utilisé directement (<code>channel: "msedge"</code>)</td></tr>
<tr><td>4. Vérification</td><td><code>npx playwright --version</code> · <code>npx playwright install --list</code></td><td>Contrôler la version et les navigateurs installés</td></tr>
<tr><td>5. Configuration</td><td><code>playwright.plan.config.js</code> (§ 5.3)</td><td>Dossier des tests, URL de l'application, navigateurs, rapports</td></tr>
<tr><td>6. Tests du plan</td><td><code>node qa/plan-squelette.mjs</code></td><td>Créer les 25 tests du plan dans <code>tests/plan/</code>, déclarés « à écrire » (<code>test.fixme</code>)</td></tr></table>
${img("captures-outil/c1-installation.png", "Installation de Playwright et du navigateur Firefox, vérification de la version (capture du poste)")}

<h2>5.7 Environnement de test</h2>
<table><tr><th>Élément</th><th>Version / valeur</th><th>Rôle</th></tr>
<tr><td>Système d'exploitation</td><td>Windows 11 Pro</td><td>Poste de test</td></tr>
<tr><td>Node.js · npm</td><td>24.12.0 · 11.6.2</td><td>Exécution de Playwright et du frontend</td></tr>
<tr><td>Playwright (@playwright/test)</td><td>1.65.0</td><td>Outil de test</td></tr>
<tr><td>Microsoft Edge</td><td>157.0</td><td>Navigateur du projet <code>edge</code></td></tr>
<tr><td>Firefox (Playwright)</td><td>build 1572</td><td>Navigateur du projet <code>firefox</code></td></tr>
<tr><td>Java (OpenJDK)</td><td>17.0.18</td><td>Backend Spring Boot (port 9090)</td></tr>
<tr><td>Docker · MySQL</td><td>29.7.2 · MySQL 8.4 (conteneur)</td><td>Base de données de test (port 3306)</td></tr>
<tr><td>Vite</td><td>8</td><td>Frontend React (port 5173), lancé automatiquement par Playwright (<code>webServer</code>)</td></tr>
<tr><td>Visual Studio Code</td><td>1.145</td><td>Écriture des tests</td></tr></table>
${img("captures-outil/c2-environnement.png", "Environnement de test du poste : versions, navigateurs de Playwright, dossiers et configuration du plan")}

<h2>5.8 Les tests du plan dans Playwright (état au CR2)</h2>
<p>Playwright reconnaît les ${PLAN.length} tests du plan, dans les cinq dossiers, pour chacun des deux navigateurs (${PLAN.length * 2} exécutions prévues). Au moment du CR2, ils étaient déclarés « à écrire » (<code>test.fixme</code>) ; ils ont ensuite été écrits puis exécutés (chapitre 11).</p>
${img("captures-outil/c3-liste.png", "Liste des 25 tests du plan par Playwright (npx playwright test --list)")}
${img("captures-outil/c4-uimode.png", "Interface graphique de Playwright (UI Mode) : arborescence des tests du plan, par type")}
${img("captures-outil/c5-uimode-test.png", "UI Mode : fiche du test TST-01 — source, responsable et exigences en annotations, statut « Did not run »")}

<h1>6. Le plan de test dans l'outil de gestion</h1>
<p>Le plan de test est livré sous deux formes : ce document, et sa saisie dans l'outil de gestion des tests (GitHub), où il est consultable à l'adresse <code>github.com/azizrouissi19-code/enicar-club-management-qa/milestone/4</code>. Chacun des ${PLAN.length} tests y est une issue assignée à son responsable et rangée dans le jalon de la campagne.</p>
<table><tr><th>Élément GitHub</th><th>Contenu</th></tr>
<tr><td>Jalon</td><td>« CR2 — Plan de test » : regroupe les ${PLAN.length} tests de la campagne</td></tr>
<tr><td>Issues</td><td>${PLAN.length} issues : ${TYPES.map((y) => `5 <code>[${y.prefixe}-xx]</code>`).join(", ")}</td></tr>
<tr><td>Libellés</td><td>type : <code>type: fonctionnel</code>, <code>type: non fonctionnel</code>, <code>type: structurel</code>, <code>type: changements</code>, <code>type: maintenance</code> ; niveau : <code>niveau: intégration</code>, <code>niveau: système</code>, <code>niveau: acceptation</code> ; équipe : <code>équipe boîte noire</code>, <code>équipe boîte blanche</code> ; responsable : <code>responsable: …</code></td></tr>
<tr><td>Assignation</td><td>${TYPES.map((y) => `${y.titre.replace(/ \(.*\)/, "")} : ${respOf(y.famille)}`).join(" · ")}</td></tr>
<tr><td>Tableau Projects</td><td>Les ${PLAN.length} tests dans la colonne « À faire » au début de la campagne</td></tr></table>
${img("captures-outil/g1-jalon.png", "Le jalon « CR2 — Plan de test » dans GitHub : les 25 tests, avec leurs libellés de type, de niveau, d'équipe et de responsable")}
${img("captures-outil/g2-projects.png", "Le tableau GitHub Projects « CR2 — Plan de test » : les 25 tests dans la colonne Todo")}
<p class="note">Seuls les membres invités comme collaborateurs du dépôt peuvent être assignés à une issue. En attendant l'invitation des deux membres, le libellé <code>responsable: …</code> indique le responsable de chaque test.</p>
<h3>Exemple de fiche de test dans l'outil : issue [TST-01]</h3>
${code(`Titre : [TST-01] Décisions de ReservationController.createReservation
Libellés : type: structurel · niveau: intégration · équipe boîte blanche · responsable: Aziz Rouissi          Assignée à : ${SUIVI.chef}          Jalon : CR2 — Plan de test

| Niveau      | Technique                                          | Outil                        |
|-------------|----------------------------------------------------|------------------------------|
| Intégration | Couverture des décisions (boîte blanche)           | Playwright — module request  |

Décisions du code à couvrir (vraie et fausse au moins une fois) :
  type = ROOM ?   type = EQUIPMENT ?   ressource existante ?   déjà réservée à cette date ?
Vérifie : EF-09 (Réservation de ressources), ENF-02 (Sécurité et robustesse de l'API)
Résultat attendu : 200 PENDING ; 400 ressource inexistante ou type inconnu ; 409 double réservation.
Fichier : frontend/tests/plan/structurels/TST.spec.js`)}
${img("captures-outil/g3-issue-TST01.png", "La fiche du test TST-01 dans GitHub (issue #84)")}

<section class="part"><div class="k">PARTIE 3 — COMPLÉMENTS DU RAPPORT</div><div class="t">Besoins, architecture, conception et revue</div><ul><li>7. Spécification des besoins</li><li>8. Architecture</li><li>9. Conception</li><li>10. Revue formelle du rapport</li></ul></section>
<h1>7. Spécification des besoins</h1>
<p>Chaque exigence a un identifiant unique, repris dans les cas de test pour assurer la traçabilité. La criticité (critique, majeure, mineure) oriente l'effort de test.</p>
<h2>7.1 Exigences fonctionnelles</h2>
<table><tr><th>Réf.</th><th>Exigence</th><th>Description</th><th>Criticité</th></tr>
${EF.map((e) => `<tr><td>${e.id}</td><td>${esc(e.titre)}</td><td>${esc(e.desc)}</td><td>${e.crit}</td></tr>`).join("")}</table>
<h2>7.2 Exigences non fonctionnelles</h2>
<table><tr><th>Réf.</th><th>Exigence</th><th>Catégorie</th><th>Description (mesurable)</th><th>Criticité</th></tr>
${ENF.map((e) => `<tr><td>${e.id}</td><td>${esc(e.titre)}</td><td>${e.cat}</td><td>${esc(e.desc)}</td><td>${e.crit}</td></tr>`).join("")}</table>
<h2>7.3 Règles de gestion</h2>
<table><tr><th>Règle</th><th>Exigence</th></tr>
<tr><td>Seules les adresses se terminant par @enicar.tn peuvent s'inscrire ; mot de passe d'au moins 6 caractères</td><td>EF-02</td></tr>
<tr><td>Un nouvel inscrit reçoit toujours le rôle CLUB_MEMBER, quel que soit le rôle envoyé</td><td>EF-02</td></tr>
<tr><td>L'e-mail du président d'un nouveau club ne doit pas déjà exister</td><td>EF-05</td></tr>
<tr><td>Un événement a lieu dans une salle existante, à une date future, avec 0 à N participants (N = capacité de la salle)</td><td>EF-06</td></tr>
<tr><td>La capacité d'une salle est strictement positive</td><td>EF-07</td></tr>
<tr><td>Une ressource ne peut être réservée qu'une fois par date (hors réservations rejetées)</td><td>EF-09</td></tr>
<tr><td>Toute réservation commence à PENDING ; seule l'administration la passe à APPROVED ou REJECTED</td><td>EF-09</td></tr></table>

<h1>8. Architecture</h1>
<h2>8.1 Architecture générale</h2>
<p>La plateforme suit une architecture en trois couches. Le navigateur exécute une application React (SPA) qui appelle une API REST Spring Boot. L'API applique la sécurité et les règles métier, puis lit et écrit les données dans MySQL par Spring Data JPA.</p>
${img("conception/architecture.svg", "Architecture générale en trois couches", 50)}
<h2>8.2 Technologies</h2>
<table><tr><th>Couche</th><th>Technologies</th><th>Rôle</th></tr>
<tr><td>Présentation</td><td>React 19, Vite 8, React Router 7, Axios, Tailwind CSS</td><td>Pages, navigation, appels à l'API, affichage responsive</td></tr>
<tr><td>Métier</td><td>Java 17, Spring Boot 4, Spring Web MVC, Spring Security, Lombok</td><td>API REST, authentification, contrôle d'accès, règles métier</td></tr>
<tr><td>Données</td><td>Spring Data JPA, Hibernate 7, MySQL 8 (ou XAMPP)</td><td>Persistance, schéma généré par Hibernate</td></tr>
<tr><td>Outillage</td><td>Maven, npm, Docker, Git / GitHub</td><td>Construction, dépendances, base de données de test, versionnement</td></tr></table>
<h2>8.3 Architecture du backend</h2>
${code(`backend/src/main/java/com/example/backend/
├── BackendApplication.java        démarrage de Spring Boot
├── DataLoader.java                données initiales (admin, président, club IEEE, salle, équipements)
├── security/   SecurityConfig, TokenService, TokenAuthenticationFilter   authentification et règles d'accès
├── controller/ AuthController, ClubController, EventController,          points d'entrée REST
│               RoomController, EquipmentController, ReservationController
├── repository/ UserRepository, ClubRepository, EventRepository, …       accès aux données (Spring Data JPA)
├── model/      User, Club, Event, Room, Equipment, Reservation          entités JPA
├── dto/        ClubCreationRequest                                      données reçues à la création d'un club
└── web/        ApiError, ApiExceptionHandler                            erreurs renvoyées au client (400, 404, 409)`)}
<p>Chaque requête traverse le filtre de jetons, puis les règles d'accès de <code>SecurityConfig</code>, avant d'atteindre le contrôleur. Les contrôleurs vérifient les règles métier et renvoient des erreurs explicites (400, 404, 409) plutôt qu'une erreur serveur.</p>
<h2>8.4 Architecture du frontend</h2>
${code(`frontend/src/
├── main.jsx, App.jsx        démarrage et routes (React Router)
├── api/        axios.js (client HTTP, jeton), errors.js (messages d'erreur)
├── context/    AuthContext.jsx, useAuth.js     session de l'utilisateur
├── components/ Layout, Sidebar, ProtectedRoute, ErrorAlert
└── pages/      Login, Register, Dashboard, Clubs, Events, Rooms, Equipment,
                Reservations, Profile, Settings, Notifications`)}
<p><code>ProtectedRoute</code> redirige vers la page de connexion toute personne non connectée. Les pages affichent ou masquent les actions selon le rôle de l'utilisateur ; l'API applique de nouveau ces règles côté serveur.</p>
<h2>8.5 API REST</h2>
<table><tr><th>Méthode</th><th>Chemin</th><th>Description</th><th>Accès</th></tr>
${API.map(([m, p, d, a]) => `<tr><td><code>${m}</code></td><td><code>${p}</code></td><td>${d}</td><td>${a}</td></tr>`).join("")}</table>
<h2>8.6 Sécurité</h2>
<ul><li><b>Mots de passe :</b> hachés avec BCrypt ; le hash n'est jamais renvoyé par l'API.</li>
<li><b>Authentification :</b> à la connexion, le serveur délivre un jeton aléatoire de 256 bits ; le client l'envoie dans l'en-tête <code>Authorization: Bearer</code>, et le filtre le vérifie à chaque requête.</li>
<li><b>Autorisation :</b> règles par rôle dans <code>SecurityConfig</code> ; une requête sans jeton reçoit 401, une requête d'un rôle non autorisé reçoit 403.</li>
<li><b>CORS :</b> seule l'origine du frontend est autorisée (configurable).</li>
<li><b>Configuration :</b> identifiants de la base lus dans des variables d'environnement.</li></ul>
<h2>8.7 Déploiement</h2>
${img("conception/deploiement.svg", "Diagramme de déploiement (environnement de développement et de test)", 85)}

<h1>9. Conception</h1>
<h2>9.1 Diagramme de cas d'utilisation</h2>
${img("conception/casUtilisation.svg", "Diagramme de cas d'utilisation", 72)}
<h3>Description textuelle : « Réserver une salle ou un équipement »</h3>
<table><tr><th style="width:24%">Élément</th><th>Description</th></tr>
<tr><td>Acteur principal</td><td>Membre de club (le président hérite de ce cas)</td></tr>
<tr><td>Préconditions</td><td>Le membre est connecté ; la ressource existe</td></tr>
<tr><td>Scénario nominal</td><td>1. Le membre ouvre « Réservations » et clique sur « Nouvelle réservation ». 2. Il choisit le type (salle ou équipement), la ressource et la date. 3. Le système vérifie que la ressource existe et qu'elle est libre à cette date. 4. Le système enregistre la réservation avec le statut PENDING et l'affiche.</td></tr>
<tr><td>Scénarios alternatifs</td><td>3a. Ressource déjà réservée à cette date : message « Ressource déjà réservée », rien n'est enregistré. 3b. Ressource inexistante : message d'erreur.</td></tr>
<tr><td>Postcondition</td><td>Une réservation PENDING attend la décision de l'administration</td></tr>
<tr><td>Exigences</td><td>EF-09, EF-03</td></tr></table>
<h2>9.2 Diagramme de classes</h2>
${img("conception/classes.svg", "Diagramme de classes du domaine", 92)}
<p>Les associations sont portées par des identifiants : un club référence son président (<code>presidentId</code>) et ses membres (<code>members</code>) ; un événement référence son club et sa salle ; une réservation référence son club et la ressource réservée (<code>resourceType</code> + <code>resourceId</code>).</p>
<h2>9.3 Modèle de données</h2>
${img("conception/donnees.svg", "Modèle physique des données (MySQL)", 80)}
<h2>9.4 Diagrammes de séquence</h2>
${img("conception/sequenceConnexion.svg", "Diagramme de séquence : connexion", 100)}
${img("conception/sequenceReservation.svg", "Diagramme de séquence : réservation par un membre et approbation par l'administration", 100)}
<h2>9.5 Diagramme d'états : réservation</h2>
${img("conception/etatsReservation.svg", "Cycle de vie d'une réservation", 80)}

<h1>10. Revue formelle du rapport</h1>
<p>Le rapport (CR1, CR2 et compléments) est soumis à une <b>revue formelle</b> : une technique de test statique, sans exécuter le code, qui examine un document selon un processus défini, avec des rôles, une liste de contrôle et un compte rendu écrit.</p>
<h2>10.1 Revue informelle et revue formelle</h2>
<table><tr><th>Critère</th><th>Revue informelle</th><th>Revue formelle</th></tr>
<tr><td>Processus</td><td>Libre, sans étapes fixées</td><td>Étapes définies : planification, lancement, préparation, réunion, correction, suivi</td></tr>
<tr><td>Rôles</td><td>Un collègue relit</td><td>Auteur, modérateur, relecteurs, secrétaire</td></tr>
<tr><td>Support</td><td>Remarques orales</td><td>Liste de contrôle et fiche d'anomalies de revue</td></tr>
<tr><td>Résultat</td><td>Non tracé</td><td>Compte rendu écrit, décision (accepté, accepté avec corrections, à revoir)</td></tr></table>
<h2>10.2 Rôles</h2>
<table><tr><th>Rôle</th><th>Personne</th><th>Responsabilité</th></tr>
<tr><td>Auteur</td><td>${SUIVI.chef}</td><td>Présente le rapport et corrige les anomalies relevées</td></tr>
<tr><td>Modérateur</td><td>${SUIVI.encadrant} (encadrant)</td><td>Conduit la réunion, veille au respect du processus, décide de l'issue de la revue</td></tr>
<tr><td>Relecteurs</td><td>${SUIVI.equipe.filter((m) => m !== SUIVI.chef).join(", ")}</td><td>Examinent le rapport avant la réunion avec la liste de contrôle</td></tr>
<tr><td>Secrétaire</td><td>${SUIVI.equipe[1]}</td><td>Consigne les anomalies et les décisions dans la fiche de revue</td></tr></table>
<h2>10.3 Étapes</h2>
<table><tr><th>Étape</th><th>Activité</th></tr>
<tr><td>1. Planification</td><td>Choix du document (version du rapport), des rôles, des critères d'entrée et de la date</td></tr>
<tr><td>2. Lancement</td><td>Présentation des objectifs, de la liste de contrôle et du rapport aux relecteurs</td></tr>
<tr><td>3. Préparation individuelle</td><td>Chaque relecteur examine le rapport et note ses anomalies</td></tr>
<tr><td>4. Réunion de revue</td><td>Les anomalies sont discutées, classées par gravité et consignées</td></tr>
<tr><td>5. Correction</td><td>L'auteur corrige le rapport</td></tr>
<tr><td>6. Suivi</td><td>Le modérateur vérifie les corrections et clôt la revue</td></tr></table>
<h2>10.4 Liste de contrôle</h2>
<table><tr><th>N°</th><th>Point de contrôle</th></tr>
<tr><td>1</td><td>Chaque exigence a un identifiant unique et un critère vérifiable</td></tr>
<tr><td>2</td><td>Chaque exigence critique est vérifiée par au moins un test (matrice de traçabilité)</td></tr>
<tr><td>3</td><td>Chaque test a un résultat attendu précis, une technique, un niveau et un responsable</td></tr>
<tr><td>4</td><td>Les diagrammes de conception sont cohérents entre eux et avec l'API décrite</td></tr>
<tr><td>5</td><td>Les critères d'entrée et de sortie sont mesurables</td></tr>
<tr><td>6</td><td>Le vocabulaire est le même dans tout le rapport (noms des profils, des statuts, des tests)</td></tr></table>
<h2>10.5 Fiche d'anomalies de revue</h2>
<table><tr><th>N°</th><th>Section</th><th>Description de l'anomalie</th><th>Gravité</th><th>Relevée par</th><th>Statut</th></tr>
<tr><td>R-01</td><td></td><td></td><td></td><td></td><td></td></tr>
<tr><td>R-02</td><td></td><td></td><td></td><td></td><td></td></tr>
<tr><td>R-03</td><td></td><td></td><td></td><td></td><td></td></tr></table>
<p class="note">La fiche est remplie pendant la réunion de revue. Décision finale : ☐ accepté · ☐ accepté avec corrections · ☐ à revoir.</p>
<section class="part"><div class="k">PARTIE 4 — EXÉCUTION DU PLAN DE TEST (OBJECTIF 5)</div><div class="t">Exécution, résultats et anomalies</div><ul><li>11. Exécution du plan de test</li><li>12. Conclusion</li></ul></section>
<h1>11. Exécution du plan de test</h1>
<p>Le plan de test a été exécuté le ${ITERATIONS[0].date} sur le poste de l'équipe, avec Playwright 1.65 (Edge 157 et Firefox), le backend Spring Boot réel et la base MySQL 8.4 en conteneur. L'exécution combine des <b>techniques statiques</b> (sans exécuter le code) et <b>dynamiques</b> (en exécutant l'application), des <b>tests automatisés</b> et des <b>étapes manuelles</b>.</p>

<h2>11.1 Déroulement : quatre itérations</h2>
<table><tr><th>Itération</th><th>Version testée</th><th>Tests exécutés</th><th>Bilan</th></tr>
${ITERATIONS.map((i) => `<tr><td style="white-space:nowrap"><b>${i.n}</b></td><td>${i.version}</td><td>${esc(i.portee)}</td><td>${esc(i.bilan)}</td></tr>`).join("")}</table>
<table><tr><th>Version</th><th>Contenu</th></tr>
<tr><td>v1.0.2</td><td>Version de départ, testée à l'itération 1</td></tr>
<tr><td>v1.1.0</td><td>Corrections de ANO-20 (performance) et ANO-21 (contrôle d'accès)</td></tr>
<tr><td>v1.2.0</td><td>Évolution de maintenance : statut CANCELLED (objet du test TM-04)</td></tr>
<tr><td>v1.2.1</td><td>Correction de ANO-22 (adresse de l'API configurable) : version finale</td></tr></table>

<h2>11.2 Tests statiques</h2>
<p>Les techniques statiques examinent le code et les documents <b>sans exécuter l'application</b>. Elles ont été appliquées avant les tests dynamiques, sur la version v1.0.2.</p>
<table><tr><th>Technique</th><th>Outil</th><th>Objet examiné</th><th>Résultat</th></tr>
${STATIQUE.map((s) => `<tr><td>${esc(s.technique)}</td><td>${esc(s.outil)}</td><td>${esc(s.objet)}</td><td>${esc(s.resultat)}</td></tr>`).join("")}</table>
<p class="note">La revue de code a orienté les tests dynamiques : la condition manquante repérée dans <code>EventController</code> a été transformée en cas de test (TST-02), qui l'a confirmée en exécution.</p>

<h2>11.3 Tests manuels et tests automatisés</h2>
<table><tr><th>Mode</th><th>Ce qui a été fait</th><th>Tests</th></tr>
<tr><td><b>Automatisé</b></td><td>Les ${PLAN.length} tests sont des scripts Playwright, relancés à chaque itération par une seule commande ; les tests liés aux changements relancent eux-mêmes les autres tests</td><td>Tous</td></tr>
<tr><td><b>Manuel</b></td><td>Arrêt puis redémarrage du serveur par le testeur pendant que le test attend (le test compare les données avant et après)</td><td>TNF-05</td></tr>
<tr><td><b>Manuel</b></td><td>Préparation à la main des environnements modifiés : base MariaDB, copie du frontend mise à jour, conteneur Java 21, nouvelle configuration (procédure en annexe des résultats)</td><td>TM-01, TM-02, TM-03, TM-05</td></tr>
<tr><td><b>Manuel</b></td><td>Revue de code et revue formelle (techniques statiques)</td><td>§ 11.2</td></tr></table>
<p>Commandes d'exécution : <code>npx playwright test -c playwright.plan.config.js</code> (toute la suite), <code>--grep @TF</code> (un type de test), <code>--ui</code> (interface graphique).</p>
${img("captures-outil/e1-execution-terminal.png", "Exécution des tests fonctionnels dans Edge et Firefox : 10 réussis (capture du poste)")}

<h2>11.4 Résultats par test</h2>
<table class="res"><tr><th>Test</th><th>Résultat obtenu</th><th>Verdict</th><th>Itérations</th><th>Navigateurs</th><th>Mode</th></tr>
${PLAN.map((t) => { const r = RESULTATS[t.id]; return `<tr><td style="white-space:nowrap"><b>${t.id}</b><br><span style="color:#0e7c86;font-size:8pt">${short(t.resp)}</span></td><td>${esc(r.obtenu)}</td><td><span class="v ${r.verdict === "Réussi" ? "ok" : r.verdict === "Sans objet" ? "na" : "fix"}">${r.verdict}</span></td><td>${esc(r.it)}</td><td>${esc(r.nav)}</td><td>${esc(r.mode)}</td></tr>`; }).join("")}</table>

<h2>11.5 Synthèse</h2>
<div class="kpis">
<div><b>${PLAN.length - PLAN.filter((t) => RESULTATS[t.id].verdict === "Sans objet").length} / ${PLAN.length}</b><span>tests exécutés</span></div>
<div><b>${PLAN.filter((t) => RESULTATS[t.id].verdict === "Réussi").length}</b><span>réussis du premier coup</span></div>
<div><b>${PLAN.filter((t) => RESULTATS[t.id].verdict === "Réussi après correction").length}</b><span>réussis après correction d'une anomalie</span></div>
<div><b>${ANOMALIES.length}</b><span>anomalies détectées et corrigées</span></div>
</div>
<table><tr><th>Type de test</th><th>Équipe</th><th>Réussis</th><th>Réussis après correction</th><th>Sans objet</th><th>Anomalies trouvées</th></tr>
${TYPES.map((y) => { const l = PLAN.filter((t) => t.famille === y.famille), n = (v) => l.filter((t) => RESULTATS[t.id].verdict === v).length; return `<tr><td>${y.titre}</td><td>${y.equipe}</td><td>${n("Réussi")}</td><td>${n("Réussi après correction")}</td><td>${n("Sans objet")}</td><td>${l.map((t) => RESULTATS[t.id].anomalie).filter(Boolean).join(", ") || "—"}</td></tr>`; }).join("")}</table>
<p>Chaque type de test a joué son rôle : les tests <b>fonctionnels</b> n'ont trouvé aucun défaut visible par l'utilisateur ; le test <b>non fonctionnel</b> de performance a révélé une lenteur ; le test <b>structurel</b> a trouvé un défaut de contrôle d'accès invisible depuis l'interface ; un test de <b>maintenance</b> a trouvé un défaut de configuration ; les tests <b>liés aux changements</b> ont confirmé les corrections et vérifié l'absence de régression.</p>
<p class="note">Trois exécutions ont aussi échoué pour une raison extérieure à l'application, puis ont été corrigées et relancées : un sélecteur ambigu dans TNF-04 et TM-04 (défauts des scripts de test) et une préparation incomplète de l'environnement de TM-02 (origine CORS). Elles ne sont pas comptées comme des anomalies.</p>

<h2>11.6 Anomalies</h2>
<table><tr><th>Anomalie</th><th>Détectée par</th><th>Gravité</th><th>Description et cause</th><th>Correction</th><th>Confirmée par</th></tr>
${ANOMALIES.map((a) => `<tr><td style="white-space:nowrap"><b>${a.id}</b><br><span style="font-size:8pt">issue #${a.issue}</span></td><td>${a.test}</td><td>${a.gravite}</td><td><b>${esc(a.titre)}</b><br>${esc(a.cause)}</td><td>${esc(a.correction)} (${a.version})</td><td>${esc(a.confirmation)}</td></tr>`).join("")}</table>
<p>Chaque anomalie a suivi le cycle de vie défini au chapitre 3 : issue créée dans GitHub et liée au test et à l'exigence → correction dans un commit contenant « Fixes #n », qui ferme l'issue → test de confirmation → régression.</p>
${img("captures-outil/x4-anomalie-ANO21.png", "L'anomalie ANO-21 dans GitHub (issue #100), fermée par le commit de correction")}

<h2>11.7 Mesures</h2>
<h3>Performance (TNF-01) avant et après la correction de ANO-20</h3>
<table><tr><th>Mesure (50 requêtes simultanées)</th><th>v1.0.2</th><th>v1.1.0</th></tr>
<tr><td>Requêtes SQL pour GET /api/clubs (13 clubs)</td><td>14</td><td>2</td></tr>
<tr><td>Temps minimal</td><td>${PERF1.min} ms</td><td>${PERF2.min} ms</td></tr>
<tr><td>Temps moyen</td><td>${PERF1.moyenne} ms</td><td>${PERF2.moyenne} ms</td></tr>
<tr><td><b>95e centile (objectif &lt; 500 ms)</b></td><td><b>${PERF1.p95} ms ✗</b></td><td><b>${PERF2.p95} ms ✓</b></td></tr>
<tr><td>Erreurs</td><td>${PERF1.erreurs}</td><td>${PERF2.erreurs}</td></tr></table>
<h3>Couverture du code du frontend (TST-05)</h3>
<p>Couverture globale des instructions : <b>${COUV.global} %</b> (objectif 70 %). Fichiers sous 70 %, transmis par l'équipe boîte blanche à l'équipe boîte noire : ${COUV.non_couverts.map((f) => `<code>${f}</code>`).join(", ")}.</p>
<table><tr><th>Fichier</th><th>Couverture</th><th>Fichier</th><th>Couverture</th></tr>
${(() => { const l = COUV.fichiers; const m = Math.ceil(l.length / 2); return l.slice(0, m).map((a, i) => { const b = l[m + i]; return `<tr><td>${a.fichier}</td><td>${a.couverture} %</td><td>${b ? b.fichier : ""}</td><td>${b ? b.couverture + " %" : ""}</td></tr>`; }).join(""); })()}</table>

<h2>11.8 Captures de l'exécution</h2>
${img("captures-outil/e2-rapport-html.png", "Rapport HTML de Playwright : exécution finale de la suite sur la version v1.2.1 (24 réussis, 0 en échec, TC-01 sans objet)")}
<div class="duo">${img("../results/plan/captures/TF-03-1-41-participants-firefox.png", "TF-03 dans Firefox : 41 participants refusés")}${img("../results/plan/captures/TF-04-2-reservation-approuvee-edge.png", "TF-04 dans Edge : réservation approuvée")}</div>
<div class="duo">${img("../results/plan/captures/TNF-03-reservations-edge.png", "TNF-03 : affichage sur smartphone (360 × 800)", 46)}${img("../results/plan/captures/TM-04-reservation-annulee-edge.png", "TM-04 : réservation annulée (statut CANCELLED)")}</div>
${img("captures-outil/x1-jalon-termine.png", "Le jalon « CR2 — Plan de test » dans GitHub à la fin de la campagne : 28 issues fermées (25 tests et 3 anomalies), avec leur verdict")}
${img("captures-outil/x3-issue-TST02-resultat.png", "Résultat d'exécution enregistré dans la fiche du test TST-02 (issue #85)")}

<h2>11.9 Critères de sortie</h2>
<table><tr><th>Critère de sortie (§ 4.15)</th><th>Résultat</th><th>Atteint</th></tr>
<tr><td>100 % des tests exécutés</td><td>${PLAN.length - 1} tests exécutés ; TC-01 sans objet (aucune anomalie fonctionnelle à confirmer)</td><td>✓</td></tr>
<tr><td>Aucune anomalie critique ou majeure ouverte</td><td>3 anomalies (1 critique, 2 majeures), toutes corrigées et confirmées</td><td>✓</td></tr>
<tr><td>100 % des exigences critiques couvertes</td><td>${EXIGENCES.filter((e) => e.crit === "Critique").length} exigences critiques, toutes vérifiées par au moins un test réussi</td><td>✓</td></tr>
<tr><td>Couverture des instructions ≥ 70 %</td><td>${COUV.global} % (TST-05)</td><td>✓</td></tr>
<tr><td>95e centile du temps de réponse &lt; 500 ms</td><td>${PERF2.p95} ms après correction (TNF-01)</td><td>✓</td></tr></table>
<p><b>Verdict :</b> les critères de sortie sont atteints sur la version <b>v1.2.1</b>.</p>

<h1>12. Conclusion</h1>
<p>Nous avons choisi de tester la plateforme de gestion des clubs de l'ENICarthage et en avons exprimé les besoins sous forme de ${EXIGENCES.length} exigences vérifiables. GitHub nous a servi d'outil de gestion des tests : chaque exigence, chaque test et chaque anomalie y est une issue, et les liens entre eux assurent la traçabilité. Le plan de test prévoit ${PLAN.length} tests, 5 pour chacun des 5 types du cours, répartis entre une équipe boîte noire (${EQUIPES[0].membres.join(", ")}) et une équipe boîte blanche (${EQUIPES[1].membres.join(", ")}), tous exécutés avec un seul outil, Playwright.</p>
<p>L'exécution, en quatre itérations, a associé des techniques statiques (revue de code, ESLint, PMD, CPD, audit des dépendances) et dynamiques, des tests automatisés et des étapes manuelles. Elle a détecté <b>${ANOMALIES.length} anomalies</b> que les tests fonctionnels ne voyaient pas : une lenteur due à une requête SQL par club (test de performance), un contrôle d'accès oublié dans l'API (test structurel, boîte blanche) et une adresse d'API codée en dur (test de maintenance). Toutes ont été corrigées, confirmées par des tests de confirmation et suivies de tests de régression. La version finale v1.2.1 atteint tous les critères de sortie : couverture de ${COUV.global} %, temps de réponse au 95e centile de ${PERF2.p95} ms et aucune anomalie ouverte.</p>
<p>Ce travail montre l'intérêt de combiner les types de test : chaque type a trouvé ce que les autres ne pouvaient pas voir. Les limites restent les tests unitaires (hors de ce plan), une mesure de charge depuis un seul poste, et les exigences de criticité mineure non couvertes (équipements, profil et notifications).</p>
<h1>Annexe — Liens</h1>
<p>Tous les éléments cités dans ce rapport sont consultables en ligne (dépôt public).</p>
<table class="liens"><tr><th>Élément</th><th>Lien</th></tr><tr><td>Dépôt du projet (code, tests, résultats)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa">https://github.com/azizrouissi19-code/enicar-club-management-qa</a></td></tr><tr><td>Outil de gestion des tests : jalon « CR2 — Plan de test » (25 tests + 3 anomalies)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/milestone/4?closed=1">https://github.com/azizrouissi19-code/enicar-club-management-qa/milestone/4?closed=1</a></td></tr><tr><td>Tableau GitHub Projects du plan de test</td><td><a href="https://github.com/users/azizrouissi19-code/projects/2">https://github.com/users/azizrouissi19-code/projects/2</a></td></tr><tr><td>Exigences EF / ENF (issues #1 à #20)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/issues?q=is%3Aissue+label%3Aexigence">https://github.com/azizrouissi19-code/enicar-club-management-qa/issues?q=is%3Aissue+label%3Aexigence</a></td></tr><tr><td>Tests de l'équipe boîte noire</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/issues?q=is%3Aissue+milestone%3A%22CR2+%E2%80%94+Plan+de+test%22+label%3A%22%C3%A9quipe+bo%C3%AEte+noire%22">https://github.com/azizrouissi19-code/enicar-club-management-qa/issues?q=is%3Aissue+milestone%3A%22CR2+%E2%80%94+Plan+de+test%22+label%3A%22%C3%A9quipe+bo%C3%AEte+noire%22</a></td></tr><tr><td>Tests de l'équipe boîte blanche</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/issues?q=is%3Aissue+milestone%3A%22CR2+%E2%80%94+Plan+de+test%22+label%3A%22%C3%A9quipe+bo%C3%AEte+blanche%22">https://github.com/azizrouissi19-code/enicar-club-management-qa/issues?q=is%3Aissue+milestone%3A%22CR2+%E2%80%94+Plan+de+test%22+label%3A%22%C3%A9quipe+bo%C3%AEte+blanche%22</a></td></tr><tr><td>Anomalie ANO-20 (performance)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/issues/99">https://github.com/azizrouissi19-code/enicar-club-management-qa/issues/99</a></td></tr><tr><td>Anomalie ANO-21 (contrôle d'accès)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/issues/100">https://github.com/azizrouissi19-code/enicar-club-management-qa/issues/100</a></td></tr><tr><td>Anomalie ANO-22 (configuration)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/issues/101">https://github.com/azizrouissi19-code/enicar-club-management-qa/issues/101</a></td></tr><tr><td>Versions testées (v1.0.2 à v1.2.1)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/tags">https://github.com/azizrouissi19-code/enicar-club-management-qa/tags</a></td></tr><tr><td>Historique des corrections (commits)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/commits/main">https://github.com/azizrouissi19-code/enicar-club-management-qa/commits/main</a></td></tr><tr><td>Scripts des 25 tests Playwright</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/tree/main/frontend/tests/plan">https://github.com/azizrouissi19-code/enicar-club-management-qa/tree/main/frontend/tests/plan</a></td></tr><tr><td>Configuration Playwright</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/blob/main/frontend/playwright.plan.config.js">https://github.com/azizrouissi19-code/enicar-club-management-qa/blob/main/frontend/playwright.plan.config.js</a></td></tr><tr><td>Résultats d'exécution, mesures et captures</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/tree/main/qa/results/plan">https://github.com/azizrouissi19-code/enicar-club-management-qa/tree/main/qa/results/plan</a></td></tr><tr><td>Analyse statique (ESLint, PMD, CPD, npm audit)</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/tree/main/qa/results/plan/statique">https://github.com/azizrouissi19-code/enicar-club-management-qa/tree/main/qa/results/plan/statique</a></td></tr><tr><td>Tableau de suivi hebdomadaire de l'équipe</td><td><a href="https://azizrouissi19-code.github.io/enicar-club-management-qa/suivi/">https://azizrouissi19-code.github.io/enicar-club-management-qa/suivi/</a></td></tr><tr><td>Ce rapport (PDF) dans le dépôt</td><td><a href="https://github.com/azizrouissi19-code/enicar-club-management-qa/blob/main/qa/report/Rapport_Final_Atelier_Test_Logiciel_Clubs_ENICarthage.pdf">https://github.com/azizrouissi19-code/enicar-club-management-qa/blob/main/qa/report/Rapport_Final_Atelier_Test_Logiciel_Clubs_ENICarthage.pdf</a></td></tr></table>

</body></html>`;

writeFileSync(new URL("./Rapport_Final_Atelier_Test_Logiciel.html", import.meta.url), html);
console.log("figures:", fig, "| cas:", CAS.length, "| fonctionnels:", fonctionnels.length, "| non fonctionnels:", nonFonctionnels.length);
