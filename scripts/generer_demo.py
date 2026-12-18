from random import Random
from openpyxl import Workbook
from openpyxl.styles import PatternFill,Font,Alignment
from openpyxl.utils import get_column_letter
from pathlib import Path
import base64, json,io
rng=Random(6619)
pick=rng.choice
specs=['Informatique','Génie biomédical','Maths appliquées','Matériaux','Génie industriel','Mécanique','Informatique apprentissage']
sectors=["Activités informatiques et services d’information","Industrie pharmaceutique","Activités financières et d’assurance","Industrie chimique","Industrie des technologies de l’information","Industrie automobile et aéronautique","Services numériques","Énergie","Recherche et développement","Bureau d’études","Santé humaine et action sociale"]
dist=[.96,.79,.91,.7,.84,.88,.93]
headers=['Code','Promotion','Formation','Spécialité','Genre','Réponse','Situation','Type d’études','Rang emploi','Délai premier emploi','Contrat premier emploi','Statut premier emploi','Secteur premier emploi','Délai actuel','Secteur actuel','Contrat actuel','Statut actuel','Création d’entreprise','Département','Pays']
w=Workbook();w.remove(w.active)
m=Workbook();mob=m.active;mob.title='Mobilité 2022';mob.append(['ID_POLYTECH_INTER','H/F','Filière','Cursus','diplômé','nombre de mois stage','nombre de mois études','double-diplôme'])
for year,h in [(2020,6),(2020,18),(2021,6),(2021,18),(2022,6)]:
 s=w.create_sheet(f'Promo {year} à {h} mois');s.append(headers)
 for i,spec in enumerate(specs):
  for j in range([46,36,28,30,31,43,18][i]-(2022-year)*2):
   code=f'D{year}-{i}-{j:02d}';track='FISE' if i!=6 else 'FISA';sex=pick('MMMF' if i in (0,5,6) else 'MFFM')
   if h==6 and year==2022:
    dd=pick([None]*14+[10,5]);mob.append([code,sex,spec,track,'oui',pick([0]*7+[5,4,2,7,6,3]),dd or pick([0]*6+[3,4.5,4.5,6]),dd])
   basic=[code,year,track,spec,sex]
   if rng.random()>.8-(h>6)*.06: s.append(basic+['Non']);continue
   job=rng.random()<(dist[i]-(2022-year)*.052+.05*(h>6))
   status=pick(['job']*19+['vie','phd']) if job else pick(['seek']*5+['study']*4+['other']*2)
   info=basic+['Oui',dict(job='En activité professionnelle',vie='En volontariat',phd="En poursuite d'études",study="En poursuite d'études",seek="En recherche d'emploi",other='Sans activité')[status],'Thèse académique' if status=='phd' else 'Master' if status=='study' else None]
   if status not in ['job','vie']: s.append(info);continue
   delay=pick([0,0,0,1,1,2,3,5,7]);sect=sectors[i] if rng.random()>.45 else pick(sectors);contr='Volontariat' if status=='vie' else pick(['CDI']*9+['CDD']*2+['Intérim']);stat=pick(['Cadre']*6+['Non cadre']);country=pick(['Suisse','Belgique','Canada']) if rng.random()<.14 or status=='vie' else None
   s.append(info+['1er emploi',delay,contr,stat,sect,delay,sect,contr,stat,'Non',99 if country else '69',country])
out={}
for name,wb in [('insertion_demo.xlsx',w),('mobilite_demo_2022.xlsx',m)]:
 for s in wb:
  for i,c in enumerate(s[1],1):
   c.fill=PatternFill('solid',fgColor='00796B');c.font=Font(name='Calibri',bold=True,color='FFFFFF')
   s.column_dimensions[get_column_letter(i)].width=max(len(str(c.value))+5,18)
  s.freeze_panes='B2';s.auto_filter.ref=s.dimensions
 target=io.BytesIO();wb.save(target)
 out[name]=base64.b64encode(target.getvalue()).decode()
(Path(__file__).resolve().parents[1]/'dist/js/demo.js').write_text('/* Classeurs fictifs générés pour les essais. */\nglobalThis.Exemples='+json.dumps(out)+';\n')
