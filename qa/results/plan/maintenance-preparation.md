# Tests de maintenance — préparation manuelle des environnements modifiés

Responsable : Mohamed Bouchahda (équipe boîte noire). Version testée : v1.2.0 (v1.1.0 + statut CANCELLED).
Chaque environnement est préparé à la main, puis le test Playwright correspondant vérifie la modification et
enchaîne une régression. Commande d'exécution : `npx playwright test -c playwright.plan.config.js --grep @TM`.

| Test | Modification | Préparation manuelle |
|---|---|---|
| TM-01 | Migration MySQL 8.4 → MariaDB 10.4 (base XAMPP) | `docker run -d --name tm01-mariadb -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 -p 3307:3306 mariadb:10.4` puis backend : `SERVER_PORT=9091 DB_URL="jdbc:mysql://localhost:3307/enicar_clubs?createDatabaseIfNotExist=true&serverTimezone=UTC" java -jar backend-0.0.1-SNAPSHOT.jar` |
| TM-02 | Mise à jour des dépendances du frontend | Copie du frontend dans `atelier-test/frontend-maj`, `npm ci`, puis `npm update` ; copie servie par `npx vite --port 5174` |
| TM-03 | Montée de version Java 17 → 21 | `docker run -d --name tm03-jdk21 -p 9092:9092 -v <jar>:/app/app.jar -e SERVER_PORT=9092 -e DB_URL="jdbc:mysql://host.docker.internal:3306/enicar_clubs?serverTimezone=UTC" eclipse-temurin:21-jre java -jar /app/app.jar` |
| TM-04 | Nouveau statut CANCELLED (annulation d'une réservation) | Modification du code (backend : statut CANCELLED, une réservation annulée libère la ressource ; frontend : bouton « Annuler » pour l'administration), version v1.2.0 |
| TM-05 | Changement de configuration par variables d'environnement | Backend : `SERVER_PORT=9093 CORS_ORIGINS=http://localhost:4000 java -jar …` ; frontend : `VITE_API_URL=http://localhost:9093/api npx vite --port 4000` |

**Correction de la préparation (itération 3)** : la copie de TM-02 tourne sur le port 5174, une origine refusée par la configuration CORS du backend principal (preflight 403). Le backend principal est relancé avec `CORS_ORIGINS=http://localhost:5173,http://localhost:5174`.
