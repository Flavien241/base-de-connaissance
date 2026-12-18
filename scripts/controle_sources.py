#!/usr/bin/env python3
"""Contre-calcul des classeurs d'origine 2020–2022, sans diffusion des lignes.

Prérequis locaux : Python 3.10+, openpyxl, Node.js 22+.
Depuis le dépôt : python scripts/controle_sources.py /chemin/prive/vers/bases
Le paramètre --projet permet de tester une autre copie de Trajectoires.
Les contrôles portent sur les gabarits historiques. Si la disposition des
colonnes a changé, réexaminer cette convention avant de modifier le contrôle.
Seule la synthèse agrégée est écrite sur la sortie standard.
"""
import argparse
import json
import re
import subprocess
from collections import Counter, defaultdict
from itertools import product
from pathlib import Path

from openpyxl import load_workbook
from openpyxl.utils import column_index_from_string as index

INSERTION = 'Base_insertion_promos_2020_a_2022.xlsx'
MOBILITE = 'Base_mobilite_inscrits_promo_2022.xlsx'
SPEC = {
    'GBM': 'Génie biomédical', 'GI': 'Génie industriel',
    'MECA': 'Mécanique', 'INFO': 'Informatique', 'MAT': 'Matériaux',
    'MAM': 'Mathématiques appliquées', 'Apprentis': 'Informatique',
    'FISEA': 'Informatique',
}
FILIERE = {s.casefold(): s for s in SPEC.values()}
FILIERE['maths appliquées'] = 'Mathématiques appliquées'
FILIERE['informatique apprentissage'] = FILIERE['informatique fisa'] = 'Informatique'


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def verifier_entetes(entetes, controle):
    for col, debut in controle.items():
        require(str(entetes[index(col)-1]).strip().startswith(debut),
                f'Gabarit inattendu en {col}. Revoir les correspondances.')


def lire_insertion(ligne, premiere):
    """Lecture à positions contrôlées, sans utiliser le détecteur JS."""
    def cellule(col):
        return ligne[index(col)-1]

    genre = {'M': 'H', 'F': 'F'}[cellule('F')]
    specialite = cellule('E').casefold()
    voie = 'FISA' if specialite in ('informatique apprentissage', 'informatique fisa') else 'FISE'
    oui = cellule('K').lower() == 'oui'
    situation = cellule('L')
    require(oui == bool(situation), 'Situation et réponse non concordantes.')
    actif = situation == 'En activité professionnelle'
    volontaire = situation == 'En volontariat'
    etudes = situation == "En poursuite d'études"
    these = etudes and str(cellule('O')).startswith('Thèse')
    emploi = actif or volontaire or these
    cdi = cellule('BN' if premiere else 'BM') if actif else None
    premier = cellule('AH') if actif else None
    dep = cellule('BY' if premiere else 'BZ')
    pays = cellule('BZ' if premiere else 'CA')
    if emploi:
        # Vérification propre aux fichiers initiaux, où l'étranger est
        # indiqué à la fois par le code 99 et par un pays hors de France.
        require((str(dep) == '99') == bool(pays and pays.casefold() != 'france'),
                'Codage pays/département différent du référentiel de contrôle.')
    delai = cellule('AB')
    delai_etendu = delai
    if delai is None and str(cellule('AA')).startswith('1er emploi'):
        delai_etendu = cellule('BG')
    if delai_etendu is not None and delai_etendu < 0:
        delai_etendu = None
    mesures = {
        'diplomes': 1, 'reponses': oui, 'emploi': emploi,
        'contrats': bool(cdi), 'cdi': cdi == 'CDI',
        'localises': emploi and dep is not None, 'etranger': emploi and str(dep) == '99',
        'theses': these, 'etudes': etudes and not these, 'actifs': actif, 'volontariat': volontaire,
        'recherche': situation == "En recherche d'emploi",
        'premiers_contrats': bool(premier), 'premiers_cdi': premier == 'CDI',
        'delais_ab': emploi and delai is not None,
        'rapides_ab': emploi and delai is not None and 0 <= delai < 2,
        'delais_completes': emploi and delai_etendu is not None,
        'rapides_completes': emploi and delai_etendu is not None and delai_etendu < 2,
    }
    return (genre, voie, FILIERE[specialite]), mesures


