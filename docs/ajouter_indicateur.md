# Ajouter un indicateur dans Trajectoires

L’écran **Administration** crée des indicateurs de travail pour le tableau de bord d’insertion. Le demandeur, la référence et la version figurent dans les définitions exportées avec les résultats du tableau de bord. Les formules des formulaires institutionnels restent indépendantes. Rattacher une règle à un champ officiel demande une validation métier et une modification explicite du modèle de restitution.

## Préparer la règle

Avec la cliente, préciser le demandeur, la question, l’enquête, la promotion, l’échéance réelle, les données requises et les filtres. Définir les inclusions, les exclusions, les cas sans réponse et le résultat manuel attendu. Prévoir un second contrôle par un membre du groupe et consigner à part la validation métier.

1. Sélectionner la promotion et l’enquête. Ouvrir **Administration**, puis **Nouvel indicateur** ou **Adapter** sous un des six exemples.
2. Saisir un nom et un demandeur. Indiquer la référence métier si elle existe. Deux demandeurs peuvent employer le même nom avec des calculs différents. L’identifiant technique reste stable tant que l’on modifie la même règle.
3. Choisir une échéance précise ou « Toutes ». À 6 mois, une règle réservée à 18 mois apparaît comme « Hors échéance » dans l’éditeur et disparaît du tableau de bord et de ses exports.
4. Choisir la population. Les restrictions de la base sont cumulatives. Pour un ratio calculé sur les contrats connus, imposer « Contrat actuel » et « renseigné » dans la base avant de compter les CDI.
5. Définir ce qu’il faut compter. Utiliser une condition d’égalité, une comparaison de durée ou un test de présence. Plusieurs critères peuvent être liés par ET ou OU. Un délai de zéro mois est une valeur. Une base vide donne N/D.
6. Comparer les effectifs de l’aperçu au calcul manuel. Vérifier la case **Afficher dans le tableau de bord** puis **Enregistrer la règle**. Contrôler les ventilations et les filtres dans les exports du tableau de bord.

Le moteur calcule des effectifs et des ratios de décomptes. Pour ajouter un nouveau champ métier, une moyenne ou une médiane à cet éditeur, l’équipe devra d’abord étendre le moteur.

## Démontrer FI014 sans modifier le moteur

Le fichier [exemples/FI014.json](../exemples/FI014.json) contient uniquement une définition de travail pour la CTI à 6 mois. Il ne contient aucun résultat ni aucune ligne source. Il sert à démontrer l’ajout d’un indicateur par configuration, indépendamment de la ligne déjà prévue dans le rapport CTI.

- Dans un onglet de test, sélectionner une enquête à 6 mois puis choisir **Administration** et **Importer un fichier JSON**. Sélectionner ce fichier et confirmer. L’import remplace toutes les règles de l’onglet. Si des travaux sont en cours, télécharger d’abord une archive interne ou utiliser un nouvel onglet.
- Pour apprendre à construire la même règle sans fichier, choisir **Nouvel indicateur**, nommer l’indicateur « Poursuite d’études », indiquer « CTI » comme demandeur et « FI014 » comme référence. Choisir « 6 mois », « Réponses valides », puis « Situation » → « est » → « Études hors thèse ».
- Pour tester la variante avec les thèses, sélectionner **Modifier**, puis **Ajouter un critère**. Choisir « Situation » → « est » → « En thèse » et **Au moins une condition (OU)**. Vérifier l’aperçu puis enregistrer. L’indicateur conserve son identifiant et change de version.
- Utiliser **Désactiver**, ouvrir **Historique** et vérifier que les deux définitions restent consultables. **Réactiver** crée une version supplémentaire.

Le scénario du [plan de recette](plan_recette.md) utilise six réponses fictives. Le jeu de démonstration général du site contient davantage de lignes. Pour reproduire exactement les six cas, exécuter le test ci-dessous depuis la racine du dépôt.

```sh
node --test tests/regles.test.cjs
```

| Contrôle sur les six cas du pilote | Résultat attendu |
| --- | --- |
| Activité, thèse, volontariat, recherche et autres études, plus une non-réponse | 5 réponses valides sur 6 |
| FI014 hors thèses, version 1 | 1 personne sur 5 |
| FI014 avec thèses, version 2 | 2 personnes sur 5 |
| Désactivation, version 3 | Aucun résultat actif, deux versions antérieures conservées |
| Même règle sur une enquête à 18 mois | Aucun résultat FI014 à 6 mois |

Le nombre de personnes est la mesure de référence du test. La part affichée utilise explicitement les cinq réponses valides. La règle hors thèses est une hypothèse à faire arbitrer par la cliente. Elle exige la situation et le type d’études, soit les champs L et O du fichier fourni, en plus de la réponse à l’enquête. L’éditeur utilise la situation normalisée à l’import. Une poursuite sans précision exploitable du type d’études doit être vérifiée.

## Versions et résultats antérieurs

Chaque enregistrement, désactivation ou réactivation crée une version. **Historique** affiche les définitions, les dates disponibles et les relevés. Quand une règle active est enregistrée avec une sélection compatible, son relevé contient la date, le périmètre, le total de lignes, le numérateur et la base utile. Les relevés précédents restent attachés à leur sélection initiale. Un changement de filtre recalcule la vue courante, sans réécrire les anciennes versions.

À l’import d’une définition seule, un nouveau relevé est calculé pour la version courante si l’enquête active correspond. Si une version active n’a jamais eu de relevé, l’éditeur tente de la mesurer sur la sélection courante avant de la modifier. La date du relevé permet de distinguer ce calcul de la date de création. Les versions antérieures sans relevé restent marquées comme telles.

| Action | Contenu et usage |
| --- | --- |
| **Télécharger les règles** | Définitions et versions, sans périmètre de résultat ni effectif. Examiner les libellés avant de partager le fichier. |
| **Archive avec résultats** | Définitions, versions et relevés agrégés disponibles. Réserver ce fichier aux personnes habilitées. Le conserver hors Git, même si aucune ligne individuelle n’y figure. |
| **Importer un fichier JSON** | Contrôle du format puis remplacement après confirmation. Les définitions de format 1 restent lisibles. Faute de précision, le demandeur initial est « Direction », applicable à toutes les échéances. Le format 2 distingue la version du fichier et la révision de chaque indicateur. |

Le prototype conserve ces données dans la session. Télécharger une archive avant de fermer ou d’actualiser l’onglet. Les petits groupes peuvent rester identifiables. Les fichiers JSON sont modifiables et ne constituent ni un journal serveur certifié ni une approbation par la cliente. Le contrôle des droits relève de l’hébergement et de l’authentification retenus par l’école.
