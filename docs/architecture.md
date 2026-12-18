# Conception technique

État du 17 décembre 2026. Le cadrage de novembre prévoyait une chaîne d’import, un moteur configurable, des formulaires et des droits par service. Le prototype sépare l’analyse locale des classeurs et l’essai des habilitations. Le choix de JavaScript permet de partager les calculs entre le navigateur, les traitements par lots et le serveur de démonstration.

## Mode autonome

Ouvrir [dist/index.html](../dist/index.html) avec son arborescence complète. Le navigateur charge les ressources locales, y compris les exemples fictifs, les polices et les bibliothèques. Les licences associées se trouvent dans [dist/vendor](../dist/vendor) et [dist/fonts](../dist/fonts). Aucun serveur de calcul ni installation de paquets n’est nécessaire.

| Module dans `dist/js` | Responsabilité |
| --- | --- |
| `classeur.js` et `import.js` | Lire Excel, reconnaître les en-têtes, contrôler les doublons et produire les observations normalisées et les alertes par feuille. |
| `indicateurs.js` | Sélectionner la population et calculer les indicateurs selon les réponses utiles et le demandeur. |
| `regles.js` | Créer, versionner et désactiver les règles personnalisées du tableau de bord. |
| `vues.js` et `atelier.js` | Composer les blocs de direction, mémoriser leur ordre dans l’adresse et produire le relevé de choix. |
| `rapports.js` et `pdf.js` | Préparer les tableaux et les métadonnées des restitutions, puis générer le classeur modifiable et le PDF. |
| `app.js` | Coordonner la session, les filtres, les corrections temporaires et les téléchargements. |

Chaque enquête correspond à une promotion et une échéance réelle. Le contrôle utilise le code individuel pendant la lecture. Les objets de résultat ne conservent pas ce code. Plusieurs colonnes candidates pour un même champ bloquent la lecture. Les champs facultatifs absents sont signalés. Voir les [contrôles Excel](import.md). Les bases d’insertion et de mobilité restent séparées. La comparaison par spécialité et par genre porte sur des agrégats. Une jointure individuelle exigerait une clé autorisée et vérifiée.

Les règles personnalisées utilisent une population, des conditions sur la base et des critères combinés par ET ou OU pour le numérateur. L’éditeur calcule des effectifs et des ratios sans exécuter de code saisi. Le [cas FI014](ajouter_indicateur.md) illustre la configuration sans modification du moteur. Les formulaires institutionnels suivent leurs [méthodes propres](METHODES.md). Le rapprochement des rubriques de l’extrait CTI 2023 reste provisoire.

La session garde les observations, les corrections et les réglages en mémoire. Le fragment de l’adresse conserve la vue et les codes des blocs ordonnés. Le relevé texte documente les décisions et les notes. Un fichier JSON restaure les règles et leurs versions, avec les relevés agrégés si l’archive interne a été choisie. Le mode autonome expose les résultats sans masquage à toute personne disposant de la session.

## Serveur local de démonstration

Avec Node.js 24, lancer `node services/server.cjs` depuis la racine. Le service HTTP écoute uniquement sur `127.0.0.1`, par défaut sur le port 8787. Le client de [services](../services) sert à tester le formulaire CTI et les restrictions d’accès. Les imports de mobilité et les règles personnelles restent propres au mode autonome.

1. Le serveur crée trois comptes temporaires, puis charge les enquêtes fictives. L’administrateur peut remplacer le lot par un classeur d’insertion. Les observations nécessaires restent en mémoire dans le processus.
2. À chaque consultation, le serveur contrôle le périmètre, calcule le formulaire CTI et masque les petits effectifs avant transmission. Le navigateur du lecteur ne reçoit que des agrégats et leur trace. Le seuil initial de 3 sert à la recette.
3. SQLite en mémoire conserve les références des lots, les versions du modèle, les résultats agrégés de chaque consultation et les événements d’export. Le PDF et le classeur reprennent le résultat enregistré. Le serveur vérifie les droits à l’export et impose au lecteur une nouvelle consultation après changement de lot ou de modèle.
4. L’arrêt du processus efface la base et les sessions. Les fichiers téléchargés dépendent des règles du poste. Voir les [limites du masquage et des accès](services.md).

## Modèle logique de référence

Le tableau du cadrage initial décrit la cible fonctionnelle. Seuls les objets précisés ci-dessus disposent d’un historique dans le prototype.

| Entité | Attributs principaux |
|---|---|
| Import | identifiant, format, source, date, rapport de contrôles |
| Population et promotion | identité du périmètre, promotion, critères d’appartenance |
| Enquête | campagne, date d’observation, horizon réel, population ciblée |
| Observation | identifiant source, import, population, enquête, variables utiles |
| Demandeur | identité, référentiel, format demandé |
| Définition d’indicateur | identifiant métier, intitulé, demandeur, actif/inactif |
| Version de règle | version, population, critères, champs requis, paramètres, date |
| Résultat | import, version, filtres, effectif, dénominateur éventuel, date |
| Formulaire et modèle | demandeur, version du document, champs et correspondances de résultats |
| Génération | modèle, résultats associés, date, format d’export et contrôles |
| Compte et habilitation | identifiant, rôle, services autorisés, statut actif |

## Reprise et évolutions

Exécuter `node --test` depuis la racine pour contrôler les modules sur des jeux fictifs. L’utilitaire `node scripts/rapports.cjs --help` décrit la génération locale de rapports par lots, sans le masquage du serveur. Garder les sources, les rapports internes et les secrets hors du dépôt public.

Avant un déploiement partagé, convenir avec l’école de l’hébergement, des habilitations, des règles de diffusion et de la prévention des recoupements entre requêtes. Prévoir la gestion des comptes, la conservation, la suppression, la journalisation durable et un essai de restauration. Le démonstrateur local ne fournit pas ces garanties. Aucun transfert des bases vers un stockage partagé ne découle de cet essai.