def lire_mobilite(ligne):
    if ligne[index('F')-1] != 'oui':
        return None
    genre = {'M': 'H', 'F': 'F'}[ligne[1]]
    voie = {'FISE': 'FISE', 'FISA': 'FISA', 'FISEA': 'FISEA', 'CPRO': 'Cpro'}[ligne[3].upper()]
    etudes, stage, double = ligne[15], ligne[14], ligne[10] or 0
    mesures = {
        'diplomes': 1, 'etudes': etudes > 0, 'stage': stage > 0, 'double': double > 0,
        'E1': 0 < etudes < 4.5, 'E2': etudes == 4.5, 'E3': etudes > 4.5,
        'S1': 0 < stage < 3, 'S2': 3 <= stage < 6, 'S3': stage == 6, 'S4': stage > 6,
        'D1': 0 < double < 9, 'D2': 9 <= double < 18, 'D3': double >= 18,
    }
    return (genre, voie, SPEC[ligne[2]]), mesures


def oracle(dossier):
    sortie = defaultdict(Counter)
    for nom in [INSERTION, MOBILITE]:
        classeur = load_workbook(dossier/nom, read_only=True, data_only=True)
        try:
            for feuille in classeur:
                lignes = iter(feuille.values)
                entetes = next(lignes)
                if nom == INSERTION:
                    an, mois = map(int, re.fullmatch(r'Promo (\d{4}) à (\d+) mois', feuille.title).groups())
                    premiere = (an, mois) == (2020, 6)
                    verifier_entetes(entetes, {'A': 'Code', 'C': 'Promotion', 'E': 'Spécialité',
                        'F': 'Genre', 'K': 'Réponse', 'L': 'Quelle est votre situation',
                        'O': "Quel type d'études", 'AA': "S'agit-il de votre",
                        'AB': 'Combien de temps', 'AH': 'Quel était le statut',
                        'BG': 'Combien de temps', 'BN' if premiere else 'BM': "Quel est le statut d'emploi",
                        'BY' if premiere else 'BZ': 'Dans quel département',
                        'BZ' if premiere else 'CA': 'Dans quel pays'})
                else:
                    an, mois = 2022, 0
                    verifier_entetes(entetes, {'B': 'H/F', 'C': 'Filière', 'D': 'Cursus',
                        'F': 'diplômé', 'K': 'double-diplôme', 'O': 'nombre de mois stage',
                        'P': 'nombre de mois études'})
                vus = set()
                for ligne in lignes:
                    require(ligne[0] and ligne[0] not in vus, 'Identifiant absent ou répété dans une vague.')
                    vus.add(ligne[0])
                    if mois:
                        require(int(ligne[2]) == an, 'Promotion incohérente avec le titre de la feuille.')
                        observation = lire_insertion(ligne, premiere)
                    else:
                        observation = lire_mobilite(ligne)
                    if observation:
                        dimensions, mesures = observation
                        for choix in product(*[('', v) for v in dimensions]):
                            sortie[(an, mois, *choix)].update(mesures)
        finally:
            classeur.close()
    return sortie


