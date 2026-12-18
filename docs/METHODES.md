# Règles de calcul et limites

## Sources et unité d’observation

La base d’insertion contient une ligne par diplômé et par vague. La même personne peut apparaître à 6 et à 18 mois. On analyse chaque vague séparément, sans additionner les promotions ni les deux délais. Les doublons d’identifiant dans une vague sont signalés avec distinction des doublons identiques et des observations en conflit. Une ligne de données sans identifiant bloque l’import. Une répétition identique sur les champs reconnus est signalée et comptée une seule fois. Un conflit exige une correction avant import.

La promotion vient de la colonne Promotion, à défaut du nom de la feuille ou du fichier. Le délai vient du nom de la feuille ou du fichier, par exemple « Promo 2021 à 18 mois ». Pour la mobilité, ajouter l’année au nom du classeur. Une sélection ne peut contenir deux sources concurrentes pour la même vague. Un nouvel import de la même vague remplace cette vague après confirmation.

Les fichiers Word Onisep et CDEFI, les deux extraits CTI et le recueil de 18 fiches fixent les libellés, champs et règles de référence. Les chiffres remplis dans ces exemples ne sont pas recopiés. Les rapports produits sont des documents préparatoires à relire avant déclaration.

## Principes communs

- La base du taux de réponse contient tous les diplômés de la sélection. Une réponse valide combine une réponse affirmative et une situation reconnue. Une non-réponse ne compte jamais comme une recherche d’emploi.
- Une réponse absente à une question conditionnelle retire seulement la ligne du calcul qui exige ce champ. Le zéro est conservé. Si la base est vide, le résultat est N/D.
- Une personne en thèse est comptée une seule fois dans les situations. Toutes les thèses, y compris les CIFRE sur CDI, sont incluses dans l’emploi conformément à la précision orale de la cliente. Cette précision élargit la liste écrite dans les fiches.
- L’onglet affiche les spécialités, les voies et le genre. H et M sont regroupés sous Hommes. Le genre non renseigné est conservé dans le total. La voie de l’insertion est déduite des libellés de formation et de spécialité. L’apprentissage et le libellé FISA sont réunis sous FISA. Ce regroupement doit être confirmé par la scolarité. Pour la mobilité, les valeurs FISEA et Cpro restent distinctes.
- Les lettres des colonnes sont des repères pour le classeur fourni. La lecture utilise les en-têtes, car les colonnes changent entre les vagues. Les intitulés réels reconnus sont consultables depuis « Mes données ».
- Les chiffres des PDF et des tableaux Excel reposent sur le même moteur de calcul. Excel contient des résultats numériques éditables. Les fichiers exportés ne sont pas des bases d’entrée. L’outil ne remplit pas automatiquement les portails des organismes.

## Tableau de bord de direction

| Mesure | Numérateur | Dénominateur |
| --- | --- | --- |
| Taux d’emploi | Activité professionnelle, volontariat ou doctorat | Réponses valides à la vague |
| Taux de réponse | Réponses valides | Diplômés après dédoublonnage |
| Part de CDI | Contrat actuel CDI | Activité professionnelle avec contrat actuel renseigné |
| Emplois à l’étranger | Pays étranger ou département 99, hors contradictions détectées | Emplois avec localisation exploitable |

Les secteurs du poste actuel proviennent du champ d’activité actuel. Les graphiques peuvent être masqués et la couleur est réglable. Les pourcentages sont arrondis à une décimale à l’affichage. La somme peut différer de 100 % à cause des arrondis.

## CTI

Le mode « Selon les fiches » est appliqué par défaut. Tous les volontariats sont inclus dans FI001 et FI002 à titre provisoire. Cette convention diffère du classement international strict de la CDEFI. Le bloc IX-D6 reproduit les références de l’extrait pour Informatique uniquement. Les voies sans observation restent indisponibles. Les références à au moins 12 mois sont calculées sur la vague disponible de 18 mois, identifiée comme telle. Le mode « Variante complétée » permet de voir les conséquences d’un changement de champs. Il reste exploratoire.

| Référence | Interprétation |
| --- | --- |
| FI001 / FI002 | En emploi, thèses et volontariat compris. |
| FI003 / FI004 | Personnes en emploi avec un délai de premier emploi renseigné et inférieur à deux mois. Base des délais renseignés en AB. La variante utilise BG si AB est absent et AA indique un premier poste. |
| FI005 | En recherche d’emploi à 6 mois. |
| FI006 | Cadres parmi les personnes en activité avec statut renseigné en AL. La variante lit le statut actuel. |
| FI007 / FI008 | CDI parmi les personnes en activité avec contrat renseigné en AH. La variante lit le contrat actuel. |
| FI009 / FI010 | Emplois localisés à l’étranger. À 6 mois les thèses localisées sont incluses. À plus d’un an la fiche vise les actifs et volontaires. |
| FI011 | Actifs localisés en France par le département ou le pays. Une ville seule est insuffisante. |
| FI012 / FI013 | Doctorants, quel que soit le contrat. |
| FI014 / FI015 | Poursuites d’études hors thèses suivant le formulaire, afin d’éviter leur double comptage. |
| FI016 | Études à l’étranger, en dessous de 4,5 mois, exactement 4,5 mois ou au-delà. |
| FI017 | Stages de durée positive. Les tranches sont moins de 3 mois, de 3 à moins de 6, 6 exactement et plus de 6. La borne 6 est isolée pour validation. |
| FI018 | Durée positive du double diplôme en K parmi les diplômés confirmés en F. Tranches inférieures à 9 mois, de 9 à moins de 18, puis 18 mois ou plus. Cette convention est à confirmer. |

