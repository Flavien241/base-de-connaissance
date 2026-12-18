# Animer la réunion de choix

**Objectif de la séance**
Décider ce que la direction veut voir à l’ouverture et distinguer ses besoins des déclarations aux organismes. Présenter les données fictives de la promotion 2022 à 6 mois. Les trois vues sont des propositions. Aucune n’est validée d’avance.

## Déroulé proposé en huit minutes

| Temps | À faire à l’écran | Question à poser |
| --- | --- | --- |
| 1 min | Ouvrir la synthèse A, sans filtre. | Quel chiffre devez-vous trouver dès l’ouverture ? |
| 1 min | Montrer B avec les mêmes filtres. Passer de % à Nombre. | Quelle comparaison vous aide le plus, entre promotions, genres ou spécialités ? |
| 1 min | Montrer C. Expliquer la différence entre les 195 réponses valides et les 161 délais connus. | Quels détails sur l’accès à l’emploi voulez-vous garder ? |
| 2 min | Assembler A1, B3 et C2, puis les déplacer. Faire remplacer un bloc par la cliente. | Quels éléments voulez-vous garder, adapter ou écarter ? |
| 1 min | Choisir un filtre et exporter Ma sélection en PDF et Excel. | Quels filtres et quels chiffres doivent apparaître sur le document ? |
| 1 min | Adapter un modèle dans Administration. | Qui doit pouvoir modifier le calcul et qui doit le valider ? |
| 1 min | Relire les choix et télécharger le relevé avec les notes. | Que reste-t-il à instruire, par qui et pour quelle date ? |

## Les douze blocs

| Vue | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| A · Synthèse | Quatre indicateurs | Emploi par spécialité | Situation des répondants | Tableau par promotion |
| B · Comparaisons | Écart annuel | Courbes emploi et réponse | Comparaison par genre | Matrice par spécialité |
| C · Parcours | Accès à l’emploi | Délai du premier emploi | Contrat actuel | Cinq secteurs principaux |

Le bouton **+** ajoute le bloc à la sélection. Une coche indique un élément à garder, un crayon un élément à adapter. Pour distinguer un refus d’une décision en attente, utiliser **Fiche de choix**. Les flèches modifient l’ordre dans **Ma sélection**. Les indications « Adapter » conservent le visuel actuel pour que la cliente puisse le commenter. Elles ne déclenchent pas une modification graphique automatique.

À la fin, conserver le relevé .txt ou le PDF de choix rempli. Le fragment #M-A1-B3-C2 placé après l’adresse du site restaure cet exemple sans aucune donnée d’enquête. En cas d’utilisation hors ligne, l’adresse locale dépend de l’ordinateur. Dans la fiche PDF, indiquer en commentaire une décision reportée.

## Ajouter un indicateur sans modifier le code

1. Revenir aux filtres par défaut. Ouvrir **Administration**, puis choisir le modèle « Premier emploi en moins de 2 mois » et cliquer sur **Adapter**.
2. Nommer la nouvelle règle « Premier emploi en moins d’un mois ». Conserver la population « En emploi, thèses et volontariat inclus ».
3. Vérifier la restriction au délai renseigné. Garder le critère de délai strictement inférieur et remplacer le seuil 2 par 1.
4. Vérifier l’aperçu. Sur les données fictives 2022 à 6 mois, 54 personnes sur 161 satisfont cette règle, soit 33,5 %. À deux mois le résultat est 92 sur 161, soit 57,1 %.
5. Cocher l’affichage et enregistrer. Cliquer sur **Voir le tableau**. L’indicateur apparaît sous les blocs et dans les exports du tableau de bord. Pour masquer un indicateur prédéfini des blocs A1 et B1, utiliser **Personnaliser**.
6. Revenir dans **Administration** pour modifier, désactiver ou réactiver une règle. **Télécharger les règles** enregistre les définitions et leurs versions en JSON. Pour les restaurer, importer le fichier puis confirmer le remplacement après vérification. Il ne contient ni résultats ni lignes d’enquête.

Les conditions de la base sont toutes obligatoires. Pour le numérateur, sélectionner « toutes » ou « au moins une » si plusieurs critères sont proposés. Exclure les champs manquants de la base lorsque la méthode l’exige. Un dénominateur vide donne N/D. Les règles personnelles s’ajoutent aux tableaux de direction. La sauvegarde « Archive avec résultats » est réservée au traitement interne. Les formules CTI, CDEFI et Onisep restent séparées pour que les écarts puissent être examinés avant tout changement officiel.

## Avant toute diffusion de résultats réels

Les fichiers sont lus en mémoire dans le navigateur. Les corrections sont temporaires. Documenter les anomalies avec le service qualité et faire rectifier le fichier de référence avant une prochaine importation. Les effectifs comparés dans **Mes données** sont agrégés par spécialité et genre. Le contrôle ne permet pas de confirmer l’identité de chaque diplômé.

En mode autonome, toute personne ayant accès à la fenêtre peut ouvrir Administration. Pour démontrer les accès par service, utiliser le [serveur local](services.md) avec les données fictives. Les règles définitives de déploiement, de droits et de conservation restent à convenir avec l’école. La visibilité des petits effectifs doit être vérifiée pour chaque public. Les rapports restent des documents de travail.

Le groupe peut conserver comme preuves d’exécution la fiche de choix, la liste des points à vérifier, le fichier de règles, les résultats des tests et la version du code. Pour le planning, prévoir une validation de la sélection avant la soutenance du 4 février. Garder les documents sensibles en dehors du dépôt.
