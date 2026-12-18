# Guide utilisateur de Trajectoires

Version de travail du 17 décembre 2026. Pour présenter le projet, commencer avec les données fictives. Les documents produits doivent être relus avant toute transmission.

## Choisir un mode

| Besoin | Lancement | Accès |
| --- | --- | --- |
| Préparer la réunion, examiner un classeur ou configurer une règle | Extraire tout le projet puis ouvrir [dist/index.html](../dist/index.html) dans un navigateur récent | **Mode autonome**. Les données restent dans l’onglet. Toutes les fonctions sont accessibles et les petits effectifs sont visibles. |
| Tester les droits d’un service et le masquage du formulaire CTI | Avec Node.js 24, lancer `node services/server.cjs` à la racine du projet. Ouvrir [le serveur local](http://127.0.0.1:8787). | **Mode services**. Utiliser les comptes de démonstration et les mots de passe temporaires affichés dans le terminal. |

Les deux modes sont indépendants. Les imports, les réglages et les modifications de l’un ne passent pas dans l’autre.

## Examiner une enquête en mode autonome

1. Cliquer sur **Importer Excel**. Pour un essai, télécharger un des exemples proposés puis le sélectionner. Pour un contrôle interne sur un poste habilité, choisir le classeur d’insertion, celui de mobilité ou les deux. L’outil accepte jusqu’à dix fichiers `.xlsx` de 25 Mo chacun.
2. Examiner les promotions, les échéances et les feuilles ignorées avant de cliquer sur **Utiliser ces données**. Le premier import remplace la démonstration. Un nouvel import remplace les vagues déjà présentes pour la même promotion et le même délai.
3. Dans **Mes données**, ouvrir **Contrôle** ou le lien **Consulter** de la feuille. Examiner les colonnes reconnues et les alertes. Quand **Corriger** est proposé, vérifier la valeur auprès du service puis choisir **Enregistrer**. Cette modification reste temporaire. Faire rectifier la source puis la réimporter pour reproduire le résultat. Voir les [contrôles Excel](import.md).
4. Dans **Tableau de bord**, choisir **Promotion**, **Enquête**, **Spécialité**, **Formation** et **Genre**. Cliquer sur l’icône de définition d’un chiffre clé pour connaître sa base. Basculer entre **%** et **Nombre**. Utiliser **Réinitialiser les filtres** en cas de sélection vide.
5. Pour la mobilité, ouvrir **Mobilité**. Si les deux bases sont présentes, **Mes données** compare également les effectifs par spécialité et par genre pour une même promotion. Ce contrôle ne rapproche aucune personne individuellement.

## Présenter le site et les quatre maquettes

Le site principal s’ouvre sur **Projection**, avec son bandeau bleu marine. Les quatre maquettes sont des pages indépendantes. Les onglets Synthèse, Comparaisons et Parcours restent des vues du même tableau de bord.

| Page | Usage |
| --- | --- |
| [Site principal](../dist/index.html) | Présenter les fonctions et tester les enquêtes. |
| [1. Trajectoires](../dist/Maquette_1_Trajectoires.html) | Menu latéral et accents turquoise. |
| [2. Campus](../dist/Maquette_2_Campus.html) | Navigation horizontale sur grand écran. |
| [3. Revue](../dist/Maquette_3_Revue.html) | Graphiques sur une colonne et titres en sérif. |
| [4. Analyse](../dist/Maquette_4_Analyse.html) | Cartes compactes et tableaux rapprochés. |

Ouvrir chaque fichier dans un onglet. Les cinq pages démarrent avec les mêmes données fictives. Chaque onglet garde ses propres filtres, choix et fichiers importés jusqu’au rechargement. Télécharger la fiche de choix avant de quitter chaque page. Le nom du fichier de notes indique la présentation utilisée.

Pour produire les HTML indépendants du réseau depuis la racine du dépôt, exécuter `python3 scripts/presentation.py exports/presentation`. Les fichiers produits incluent les données fictives. Les modèles institutionnels privés se chargent séparément.

## Composer et retrouver le tableau de bord

Comparer **A Synthèse**, **B Comparaisons** et **C Parcours** à filtres constants. Ajouter des blocs avec **+**, puis les ordonner avec les flèches dans **Ma sélection**. Dans **Personnaliser**, choisir les rubriques, les chiffres clés et l’unité, puis **Appliquer**. **Par défaut** rétablit les réglages initiaux.

Dans **Fiche de choix**, indiquer les blocs à garder, adapter ou écarter. Saisir les notes de réunion et cliquer sur **Télécharger mes choix (.txt)**. L’option **Adapter** consigne une demande de changement. Pour récupérer les blocs et leur ordre, reprendre le fragment fourni dans le fichier, par exemple `#M-A1-B3-C2`, à la fin de l’adresse du site à la place du fragment précédent. Rétablir manuellement les autres réglages et les filtres. Les données d’enquête et les notes restent absentes de l’adresse.

Dans **Administration**, utiliser **Nouvel indicateur** ou **Adapter**. Vérifier la population, l’échéance et l’aperçu puis **Enregistrer la règle**. Consulter le [guide des indicateurs](ajouter_indicateur.md) pour essayer FI014. Les règles personnelles complètent les tableaux de direction. Les formules institutionnelles restent distinctes.

## Exporter et quitter le mode autonome

- Ouvrir le tableau souhaité ou un formulaire **CTI**, **CDEFI** ou **Onisep**. Déplier les tableaux pour vérifier les bases et les avertissements. La CTI ouvre le mode **Selon les fiches**. La **Variante complétée** permet de comparer d’autres champs. Onisep impose la voie FISE à six mois. Consulter les [méthodes](METHODES.md).
- Les alertes à l’import précisent le champ ou la cellule concernés et la conséquence sur le calcul. La ligne reste disponible pour les autres indicateurs.
- Dans **Exporter**, cliquer sur **Charger les modèles** et sélectionner le fichier privé `Modeles_Polytech_2023.json` une fois par session. Ne pas publier ce fichier. Son empreinte est vérifiée avant lecture.
- **Exporter** propose les quatre modèles de la campagne 2023 sur le tableau de bord. Dans chaque rubrique, seul le PDF de cette rubrique est proposé. Les PDF suivent les périmètres des formulaires. Le classeur Excel suit les filtres. Vérifier les petits effectifs avant diffusion.
- Sauvegarder les règles via **Télécharger les règles** ou, en interne, **Archive avec résultats**. À la prochaine ouverture, **Importer un fichier JSON** remplace les règles de l’onglet après confirmation. Ce fichier ne restaure aucune base Excel.
- Après un import, **Mes données** puis **Vider la session** efface aussi les choix et les règles. Recharger la page ramène aux données fictives et perd les changements temporaires. La sélection des blocs peut subsister dans l’adresse. Les fichiers téléchargés restent sur le poste.

## Consulter le formulaire en mode services

1. Choisir **Service des études · FISE** ou **Service apprentissage · FISA**, puis **Se connecter**. La formation du lecteur est imposée.
2. Choisir l’enquête, la spécialité et le genre, puis **Actualiser**. Vérifier le lot, la version du modèle et la base utile. **N/D** indique une donnée indisponible. **Masqué** signale une restriction de diffusion. Aucun des deux ne signifie zéro.
3. Cliquer sur **Exporter en PDF** ou **Excel** puis sur **Déconnexion**. Si la source ou le modèle change, actualiser la sélection avant de réexporter.

Le compte **Administration** peut remplacer le classeur d’insertion, modifier le seuil fictif et l’ordre du formulaire, puis consulter l’historique. Arrêter le serveur avec `Ctrl+C` efface les données et archives en mémoire. Voir le [guide des accès](services.md).

Avant un usage partagé, l’école doit préciser, pour chaque service, les populations accessibles, les modèles autorisés, les règles de diffusion, le circuit de validation, le support et la durée de conservation.
