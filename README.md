# Base de connaissance · Trajectoires

**Polytech Lyon · Projet tutoré 2026–2027 · Prototype de recette du 17 décembre 2026**

Trajectoires lit les enquêtes Excel de l’école, calcule des indicateurs par promotion et prépare les tableaux des demandeurs. Le premier lot porte sur l’insertion. La CTI est le gabarit de travail. Les vues CDEFI, Onisep et mobilité complètent la démonstration. La réussite étudiante reste hors du prototype.

## Essayer en trois minutes

1. Télécharger puis extraire le projet. Ouvrir [dist/index.html](dist/index.html) dans Chrome, Edge ou Firefox récent. L’application fonctionne hors ligne avec des classeurs fictifs.
2. Comparer **A Synthèse**, **B Comparaisons** et **C Parcours**. Choisir la même promotion, la même enquête et la même voie. Cliquer sur **+** dans A1, B3 et C2, puis ouvrir **Ma sélection** et déplacer les blocs.
3. Depuis **CTI**, examiner le nombre de réponses utiles, les bases par genre et la trace. Télécharger un PDF et un classeur modifiable. Depuis **Administration**, essayer [FI014 par configuration](docs/ajouter_indicateur.md).
4. Pour une séance de choix, utiliser la [fiche à remplir](dist/Choix_tableaux_de_bord.pdf) et le [déroulé de l’atelier](docs/ATELIER.md). Pour reprendre les vraies enquêtes sur un poste autorisé, suivre le [guide utilisateur](docs/guide_utilisateur.md).

**Confidentialité.** Le mode autonome est destiné à une personne habilitée et affiche les petits effectifs. Les données restent en mémoire dans l’onglet. Recharger efface les enquêtes et les corrections temporaires. Les fichiers téléchargés restent sur le poste. Le dépôt public exclut les sources de l’école, les enregistrements, les résultats internes et les secrets.

## Tester les droits et les calculs

Avec Node.js 24, depuis la racine du dépôt, ces commandes fonctionnent sans installation de paquets JavaScript.

```sh
node --test
node services/server.cjs
```

Le [mode services](docs/services.md) démarre sur [127.0.0.1:8787](http://127.0.0.1:8787). Le terminal fournit les trois comptes temporaires. Ce module distinct teste les permissions et le masquage de la CTI avec un administrateur et deux lecteurs fictifs. L’arrêt du serveur efface sa base en mémoire.

Le [bilan des 24 scénarios](docs/recette_2026-12-17.md) explique comment reproduire les tests privés et les exports par lots. Les 47 tests publics et les deux tests complémentaires sur les classeurs de l’école ont réussi. **Restent à valider** les règles de calcul, les champs obligatoires, les écarts de campagne, les conditions de diffusion et l’essai avec le personnel.

## Repères pour reprendre le code

| Lot | Entrées principales | Guide |
| --- | --- | --- |
| 3 · Site et tableau de bord | `dist/js/app.js`, `atelier.js`, `vues.js`, `regles.js` | [Parcours](docs/parcours_utilisateurs.md) |
| 4 · Excel vers le site | `dist/js/classeur.js`, `import.js`, `indicateurs.js` | [Import](docs/import.md) et [méthodes](docs/METHODES.md) |
| 5 · PDF et Excel | `dist/js/rapports.js`, `pdf.js`, `scripts/rapports.cjs` | [Formulaires](docs/formulaires.md) |
| Recette et accès | `tests/`, `scripts/controle_sources.py`, `services/` | [Architecture](docs/architecture.md) et [démonstration](docs/DEMO.md) |

## Équipe

Répartition initiale du 6 novembre. Pour la version de décembre, Flavien reprend les lots 3, 4 et 5. Les contributions individuelles sont à documenter à partir des travaux effectivement réalisés et relus.

| Membre | Responsabilité |
|---|---|
| Flavien BONTEMPS | Chef de projet : cadrage, comptes rendus, planning, suivi APC ; hébergement et procédure de démonstration avec Ahdi |
| Ahdi BENMAOUIA | Architecture, import et contrôles, comptes et droits par service ; intégration |
| Abderrahim BEN MOHA | Modèle de données, correspondances, développement du moteur configurable ; calcul manuel des valeurs attendues |
| Louka PESIC | Maquettes et développement de la consultation, des filtres, de la génération et de l’export du formulaire |
| Rayen BENAMMAR | Données fictives, tests automatisés, exécution et suivi des écarts, guides |

## Documents

- [Cahier des charges partagé, version du 6 novembre](https://docs.google.com/document/d/1oyuepsKSqtQUYQNIi3GD1bW9C46xIw8h7-YmlZXqtaA/edit).
- [Cadrage](docs/cadrage.md) et [planning](docs/planning.md).
- [Catalogue des indicateurs](docs/catalogue_indicateurs.md), [dictionnaire](docs/dictionnaire_initial.md) et [points sur les fichiers](docs/audit_sources.md).
- [Conception technique](docs/architecture.md), [parcours utilisateurs](docs/parcours_utilisateurs.md) et [formulaires](docs/formulaires.md).
- [Tests prévus](docs/plan_recette.md), [guide utilisateur](docs/guide_utilisateur.md) et [ajout d’un indicateur](docs/ajouter_indicateur.md).
- [Décisions](docs/decisions.md) et [contributions](CONTRIBUTING.md).

Le [tableau Trello](https://trello.com/b/N3q0qeqB) suit les actions et la relecture. La soutenance est prévue le **4 février 2027**. Les grilles personnelles restent privées. Les licences de sax-js, pdf-lib, Lucide et DM Sans accompagnent les composants dans [dist/vendor](dist/vendor) et [dist/fonts](dist/fonts).