La nationalité du contrat n’est pas identifiable avec certitude. Les effectifs cadres et CDI suivent la méthode des fiches sans certifier le champ « en France ou sous contrat français ». Le recueil et le formulaire ne traitent pas à l’identique les thèses et les poursuites d’études. Le lieu repose sur le pays et le département avec quelques contrôles de villes, sans géocodage exhaustif.

## CDEFI

Le rapport à 6 mois présente séparément la situation de la promotion sélectionnée et celle de la promotion précédente. Le formulaire demande un recul de 12 à 15 mois pour cette seconde promotion. L’outil retient une seule enquête, en privilégiant celle à 12 mois, puis celle à 15 mois. En leur absence, il présente la vague à 18 mois selon la convention de rapprochement demandée par la cliente. Les tableaux indiquent le délai réel et la première note rappelle de confirmer cette convention avant toute déclaration à 12-15 mois. Le même avertissement accompagne une consultation directe à 18 mois.

La vague de comparaison est choisie avant d’appliquer les mêmes filtres de spécialité, voie et genre. Si les filtres ne donnent aucune ligne ou si aucune vague n’est disponible, une note le signale. Les effectifs restent séparés. Les secteurs de la rubrique VII.2 portent uniquement sur la vague à 6 mois.

La création d’entreprise est isolée sur déclaration explicite. Le salariat est approché par les autres activités et les thèses. Les volontariats internationaux explicites sont isolés des autres volontariats à vérifier et la ventilation des bureaux d’études et du conseil reste à valider.

## Onisep

L’Onisep demande les filières FISE à 6 mois. Les codes FOR et AF des cinq spécialités documentées sont conservés. Le génie industriel reste sans code en l’absence de référence. Le lieu du poste actuel donne une approximation du lieu de la première embauche. La base transmise ne contient pas les salaires, le champ reste indisponible.

**Délai du premier emploi.** Toutes les réponses valides avec délai renseigné sont retenues, quelle que soit la situation actuelle. La mesure utilise le délai du premier emploi (AB), à défaut celui du poste actuel (BG) si ce poste est le premier. Les tranches sont moins de 1 mois, de 1 à 3 mois inclus, plus de 3 à 6 mois inclus, puis plus de 6 mois. Les écarts de base avec les formulaires historiques sont à examiner avec la cliente.

**Secteur.** Le rapprochement avec les chiffres du modèle suggère d’utiliser le secteur du poste actuel (BL pour 2021 à 6 mois), parmi les personnes en activité ou en volontariat ayant renseigné ce champ. Cette hypothèse reste à valider. Les réponses « Autre » sont conservées sans reclassement. Seules les modalités atteignant 5 % avant arrondi sont affichées.

## Points à valider avec la cliente

1. Confirmer quelles colonnes privilégier pour le délai, le statut et le contrat. Les questions relatives au premier poste ne sont pas systématiquement renseignées quand le poste actuel est le premier.
2. Expliquer l’écart entre les répondants de la base et la version du formulaire CDEFI. Vérifier le périmètre, la date d’extraction et les règles de retraitement.
3. Confirmer la voie des différents libellés d’informatique, les bornes de mobilité et la distinction entre la durée d’un double diplôme et sa validation effective.
4. Convenir des droits, de la durée de conservation et du seuil de masquage des petits effectifs avec l’école avant une éventuelle mise en service partagée. Aucune valeur seuil arbitraire n’est mise en production.

## Règles des vues de comparaison et de parcours

- B1 compare les deux promotions consécutives à délai et filtres constants. En pourcentage, l’écart est la différence des deux taux avant arrondi, en points de pourcentage. En nombre, c’est la différence des numérateurs. Une promotion absente ou une base vide rend l’écart indisponible.
- B2 conserve le même délai et les filtres de voie, genre et spécialité pour toutes les promotions. B3 sépare les groupes disposant de lignes, y compris les genres non renseignés. B4 calcule les quatre indicateurs d’A1 dans chaque spécialité. La teinte dépend du taux ou, en effectif, du maximum par colonne.
- C1 et C2 retiennent les personnes en emploi au sens d’A1 dont le délai du premier emploi est connu. Les personnes en recherche peuvent avoir un délai dans la base. Elles entrent dans la méthode Onisep, mais sortent de C1 et C2. Le seuil de deux mois est strict et le délai zéro est admis.
- C3 conserve les personnes en activité dont le contrat actuel est connu. La catégorie « Autres contrats » rassemble les contrats renseignés hors CDI et CDD. C4 classe les secteurs déclarés des personnes en activité ou volontariat. La part porte sur l’ensemble des réponses sectorielles utiles, y compris les secteurs non affichés. Les égalités sont départagées par ordre alphabétique.
- Le contrôle croisé compare chaque vague d’insertion à la mobilité de la même promotion. Les élèves sans réponse restent dans les effectifs. Les écarts sont affichés après import des deux bases. Les bases restent indépendantes.
