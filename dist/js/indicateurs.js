/* Calculs communs au tableau de bord, au PDF et au classeur de restitution. */
(function(G){
'use strict';
const unique=values=>[...new Set(values)].sort((a,b)=>String(a).localeCompare(String(b),'fr',{numeric:true}));
const count=(rows,fn)=>rows.filter(fn).length;
const pct=(v,d)=>d?100*v/d:null;
const percent=(v,d)=>d?(v/d).toLocaleString('fr-FR',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1}):'N/D';
const sex=(rows,k)=>count(rows,r=>r.sex===k);
const emp=r=>['job','vie','phd'].includes(r.status);
const active=r=>r.status==='job';
const located=r=>['abroad','fr'].includes(r.location);
const abroad=r=>r.location==='abroad';
const delay=r=>r.delayFirst??(r.first?r.delayNow:null);
const employed=r=>r.status==='job'||r.status==='vie';
const	valid=rows=>rows.filter(r=>!!r.status);
const label=f=>['Promotion '+f.year,f.horizon?f.horizon+' mois':'Mobilité',f.spec||'Toutes spécialités',f.track||'Toutes voies',({F:'Femmes',H:'Hommes',NR:'Genre non renseigné'})[f.sex]||'Tous genres'].join('  ·  ');
function select(batches,f){
 return batches.filter(b=>b.year===+f.year&&b.horizon===+f.horizon).flatMap(b=>b.rows)
   .filter(r=>(!f.spec||f.spec===r.spec)&&(!f.track||f.track===r.track)&&(!f.sex||f.sex===r.sex));
}
function measure(name,pop,predicate,info=''){
 const yes=pop.filter(predicate);
 return {name,n:yes.length,d:pop.length,h:sex(yes,'H'),f:sex(yes,'F'),u:sex(yes,'NR'),dh:sex(pop,'H'),df:sex(pop,'F'),info};
}
function summary(rows){
 const resp=valid(rows),jobs=resp.filter(emp),contract=resp.filter(r=>active(r)&&r.contract),geo=jobs.filter(located);
 const metrics=[
   measure('Taux d’emploi',resp,emp,'Activité professionnelle, volontariat et thèses, rapportés aux réponses valides.'),
   measure('Taux de réponse',rows,r=>!!r.status,'Réponses avec situation exploitable sur les diplômés de la sélection.'),
   measure('Part de CDI',contract,r=>r.contract==='cdi','CDI parmi les personnes en activité dont le contrat actuel est connu.'),
   measure('Emplois à l’étranger',geo,abroad,'Emplois à l’étranger sur les emplois dont le lieu est connu. Thèses et volontariats inclus si localisés.')
 ];
 const states=[['job','En activité'],['seek','En recherche'],['study','Études hors thèse'],['phd','En thèse'],['vie','Volontariat'],['other','Autres situations']];
 return {metrics,states:states.map(([key,name])=>measure(name,resp,r=>r.status===key)),total:rows.length,replies:resp.length,employed:jobs.length};
}
function breakdown(rows,field='spec'){
 return unique(rows.map(r=>r[field])).map(name=>({name,...summary(rows.filter(r=>r[field]===name))})).sort((a,b)=>(pct(b.employed,b.replies)??-1)-(pct(a.employed,a.replies)??-1));
}
function groups(rows,fn){
 const map=new Map();
 for(const r of rows){const key=fn(r);if(key){if(!map.has(key))map.set(key,[]);map.get(key).push(r)}}
 return [...map.entries()].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0],'fr'));
}
function distribution(rows,fn){
 const data=rows.filter(fn);
 return groups(data,fn).map(([name])=>measure(name,data,r=>fn(r)===name));
}
function cti(rows,horizon,mode='fiche'){
 const six=+horizon===6, profile=mode==='fiche', a=valid(rows), jobs=a.filter(emp);
 const d=profile?r=>r.delayFirst:delay;
 const contract=profile?r=>r.contractFirst:r=>r.contract;
 const position=profile?r=>r.positionFirst:r=>r.position;
 const answer=profile?'Premier emploi selon les fiches.':'Emploi actuel selon la variante.';
 const indicators=[];
 const add=(code,...args)=>indicators.push({...measure(...args),code:'FI'+String(code).padStart(3,'0')});
 add(six?1:2,'En emploi, thèses et volontariat inclus',a,emp,'Situation professionnelle connue. Toutes les thèses sont incluses, y compris les CIFRE sur CDI.');
 add(six?3:4,'Premier emploi en moins de deux mois',jobs.filter(r=>d(r)!=null),r=>d(r)<2,profile?'Délai du premier emploi renseigné, strictement inférieur à deux mois.':'Délai du premier emploi ou, si le poste actuel est le premier, délai du poste actuel. Seuil strict de deux mois.');
 if(six){
   add(5,'En recherche d’emploi',a,r=>r.status==='seek','Situation déclarée au moment de l’enquête.');
   add(6,'Statut cadre, hors thèses',a.filter(r=>active(r)&&position(r)),r=>position(r)==='cadre',answer+' Statut cadre en activité, sans filtre de nationalité du contrat.');
 }
 add(six?7:8,'Contrat à durée indéterminée',a.filter(r=>active(r)&&contract(r)),r=>contract(r)==='cdi',answer+' CDI en activité. La nationalité du contrat n’est pas disponible.');
 add(six?9:10,'Emploi à l’étranger',a.filter(r=>(six?emp(r):employed(r))&&located(r)),abroad,'Pays hors France ou département 99, hors lieux contradictoires. '+(six?'Thèses et volontariat inclus.':'Activité et volontariat.'));
 if(!six)add(11,'Emploi en France',a.filter(r=>active(r)&&located(r)),r=>r.location==='fr','Pays France ou département français. Une ville seule ne prouve pas le pays.');
 add(six?12:13,'En thèse',a,r=>r.status==='phd','Doctorat académique, CIFRE ou autre, quel que soit le contrat.');
 add(six?14:15,'Poursuite d’études hors thèse',a,r=>r.status==='study','Lecture du formulaire CTI. Les thèses ont leur propre ligne.');
 return indicators;
}
// Choisir la vague au niveau de la promotion, puis appliquer les mêmes filtres.
function priorCdefi(batches,f){
 if(+f.horizon!==6)return null;
 const year=f.year-1;
 const horizon=[12,15,18].find(h=>batches.some(b=>b.year===year&&b.horizon===h));
 return horizon?{year,horizon,rows:select(batches,{...f,year,horizon})}:null;
}
function cdefi(rows){
 const r=valid(rows),key=x=>x.status==='phd'?'job':x.status==='job'&&x.founder?'create':x.status==='vie'&&x.volunteer!=='international'?'review':x.status;
 return [['job','Emploi salarié (dont thèses)¹'],['vie','Volontariat international²'],['review','Autres volontariats ou type à confirmer²'],['create','Création d’entreprise'],['study','Poursuite d’études hors thèse'],['seek','En recherche d’emploi'],['other','Autres situations']].map(([k,name])=>measure(name,r,x=>key(x)===k));
}
const codes={
 'Génie biomédical':['5958','85688'],'Informatique':['5957','5323'],'Matériaux':['5662','60862'],
 'Mathématiques appliquées':['5393','87143'],'Mécanique':['5394','12495']
};
function onisep(rows){
 const list=rows.filter(r=>r.track==='FISE');
 return unique(list.map(r=>r.spec)).map(name=>{
   const a=valid(list.filter(r=>r.spec===name));
   const jobs=a.filter(employed);
   const times=a.filter(r=>delay(r)!=null);
   const sectors=distribution(jobs,r=>r.sector);
   const pay=jobs.map(r=>r.salary).filter(x=>x>0);
   const code=codes[name];
   return {name,code:code?'FOR.'+code[0]+' - mère FOR.170 - AF.'+code[1]:'Code non fourni',n:a.length,
    sectors:sectors.filter(x=>x.n*100>=5*x.d),base:sectors[0]?.d||0,
    geo:measure('Embauches à l’étranger¹',jobs.filter(located),abroad),
    times:[['Moins de 1 mois',v=>v<1],['De 1 à 3 mois',v=>v>=1&&v<=3],['Plus de 3 à 6 mois',v=>v>3&&v<=6],['Plus de 6 mois',v=>v>6]].map(([n,test])=>measure(n,times,r=>test(delay(r)))),
    salary:pay.length?Math.round(pay.reduce((a,b)=>a+b,0)/pay.length):null,payCount:pay.length};
 });
}
function mobility(rows){
 const ranges=[['FI016','Mobilité académique','school',['Moins de 1 semestre','1 semestre','Plus de 1 semestre'],[v=>v<4.5,v=>v===4.5,v=>v>4.5]],
 ['FI017','Stages à l’étranger','work',['Moins de 3 mois','De 3 à moins de 6 mois','6 mois exactement¹','Plus de 6 mois'],[v=>v<3,v=>v>=3&&v<6,v=>v===6,v=>v>6]],
 ['FI018','Doubles diplômes sortants','dd',['Moins de 2 semestres','De 2 à moins de 4 semestres','4 semestres ou plus'],[v=>v<9,v=>v>=9&&v<18,v=>v>=18]]];
 return ranges.map(([code,name,k,names,tests])=>{
   const known=rows.some(r=>r[k]!=null),pop=rows.filter(r=>r[k]>0);
   return {code,name,known,n:pop.length,h:sex(pop,'H'),f:sex(pop,'F'),
     items:names.map((n,i)=>({...measure(n,pop,r=>tests[i](r[k])),known}))};
 });
}
const notes={
 home:['Le taux d’emploi rapporte les personnes en activité, en volontariat ou en thèse aux réponses valides. Les situations du graphique sont exclusives.','Le CDI porte sur les contrats actuels renseignés des actifs. L’étranger porte sur les emplois localisés. Chaque proportion a sa propre base.'],
 cti:['Les codes FI renvoient au recueil fourni. La colonne Base compte les réponses utiles à chaque champ. Les doctorats incluent toutes les CIFRE.','Les fiches de calcul ne filtrent pas les contrats français, contrairement au libellé du formulaire. Contrat et statut sont donc à vérifier avant déclaration.'],
 cdefi:['¹ Estimation par activité hors créations déclarées, thèses comprises. Le statut salarié exact des indépendants reste à vérifier. ² Seules les situations de volontariat avec type international explicite sont classées internationales. Les autres restent à vérifier.','Les secteurs sont ceux du poste actuel renseigné. La ventilation des bureaux d’études et sociétés de conseil par secteur client reste à réaliser.'],
 onisep:['FISE à 6 mois. Le délai couvre toute réponse valide avec un délai renseigné pour le premier emploi, complété par celui du poste actuel si c’est le premier. Un mois exact appartient à la deuxième tranche.',
 'Secteur actuel des actifs et volontaires ayant indiqué un secteur. Seuil de 5 %, sans reclassement des « Autre ». Hypothèse déduite des chiffres du modèle, à valider.',
 '¹ Le lieu du poste actuel sert d’approximation pour la première embauche. Les codes fournis sont conservés.'],
 mob:['Diplômés confirmés uniquement. Un semestre vaut 4,5 mois. Les durées nulles ou absentes ne comptent pas comme séjour. FI018 utilise les mois de double diplôme dans le champ double diplôme, sous réserve de confirmation.','¹ La borne exacte de 6 mois est isolée, car le formulaire passe de moins de 6 à plus de 6 mois. Les séjours peuvent relever de plusieurs catégories.']
};
function warnings(page,f,rows,batches,mode){
 const n=[...notes[page]];
 if(page==='cti'){
   n.unshift(mode==='fiche'?'Méthode des fiches du premier emploi. Les champs vides réduisent les bases. Voir la trace pour les colonnes reconnues.':'Variante exploratoire : délai du premier emploi complété, contrat et statut actuels. Ne pas confondre avec les fiches.');
   if(valid(rows).some(r=>r.status==='vie'&&r.volunteer!=='international'))n.push('Tous les volontariats sont inclus dans l’emploi. Vérifier les types civils ou non précisés avant de déclarer des VIE.');
   if(+f.horizon>12)n.push('Enquête à '+f.horizon+' mois. Les fiches à 12 mois ou plus sont appliquées à cet horizon réel.');
 }
 if(page==='cdefi'){
   const prior=priorCdefi(batches,f);
   if(+f.horizon===6&&!prior)n.unshift('Aucune enquête à 12, 15 ou 18 mois pour la promotion précédente. Comparaison indisponible.');
   if(prior&&!prior.rows.length)n.unshift('Promotion '+prior.year+' à '+prior.horizon+' mois. Aucune ligne ne correspond aux filtres.');
   if(prior?.horizon===18||+f.horizon===18)n.unshift('Promotion '+(prior?.year??f.year)+' enquêtée à 18 mois. Ce rapprochement de travail reste à confirmer avant toute déclaration à 12-15 mois.');
   if(f.horizon===6)n.push('Contrôle du périmètre · '+valid(rows).length+' réponses dans la sélection. Vérifier la concordance avec le total de la campagne du demandeur avant déclaration.');
   if([rows,prior?.rows||[]].some(rs=>rs.some(r=>r.status==='vie'&&r.volunteer!=='international')))n.push('Des volontariats ne sont pas explicitement internationaux. Vérifier leur classement avant déclaration.');
 }
 if(page==='onisep'&&valid(rows).some(r=>!employed(r)&&delay(r)!=null))n.push('Certains délais sont renseignés hors activité ou volontariat. Ils sont conservés dans le calcul Onisep. Vérifier le périmètre.');
 if(page==='onisep'&&!rows.some(r=>r.salary>0))n.push('Le salaire annuel brut n’est pas renseigné dans la base. Les montants du formulaire d’exemple ne sont pas repris.');
 if(page!=='mob'&&rows.some(r=>r.track==='FISA'))n.push('La voie FISA regroupe les libellés « Informatique apprentissage » et « Informatique FISA ». Correspondance à confirmer.');
 if(rows.some(r=>r.sex==='NR'))n.push('Les totaux incluent les genres non renseignés. Les colonnes H et F peuvent donc différer du total.');
 return n;
}
G.Stats={unique,count,pct,percent,select,summary,measure,breakdown,distribution,cti,cdefi,priorCdefi,onisep,mobility,warnings,valid,label,delay,employed};
})(globalThis);
