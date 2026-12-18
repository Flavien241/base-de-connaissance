# Contribuer au projet

Chaque membre utilisera son compte GitHub et fera relire ses modifications par un autre membre. Les commits décrivent les contributions réellement déposées, avec leur date effective.

## Préparer une modification

Cloner le dépôt : `git clone https://github.com/Flavien241/base-de-connaissance.git`.

Avant de travailler, mettre à jour main et créer une branche :

```text
git switch main
git pull --ff-only
git switch -c docs/mon-sujet
```

Ajouter uniquement les fichiers modifiés, créer le commit et publier la branche :

```text
git add docs/parcours_utilisateurs.md
git commit -m "docs: préciser le parcours de consultation"
git push -u origin docs/mon-sujet
```

Ouvrir une pull request, demander une relecture et ajouter son lien à la fiche Trello.

## Vérifier et faire relire

Avant une demande de fusion, exécuter `node --test` avec Node.js 24 et contrôler `git diff --cached --stat`. Utiliser des exemples fictifs pour reproduire une anomalie. Conserver les bases, captures sur données réelles et exports détaillés hors du dépôt. Le [bilan de recette](docs/recette_2026-12-17.md) décrit les contrôles complémentaires sur un poste habilité.

La [répartition](README.md#équipe) distingue le cadrage initial et la reprise de décembre. Rattacher le changement à sa fiche Trello, préciser les tests réellement lancés et indiquer les réserves. Une tâche passe dans Terminé après relecture. Une question métier reste dans En attente cliente jusqu’à réponse. Les grilles d’autoévaluation restent privées.
