# Contrôler l’import Excel

Le module `dist/js/import.js` lit les classeurs en mémoire. Les rapports de contrôle et les sources de l’école doivent rester hors du dépôt. Les exercices de recette utilisent des exemples fictifs fabriqués par `tests/import.test.cjs`.

## Préparer le classeur

1. Utiliser un fichier .xlsx ordinaire avec les résultats des formules déjà calculés. Indiquer l’échéance dans le nom de la feuille d’insertion, par exemple « Promo 2035 à 6 mois ». Les échéances reconnues sont 6, 12, 15 et 18 mois.
2. Préciser la promotion dans la colonne dédiée, à défaut dans le nom de la feuille ou du fichier. Pour la mobilité, indiquer l’année dans le nom du fichier si aucune colonne ne la donne.
3. Placer les intitulés dans l’une des quinze premières lignes lues. Conserver un seul intitulé par champ métier. Les lettres des colonnes sont restituées pour la vérification.
4. Dans l’application, choisir **Importer Excel**, examiner les feuilles retenues et celles ignorées. Dans **Mes données**, ouvrir le contrôle de chaque vague et vérifier les champs reconnus et les anomalies. Corriger le classeur de référence sur justificatif, puis le réimporter. Une correction effectuée dans la page reste temporaire.

## Critères d’acceptation de l’import

| Test | Traitement |
| --- | --- |
| T01 | Une enquête sans observation exploitable est refusée. Une annexe vide est signalée parmi les feuilles ignorées. Une situation hors liste avec réponse affirmative est signalée et exclue des réponses valides. La personne reste dans la population diplômée. |
| T02 | Le rapprochement repose sur les intitulés normalisés, y compris les questions de situation datées. Les précisions libres entre crochets « Autre » sont ignorées. |
| T03 | Plusieurs colonnes candidates pour un même champ interrompent l’import. Le message indique les colonnes et le champ dont il faut corriger la correspondance avant de réessayer. |
| T04 | Une répétition identique sur les champs reconnus de la même feuille est comptée une fois et explicitement signalée avec les deux numéros de ligne. Deux versions différentes ou présentes sur des feuilles concurrentes sont refusées. Aucune cellule source n’est modifiée. |
| T05 | La clé de contrôle comprend le type de base, la promotion, l’échéance et le code. Deux échéances sont deux observations distinctes. Les codes servent au contrôle temporaire. Aucun code individuel n’est conservé dans les objets de sortie. |

L’insertion exige un identifiant, une spécialité, un genre, une réponse et une situation. La colonne du type d’études devient nécessaire en présence de poursuites d’études, pour distinguer les thèses. La mobilité exige un identifiant, une filière, un genre, le champ diplômé et les durées de stage et d’études. Un identifiant vide sur une ligne de données empêche de garantir le dédoublonnage.

Une colonne facultative absente figure dans les alertes sur la ligne d’en-tête. Les valeurs de cette colonne demeurent absentes. Les mesures fondées sur une base vide doivent afficher N/D. Les indicateurs secondaires et les conventions de remplacement dépendent du moteur de calcul. Toute règle nouvelle exige donc de vérifier ses prérequis, en particulier pour un champ facultatif dont l’absence ne doit pas être interprétée comme un résultat nul.

## Type de volontariat

La question « Quel type de volontariat ? » concerne le poste actuel. Elle est distincte du type de volontariat du premier emploi. La situation déclarée reste prioritaire. Une contradiction entre le type et la situation est signalée sans reclasser la personne.

| Code `volunteer` | Déclaration |
| --- | --- |
| `international` | VIE, VIA ou mention explicite de volontariat international |
| `civil` | Volontariat civil ou service civique |
| `other` | Autre libellé renseigné, à contrôler |
| Chaîne vide | Type absent ou colonne indisponible |

Pour un décompte strictement international, vérifier simultanément `status === 'vie'` et `volunteer === 'international'`. La convention métier doit être validée par le service qualité.

## Évolution de la correspondance

La table `champs` et la constante `version` définissent la correspondance commune, résolue séparément dans chaque feuille. Chaque lot conserve `mappingVersion`, `columns` (lettres Excel), `unavailable` (champs facultatifs manquants), `issues` (contrôles), `duplicates` (paires de lignes) et `excluded` (compteur d’exclusions). Un nouvel intitulé nécessite une vérification métier, une mise à jour de la correspondance et de sa version puis un test fictif. La version d’import est distincte des versions de calcul.

Lancer `node --test tests/import.test.cjs` depuis la racine du dépôt. Vérifier également l’import des deux exemples intégrés après tout changement de correspondance. Ces contrôles techniques ne valent pas approbation par la cliente.
