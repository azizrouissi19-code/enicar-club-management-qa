// Résultats de l'exécution du plan de test (objectif 5), par test : source unique pour GitHub et le rapport.
// Les verdicts sont tirés des fichiers de résultats Playwright de qa/results/plan (itérations 1 à 4).
export const ITERATIONS = [
  { n: 1, date: "6 déc. 2026", version: "v1.0.2", portee: "Tests fonctionnels, non fonctionnels et structurels (Edge + Firefox)", fichier: "iteration1.json", bilan: "21 exécutions : 18 réussies, 3 en échec (TNF-01, TST-02 : anomalies ANO-20, ANO-21 ; TNF-04 : défaut du script de test, corrigé puis réussi)" },
  { n: 2, date: "6 déc. 2026", version: "v1.1.0", portee: "Tests liés aux changements : confirmation et régression", fichier: "iteration2.json", bilan: "TC-02 à TC-05 réussis (32 tests relancés, tous réussis) ; TC-01 sans objet" },
  { n: 3, date: "6 déc. 2026", version: "v1.2.0", portee: "Tests de maintenance dans les environnements modifiés", fichier: "iteration3.json", bilan: "TM-01, TM-03 réussis ; TM-05 en échec (anomalie ANO-22) ; TM-02 (préparation CORS) et TM-04 (script) en échec, corrigés puis réussis" },
  { n: 4, date: "6 déc. 2026", version: "v1.2.1", portee: "Confirmation de ANO-22 (TM-05) et régression finale (TC)", fichier: "iteration4.json", bilan: "TM-05 réussi ; TC-02 à TC-05 réussis (32 tests relancés, tous réussis)" },
];

export const ANOMALIES = [
  { id: "ANO-20", issue: 99, test: "TNF-01", gravite: "Majeure", titre: "Temps de réponse : p95 de 626 ms sous 50 requêtes simultanées (une requête SQL par club)", cause: "Liste des membres (@ElementCollection) chargée club par club : 14 requêtes SQL pour 13 clubs", correction: "@BatchSize : 2 requêtes SQL ; p95 354,5 ms", version: "v1.1.0", confirmation: "TC-02" },
  { id: "ANO-21", issue: 100, test: "TST-02", gravite: "Critique", titre: "Un président peut créer et supprimer les événements d'un autre club", cause: "Aucune condition de createEvent / deleteEvent ne compare le président connecté au président du club (condition oubliée)", correction: "Contrôle du club : 403 pour un autre club", version: "v1.1.0", confirmation: "TC-02" },
  { id: "ANO-22", issue: 101, test: "TM-05", gravite: "Majeure", titre: "L'adresse de l'API est codée en dur dans le frontend : impossible de changer le port du backend", cause: "baseURL fixe dans frontend/src/api/axios.js", correction: "Adresse lue dans VITE_API_URL", version: "v1.2.1", confirmation: "TM-05 (itération 4)" },
];

