# Démonstration des accès par service

Le module local permet d'essayer les droits et le formulaire CTI avec trois comptes fictifs sur une même application. Il utilise Node.js 24 et SQLite en mémoire, sans installation de paquets. Les comptes sont générés au lancement. Les décisions de l'école sur les habilitations, le seuil et la conservation restent nécessaires avant toute mise en service.

## Lancer et arrêter

Depuis la racine du dépôt, exécuter la commande suivante.

```sh
node services/server.cjs
```

Ouvrir http://127.0.0.1:8787 dans un navigateur. Les trois mots de passe temporaires apparaissent dans le terminal. Garder cette fenêtre privée et choisir le compte correspondant dans le formulaire. Pour comparer les lecteurs côte à côte, ouvrir deux onglets puis se connecter séparément dans chacun.

| Compte affiché au démarrage | Périmètre fictif | Droits |
| --- | --- | --- |
| admin | Ensemble des voies | Consulter, importer une enquête d’insertion, régler le seuil, créer une version du formulaire et relire les exports antérieurs |
| etudes | FISE | Filtrer et télécharger uniquement les agrégats du service des études |
| apprentissage | FISA | Filtrer et télécharger uniquement les agrégats du service apprentissage |

Une connexion expire après une heure. Déconnexion révoque immédiatement la session. Une actualisation nécessite une nouvelle authentification. Arrêter le programme avec Ctrl+C efface les données, les archives et les mots de passe du serveur. Les copies volontairement téléchargées et le défilement du terminal restent à gérer sur le poste.

## Parcours lecteur

1. Choisir l’enquête, la spécialité et le genre. Le serveur fixe la voie autorisée à partir du compte. Une tentative de lecture d’une autre voie est refusée.
2. Repérer le lot, la promotion, l’horizon, le nombre de diplômés, les réponses valides et les exclusions. Dans chaque ligne, « Retenues » désigne les répondants satisfaisant le critère, « Base » les réponses utiles à ce calcul et « Exclues de la base » la population filtrée moins cette base. Les méthodes figurent dans le second tableau ou au début selon le modèle.
3. Choisir PDF ou Excel. Le serveur reprend le même résultat déjà masqué. Après un changement de source ou de modèle, un lecteur doit actualiser sa sélection pour réaliser un nouvel export.
4. Si « N/D » apparaît, la base est insuffisamment renseignée pour le calcul. Une absence de données n’est pas assimilée à un zéro.

## Parcours administrateur

- Ouvrir **Administration de la démonstration**. Le jeu initial est fictif. Pour les essais sur données autorisées, sélectionner un seul classeur Excel d’insertion compatible, puis remplacer la source. Seule la mémoire du processus local reçoit le fichier. Les lecteurs connectés pourront ensuite consulter les agrégats de leur voie. Pour examiner les erreurs détaillées, utiliser l’application autonome sur un poste habilité.
- L’import rejette un fichier incompatible ou plusieurs feuilles décrivant la même vague. Un échec conserve la sélection de données précédente. Un import valide crée un nouveau lot.
- Modifier l’ordre des méthodes et des résultats ou le seuil de 3 à 50, puis créer une version. L’historique permet de relire une restitution d’origine, y compris son lot, son modèle et ses masquages. Le retour à la démonstration crée un nouveau lot et conserve les archives précédentes, accessibles uniquement à l’administrateur. Pour effacer ces archives, arrêter le processus.
- Les règles de ce module reprennent le profil CTI « Selon les fiches » du moteur commun. L’éditeur d’indicateurs personnels et les autres formulaires restent dans l’application autonome. Ils ne modifient pas le référentiel utilisé ici.

## Comment fonctionne le masquage

Le seuil initial de 3 est fictif. Un groupe de 1 ou 2 est masqué, 3 satisfait le seuil. Pour chaque ligne, le serveur masque aussi les effectifs et taux liés à un petit numérateur ou dénominateur. Un faible nombre de lignes écartées entraîne un masquage complémentaire des bases concernées. Les calculs refusés ou masqués ne sont jamais recalculés dans le navigateur à partir des réponses individuelles. Le navigateur reçoit une représentation agrégée, également utilisée pour le PDF et le classeur.

Le prototype ne garantit pas la prévention d'une déduction par recoupement de plusieurs requêtes ou d’archives. L'école doit préciser les règles complémentaires de diffusion et valider les périmètres, notamment la correspondance FISE et FISA. Ce démonstrateur sur boucle locale ne fournit ni annuaire institutionnel, ni service réseau partagé, ni stockage de production. L’accès direct aux fichiers du poste et l’application autonome relèvent des droits du système d’exploitation.

## Reproduire les tests

```sh
node --test tests/services.test.cjs
```

Les tests démarrent un serveur éphémère limité à la boucle locale et simulent les requêtes des trois comptes. Ils vérifient les refus d’accès, les seuils, l’absence de données, l’historique des modèles, le retrait des droits d’export sur une ancienne version, la relecture du classeur et l’ouverture du PDF. Ils ne remplacent pas un essai d’ergonomie avec le personnel.