# Seule cette passerelle appelle le programme à contrôler. Elle récupère les
# effectifs obtenus par les fonctions utilisées dans le tableau de bord.
LECTURE_JS = r"""
const fs = require('node:fs'), path = require('node:path');
for(const part of ['classeur','import','indicateurs','vues'])require('./dist/js/'+part+'.js');
(async()=>{
 const batches=[];
 for(const filepath of process.argv.slice(1)){
   const result=await ImportExcel.read(fs.readFileSync(filepath),path.basename(filepath));
   batches.push(...result.batches);
 }
 const choix=(rs,k)=>['',...new Set(rs.map(r=>r[k]))];
 const sortie=[];
 for(const b of batches){
   for(const sex of choix(b.rows,'sex'))for(const track of choix(b.rows,'track'))for(const spec of choix(b.rows,'spec')){
     const f={year:b.year,horizon:b.horizon,sex,track,spec};
     const rows=Stats.select(batches,f);
     if(!rows.length)continue;
     const m={diplomes:rows.length};
     if(b.kind==='mob'){
       Stats.mobility(rows).forEach((a,i)=>{
         m[['etudes','stage','double'][i]]=a.n;
         a.items.forEach((v,j)=>m['ESD'[i]+(j+1)]=v.n);
       });
     }else{
       const a=Stats.summary(rows),c=Stats.cti(rows,b.horizon);
       const u=c.find(v=>v.code==='FI007'||v.code==='FI008');
       const t=Vues.model(batches,f).quick[1];
       Object.assign(m,{reponses:a.replies,emploi:a.employed,contrats:a.metrics[2].d,cdi:a.metrics[2].n,
         localises:a.metrics[3].d,etranger:a.metrics[3].n,theses:a.states[3].n,etudes:a.states[2].n,
         actifs:a.states[0].n,volontariat:a.states[4].n,recherche:a.states[1].n,
         premiers_contrats:u.d,premiers_cdi:u.n,delais_ab:c[1].d,rapides_ab:c[1].n,
         delais_completes:t.d,rapides_completes:t.n});
     }
     sortie.push([[b.year,b.horizon,sex,track,spec],m]);
   }
 }
 process.stdout.write(JSON.stringify(sortie));
})().catch(()=>{console.error('Lecture impossible par le moteur de calcul.');process.exitCode=1;});
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dossier', type=Path, help='Dossier privé contenant les deux bases Excel')
    parser.add_argument('--projet', type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    dossier = args.dossier.resolve()
    attendu = oracle(dossier)
    proc = subprocess.run(['node', '-e', LECTURE_JS, str(dossier/INSERTION), str(dossier/MOBILITE)],
                          cwd=args.projet, check=True, stdout=subprocess.PIPE, timeout=90)
    resultats = json.loads(proc.stdout)
    obtenu = {tuple(cle): mesures for cle, mesures in resultats}
    require(len(obtenu) == len(resultats), 'Sélections dupliquées dans les résultats.')
    ecarts = 0
    nb = 0
    for cle in sorted(attendu.keys() | obtenu.keys()):
        x, y = attendu.get(cle, {}), obtenu.get(cle, {})
        for k in sorted(x.keys() | y.keys()):
            nb += 1
            if x.get(k) != y.get(k):
                ecarts += 1
                if ecarts <= 10:
                    print('Écart', cle, k, 'Excel', x.get(k), 'application', y.get(k))
    print('Contrôle indépendant des classeurs et des résultats calculés')
    print(len(attendu), 'sélections non vides,', nb, 'comparaisons de nombres entiers,', ecarts, 'écarts.')
    print('Promotion · mois · diplômés · réponses · emplois · CDI/contrats · étranger/localisés')
    for (an, mois, sexe, voie, spec), m in sorted(attendu.items()):
        if sexe or voie or spec or not mois:
            continue
        print(an, mois, m['diplomes'], m['reponses'], m['emploi'],
              f"{m['cdi']}/{m['contrats']}", f"{m['etranger']}/{m['localises']}", sep=' · ')
    mob = attendu[2022, 0, '', '', '']
    print('Mobilité · diplômés · études · stages · doubles diplômes · stages de 6 mois')
    print(*(mob[k] for k in ['diplomes','etudes','stage','double','S3']), sep=' · ')
    print('Écarts de ventilation entre sources en 2022, insertion moins mobilité')
    for spec in sorted(set(SPEC.values())):
        for sexe in ('F','H'):
            ec = (attendu.get((2022, 6, sexe, '', spec), {}).get('diplomes', 0)
                  - attendu.get((2022, 0, sexe, '', spec), {}).get('diplomes', 0))
            if ec:
                print(spec, sexe, f'{ec:+d}', sep=' · ')
    if ecarts:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