// verdict final, résultat obtenu, itération(s), navigateurs, mode
export const RESULTATS = {
  "TF-01": { verdict: "Réussi", obtenu: "Connexion acceptée pour admin@enicar.tn ; « Email ou mot de passe incorrect » pour un mot de passe erroné et pour un e-mail inconnu", it: "1, régressions 2 et 4", nav: "Edge, Firefox", mode: "Automatisé" },
  "TF-02": { verdict: "Réussi", obtenu: "5 caractères et adresse @gmail.com refusés avec message ; 6 caractères et @enicar.tn acceptés, rôle CLUB_MEMBER", it: "1, régressions 2 et 4", nav: "Edge, Firefox", mode: "Automatisé" },
  "TF-03": { verdict: "Réussi", obtenu: "41 participants : message « entre 0 et 40 » ; 40 participants : événement créé, statut PENDING", it: "1, régressions 2 et 4", nav: "Edge, Firefox", mode: "Automatisé" },
  "TF-04": { verdict: "Réussi", obtenu: "Réservation PENDING puis APPROVED par l'administration ; seconde réservation de la même salle à la même date refusée", it: "1, régressions 2, 3 et 4", nav: "Edge, Firefox", mode: "Automatisé" },
  "TF-05": { verdict: "Réussi", obtenu: "Table de décision respectée pour les 3 profils × 4 actions (12 cas)", it: "1, régressions 2 et 4", nav: "Edge, Firefox", mode: "Automatisé" },
  "TNF-01": { verdict: "Réussi après correction", obtenu: "Itération 1 : p95 = 626 ms (> 500 ms) → ANO-20. Après correction (v1.1.0) : p95 = 354,5 ms, aucune erreur", it: "1 (échec), 2 et 4", nav: "API", mode: "Automatisé", anomalie: "ANO-20" },
  "TNF-02": { verdict: "Réussi", obtenu: "Aucun champ password, aucun hash BCrypt ni mot de passe en clair dans 4 réponses de l'API", it: "1, régressions 2, 3 et 4", nav: "API", mode: "Automatisé" },
  "TNF-03": { verdict: "Réussi", obtenu: "5 pages sans défilement horizontal à 360 px ; contenu ≥ 80 % de la largeur", it: "1, régressions 2 et 4", nav: "Edge, Firefox", mode: "Automatisé" },
  "TNF-04": { verdict: "Réussi", obtenu: "Résultats identiques dans Edge et Firefox (TF-03 et TF-05). 1re exécution en échec : défaut du script (sélecteur ambigu), corrigé", it: "1, régressions 2 et 4", nav: "Edge et Firefox", mode: "Automatisé" },
  "TNF-05": { verdict: "Réussi", obtenu: "Clubs, événements, salles et réservations identiques avant et après le redémarrage", it: "1", nav: "API", mode: "Manuel (arrêt et redémarrage du serveur par le testeur) + automatisé" },
  "TST-01": { verdict: "Réussi", obtenu: "11 cas : toutes les décisions prises vraies et fausses (200 PENDING, 400, 409)", it: "1, régressions 2, 3 et 4", nav: "API", mode: "Automatisé" },
  "TST-02": { verdict: "Réussi après correction", obtenu: "13 conditions conformes ; condition oubliée : un président crée un événement pour un autre club (200 au lieu de 403) → ANO-21. Après correction : 403", it: "1 (échec), 2 et 4", nav: "API", mode: "Automatisé", anomalie: "ANO-21" },
  "TST-03": { verdict: "Réussi", obtenu: "8 cas : 6 branches d'erreur → 400 ; chemin nominal : e-mail en minuscules, rôle forcé à CLUB_MEMBER", it: "1, régressions 2 et 4", nav: "API", mode: "Automatisé" },
  "TST-04": { verdict: "Réussi", obtenu: "8 cas : sans en-tête, « Basic », « bearer », jeton inconnu ou vide → 401 ; jeton valide → 200 ou 403 selon le rôle", it: "1, régressions 2, 3 et 4", nav: "API", mode: "Automatisé" },
  "TST-05": { verdict: "Réussi", obtenu: "Couverture des instructions du frontend : 81,1 % à l'itération 1, 81,5 % à l'exécution finale (objectif 70 %) ; 5 fichiers sous 70 % signalés", it: "1, régressions 2 et 4", nav: "Edge", mode: "Automatisé" },
  "TC-01": { verdict: "Sans objet", obtenu: "Aucun test fonctionnel en échec lors de l'itération 1 : aucune anomalie fonctionnelle à confirmer", it: "2 et 4", nav: "—", mode: "Automatisé" },
  "TC-02": { verdict: "Réussi", obtenu: "TNF-01 et TST-02, en échec en itération 1, réussis sur v1.1.0 : ANO-20 et ANO-21 confirmées corrigées", it: "2 et 4", nav: "Edge", mode: "Automatisé" },
  "TC-03": { verdict: "Réussi", obtenu: "TF-01 à TF-05 relancés : 5 / 5 réussis", it: "2 et 4", nav: "Edge", mode: "Automatisé" },
  "TC-04": { verdict: "Réussi", obtenu: "TST-01 à TST-04 et TNF-02 relancés : 5 / 5 réussis", it: "2 et 4", nav: "Edge", mode: "Automatisé" },
  "TC-05": { verdict: "Réussi", obtenu: "Suite complète relancée sur Edge et Firefox : 20 / 20 réussis", it: "2 et 4", nav: "Edge et Firefox", mode: "Automatisé" },
  "TM-01": { verdict: "Réussi", obtenu: "Application sur MariaDB 10.4.34 sans modification du code ; régression de l'API 5 / 5 ; données écrites dans MariaDB", it: "3", nav: "API", mode: "Préparation manuelle + automatisé" },
  "TM-02": { verdict: "Réussi", obtenu: "React 19.2.5 → 19.3.1, Vite 8.3.8 → 8.4.1, axios 1.21.1 → 1.22.0… ; TF-01 à TF-05 : 5 / 5. 1re exécution : préparation incomplète (CORS), corrigée", it: "3", nav: "Edge", mode: "Préparation manuelle + automatisé" },
  "TM-03": { verdict: "Réussi", obtenu: "Même jar exécuté par Java 21.0.13 ; régression de l'API 5 / 5", it: "3", nav: "API", mode: "Préparation manuelle + automatisé" },
  "TM-04": { verdict: "Réussi", obtenu: "APPROVED → CANCELLED ; la salle annulée est de nouveau réservable ; statut inconnu refusé ; bouton « Annuler » ; régression 2 / 2. 1re exécution : défaut du script, corrigé", it: "3", nav: "Edge + API", mode: "Automatisé" },
  "TM-05": { verdict: "Réussi après correction", obtenu: "Backend : port 9093 et CORS conformes. Frontend : appels toujours vers le port 9090 → ANO-22. Après correction (v1.2.1) : tous les appels vers le port 9093", it: "3 (échec), 4", nav: "Edge + API", mode: "Préparation manuelle + automatisé", anomalie: "ANO-22" },
};

