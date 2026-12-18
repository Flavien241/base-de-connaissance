# Préparation des formulaires

Au 17 décembre, l’extrait CTI de la campagne 2023 sert de gabarit provisoire. La liste approuvée des rubriques obligatoires, des formations et des périodes reste nécessaire avant de déclarer le premier formulaire complet.

## CTI · Extrait IX-D6 Informatique

Le formulaire porte sur deux promotions. Sélectionner la promotion récente à six mois, puis la précédente à dix-huit mois. Chaque rapport garde la promotion, l’horizon et les filtres choisis. Le préfixe de champ est **IX-D6-**. Les suffixes sont ceux de l’extrait, y compris ses sauts de numérotation. Les références ne sont pas extrapolées aux autres spécialités.

| Mesure | Fiche | Étudiant | Apprenti | Formation continue |
| --- | --- | --- | --- | --- |
| Emploi à six mois | FI001 | 1 | 20 | 39 |
| Délai inférieur à deux mois | FI003 | 2 | 21 | 40 |
| Recherche | FI005 | 3 | 22 | 41 |
| Statut cadre hors thèses | FI006 | 4 | 23 | 42 |
| CDI | FI007 | 5 | 24 | 43 |
| Étranger | FI009 | 6 | 25 | 44 |
| Thèse | FI012 | 8 | 27 | 46 |
| Études hors thèse | FI014 | 10 | 29 | 48 |
| Emploi à dix-huit mois | FI002 | 11 | 30 | 49 |
| Délai inférieur à deux mois | FI004 | 12 | 31 | 50 |
| CDI | FI008 | 13 | 32 | 51 |
| France | FI011 | 14 | 33 | 52 |
| Étranger | FI010 | 15 | 34 | 53 |
| Thèse | FI013 | 17 | 36 | 55 |
| Études hors thèse | FI015 | 19 | 38 | 57 |

Les lignes sont construites pour les voies présentes dans la sélection. Une voie absente ne permet aucune conclusion sur son effectif réel. Le logiciel distingue le nombre de personnes répondant au critère et la base utile, avec ventilation H/F activée par défaut. La trace précise les champs, l’enquête, la version et les exclusions. La qualification des contrats français reste indisponible. Pour les règles précises, consulter les [méthodes](METHODES.md).

## Autres restitutions

- **CDEFI** — Situation de chaque promotion, secteur de la dernière promotion et effectifs utiles. La vague longue est indiquée comme rapprochement lorsqu’elle dépasse les 12–15 mois demandés. La nature du volontariat doit être explicite pour figurer dans le total international. Vérifier le classement des indépendants et du conseil.
- **Onisep** — Formation initiale sous statut étudiant, à six mois. Contrôler les codes de formation disponibles, les bases des délais, les secteurs et le lieu de première embauche. Les salaires absents ne sont pas repris du modèle.
- **Mobilité** — FI016 à FI018 restent une extension, avec des tranches provisoires et des bases propres à chaque durée.

## Avant diffusion

Comparer à périmètre et enquête identiques. Vérifier les champs N/D et les petits effectifs, relire les avertissements puis faire approuver la restitution. Les rapports locaux PDF et Excel sont des supports de travail. Le serveur de démonstration archive temporairement les versions de son modèle CTI et leurs résultats. Conserver les preuves autorisées hors de Git. Voir le [bilan des tests](recette_2026-12-17.md).

## Modèles utilisés pour les exports du site

Les deux extraits CTI conservent les pages et les intitulés des PDF fournis. Les cases de résultat sont remplies après suppression des réponses historiques. La CDEFI et l’Onisep sont issus de conversions des documents Word reçus. Les deux dernières pages CDEFI comportent des tableaux en image. Les textes Onisep s’adaptent à la place disponible. Le contrôle final exige les PDF de référence de ces deux organismes.

- Insertion CTI, Informatique uniquement. Les deux vagues sont réunies dans un document selon les fiches. Le pays du contrat reste à confirmer pour les CDI et les cadres.
- Mobilité CTI, Mathématiques appliquées FISE uniquement. Aucune réaffectation des stages de six mois. Les pays non fournis restent vides.
- CDEFI, emploi à six mois et comparaison strictement à 12 ou 15 mois. La base ne distingue pas les embauches avant diplôme des délais de zéro mois. Les CDI sont une approximation des CDI de droit français. Les autres secteurs regroupent les libellés sans correspondance directe, dont le conseil.
- Onisep, cinq blocs présents dans le modèle. Vérifier les approximations sur le lieu et les secteurs du premier emploi. Aucun salaire n’est inventé.

Les maquettes ne modifient jamais les formulaires. Le script de synthèse interne et ses rapports filtrés sont distincts des formulaires du site.