export const STATIQUE = [
  { technique: "Revue de code (manuelle)", outil: "Lecture du code par l'équipe boîte blanche", objet: "AuthController, EventController, ReservationController, TokenAuthenticationFilter, Club", resultat: "Condition oubliée dans EventController (ANO-21, confirmée par TST-02) ; chargement N+1 des membres d'un club (cause de ANO-20)" },
  { technique: "Analyse statique (automatisée)", outil: "ESLint 9", objet: "Frontend (src) et tests (tests/plan) : 27 fichiers", resultat: "Code de l'application : 0 erreur. Code des tests : 10 erreurs (motif vide imposé par Playwright, variable process non déclarée, import inutilisé), corrigées : 0 erreur" },
  { technique: "Analyse statique (automatisée)", outil: "PMD (maven-pmd-plugin 3.26 : bonnes pratiques, erreurs, sécurité, conception)", objet: "Backend v1.0.2", resultat: "4 avertissements de priorité 3 : complexité cyclomatique de register (11) et createEvent (12), classe utilitaire, signature « throws Exception »" },
  { technique: "Détection de code dupliqué", outil: "CPD", objet: "Backend v1.0.2", resultat: "0 duplication" },
  { technique: "Audit des dépendances", outil: "npm audit", objet: "Dépendances du frontend", resultat: "Production : 0 vulnérabilité. Outils de développement : 20 (1 critique, 1 élevée, 18 moyennes)" },
  { technique: "Revue formelle (manuelle)", outil: "Liste de contrôle du chapitre 10", objet: "Rapport : exigences, plan de test, conception", resultat: "Préparée : rôles, étapes, liste de contrôle et fiche de revue (chapitre 10) ; réunion de revue à tenir avec l'encadrant (modérateur)" },
];
