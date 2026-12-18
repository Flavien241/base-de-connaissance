/* Rôle 4. Adaptateur des deux bases d'enquête. Les identifiants servent uniquement
   à repérer les doublons pendant la lecture. Les textes libres sont ignorés. */
(function(G){
'use strict';
const clean=x=>String(x??'').trim().replace(/\s+/g,' ');
const norm=x=>clean(x).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const num=x=>/^\d+(?:[.,]\d+)?$/.test(clean(x))?+clean(x).replace(',','.'):null;
const yearOf=x=>Number(String(x).match(/(?:^|\D)(20\d{2})(?!\d)/)?.[1])||null;
const bySex=x=>({m:'H',h:'H',homme:'H',masculin:'H',f:'F',femme:'F',feminin:'F'})[norm(x)]||'NR';
const bySpec=x=>{
 const k=norm(x);
 if(/^(info|informati|apprenti|fisea|fisa)/.test(k))return 'Informatique';
 if(/^(meca|mecanique)$/.test(k))return 'Mécanique';
 if(/^(mat|materiaux)$/.test(k))return 'Matériaux';
 if(/^(gbm|genie biomedical)$/.test(k))return 'Génie biomédical';
 if(/^(mam|math)/.test(k))return 'Mathématiques appliquées';
 if(/^(gi|sir|genie indus)/.test(k))return 'Génie industriel';
 return clean(x).slice(0,100)||'Non renseignée';
};
const byTrack=x=>/fisea/.test(x)?'FISEA':/apprenti|\bfisa\b|\bapp\b/.test(x)?'FISA':/continue|\bfc\b/.test(x)?'FC':/cpro/.test(x)?'Cpro':'FISE';
const version='correspondances-2.1';
const champs={
 volunteer:/^(quel type de volontariat|type de volontariat|type volontariat|volontariat actuel)$/,
 id:/^(code|id|identifiant|id polytech inter)$/,year:/^(promotion|promo|annee de diplomation)$/,track:/^(formation|cursus|voie)$/,
 spec:/^(specialite|filiere)$/,sex:/^(genre|sexe|h f)$/,reply:/^reponse$/,status:/^(quelle est votre situation|situation)/,
 study:/^(quel type d etudes poursuivez vous|type d etudes|etudes)$/, rank:/^(s agit il de votre|rang emploi)$/,
 delayFirst:/^(combien de temps.*(1er|premier) emploi|delai premier emploi)/, delayNow:/^(combien de temps.*cet emploi|delai actuel)/,
 sectorFirst:/^(quel etait le secteur.*travailliez|secteur premier emploi)$/,sector:/^(quel est le secteur.*travaillez|secteur|secteur actuel)$/,
 contractFirst:/^(quel etait le statut.*(1er|premier) emploi|contrat premier emploi)$/,contract:/^(quel est le statut d emploi.*de votre emploi|contrat|contrat actuel)$/,
 positionFirst:/^(quel etait le statut de votre emploi|statut premier emploi)$/,position:/^(quel est le statut de votre emploi|statut actuel)$/,
 founder:/^(avez vous ete le createur de cette entreprise|creation d entreprise)$/,dep:/^(dans quel departement|departement)/,
 country:/^(dans quel pays|pays)$/,city:/^(dans quelle ville|ville)$/,salary:/^(salaire annuel brut|remuneration annuelle brute)( en euros)?$/,
 grad:/^diplome$/,work:/^(nombre de mois stage|mois stage)$/,school:/^(nombre de mois etudes|mois etudes)$/,dd:/^double diplome$/
};
const labels={
 id:'code identifiant',year:'promotion',track:'voie de formation',spec:'spécialité',sex:'genre',reply:'réponse',
 status:'situation',study:'type d’études',rank:'rang du poste',delayFirst:'délai du premier emploi',delayNow:'délai du poste actuel',
 contractFirst:'premier contrat',contract:'contrat actuel',positionFirst:'premier statut',position:'statut actuel',
 sectorFirst:'premier secteur',sector:'secteur actuel',country:'pays',dep:'département',city:'ville',
 salary:'salaire',founder:'création d’entreprise',volunteer:'type de volontariat',
 grad:'diplômé',work:'mois de stage',school:'mois d’études',dd:'double diplôme'
};
const requis={ins:['spec','sex','status','reply','id'],mob:['spec','sex','grad','work','school','id']};
const facultatifs={
 ins:['track','study','rank','delayFirst','delayNow','contractFirst','contract','positionFirst','position',
      'sectorFirst','sector','country','dep','city','founder','volunteer','salary'],
 mob:['track','dd']
};
function header(cells){
 const keys=cells.map(norm),map={},ambiguities=[];
 for(const [field,pattern] of Object.entries(champs)){
   // Les libellés de précision « [Autre] » ne sont pas des réponses structurées.
   const cols=[];
   keys.forEach((key,j)=>{if(pattern.test(key)&&!key.endsWith(' autre'))cols.push(j)});
   if(cols.length>1)ambiguities.push(labels[field]+' ('+cols.map(j=>Classeur.letter(j)).join(', ')+')');
   if(cols.length)map[field]=cols[0];
 }
 return {map,ambiguities};
}
function status(s,t){
 if(/^(en activite( professionnelle)?|activite professionnelle|en emploi)$/.test(s))return 'job';
 if(/^(en )?volontariat( correspondant a un vie| international( en entreprise)?| civil)?$|^(vie|via)$/.test(s))return 'vie';
 if(/^(en )?(recherche d emploi|chomage)$/.test(s))return 'seek';
 if(/^(en )?(these|doctorat|cifre)\b/.test(s))return 'phd';
 if(/^(en )?(poursuite d etudes|etudes)$/.test(s))return /^(these|doctorat|cifre)\b/.test(t)?'phd':t?'study':'';
 if(/^(sans activite( professionnelle)?( volontairement sans emploi.*)?|inactif|inactive|inactivite|autre(s)?( situation(s)?)?|annee sabbatique)$/.test(s))return 'other';
 return '';
}
function volunteerType(raw){
 const s=norm(raw);
 if(!s)return '';
 if(/^(vie|via|v i e|v i a|volontariat international( en (entreprise|administration))?)$/.test(s))return 'international';
 if(/^(volontariat civil|service civique|civil)$/.test(s))return 'civil';
 return 'other';
}
function location(dep,pays,ville){
 const d=norm(dep),p=norm(pays);
 const foreign=d==='99'||d==='etranger',domestic=/^(\d{1,3}|2a|2b)$/.test(d)&&!foreign;
 const fr=/^(france|fr|france metropolitaine)$/.test(p);
 const suspect=(foreign&&fr)||(domestic&&p&&!fr)||((foreign||p&&!fr)&&/^(lyon|paris|villeurbanne|grenoble|toulouse|marseille|lille|nantes|bordeaux)$/.test(norm(ville)));
 if(suspect)return 'conflict';
 if(p&&!fr||foreign)return 'abroad';
 if(fr||domestic)return 'fr';
 return '';
}

function convert(sheets,filename,opts={}){
 const batches=[],ignored=[],seen=new Map();
 for(const sheet of sheets){
   let i=-1,map;
   for(let j=0;j<Math.min(15,sheet.rows.length);j++){
     const {map:m,ambiguities}=header(sheet.rows[j].cells);
     const recognizable=m.status!=null||m.reply!=null||m.school!=null||m.work!=null||m.grad!=null;
     if(!recognizable||[m.spec,m.sex,m.id].every(x=>x==null))continue;
     if(ambiguities.length)throw Error(sheet.name+' • En-tête ambigu pour '+ambiguities.join(', ')+'. Corrigez la correspondance dans le classeur avant de reprendre.');
     i=j;map=m;break;
   }
   if(i<0){
     const empty=!sheet.rows.some(r=>r.cells.some(c=>clean(c)));
     ignored.push(sheet.name+(empty?' (feuille vide, en-têtes et observations absents)':' (en-têtes d’enquête non reconnus)'));
     continue;
   }
   const mob=map.school!=null||map.work!=null||map.grad!=null&&map.status==null;
   const kind=mob?'mob':'ins';
   const missing=requis[kind].filter(k=>map[k]==null);
   if(missing.length)throw Error(sheet.name+' • Colonne manquante pour '+missing.map(k=>labels[k]).join(', ')+'.');
   const unavailable=facultatifs[kind].filter(k=>map[k]==null);
   const headerLine=sheet.rows[i].num;
   const horizon=mob?0:Number(norm(sheet.name+' '+filename).match(/\b(6|12|15|18)\s*mois\b/)?.[1]||opts.horizon);
   if(!mob&&![6,12,15,18].includes(horizon))throw Error(sheet.name+' • Précisez le délai dans le nom de la feuille, par exemple « Promo 2022 à 6 mois ».');
   const reference=yearOf(sheet.name)||yearOf(filename)||+opts.year;
   if(!mob&&map.study==null&&sheet.rows.slice(i+1).some(r=>/^(en )?(poursuite d etudes|etudes)$/.test(norm(r.cells[map.status])))){
     throw Error(sheet.name+' • Le type d’études manque pour séparer les doctorats des autres poursuites.');
   }
   const byYear=new Map();
   for(const {num:line,cells} of sheet.rows.slice(i+1)){
     const get=k=>clean(cells[map[k]]);
     if(!get('spec')&&!get('id')&&!get('reply')&&!get('sex'))continue;
     if(!get('id')&&!get('sex')&&!get('reply')&&/^tot(al|aux)/.test(norm(get('spec'))))continue;
     const year=yearOf(get('year'))||reference;
     if(!year||year<2000||year>2099)throw Error(sheet.name+' • Ajoutez la promotion au nom du fichier, par exemple mobilite_2022.xlsx.');
     if(!byYear.has(year)){
       const batch={kind,year,horizon,sheet:sheet.name,filename,rows:[],issues:[],excluded:0,
          mappingVersion:version,unavailable:[...unavailable],duplicates:[],
          columns:Object.fromEntries(Object.entries(map).map(([k,j])=>[k,Classeur.letter(j)]))};
       byYear.set(year,batch);batches.push(batch);
     }
     const b=byYear.get(year);
     function issue(msg,field=null,row=null){ b.issues.push({line,msg:sheet.name+' • '+msg,field,row}); }
     const id=get('id');
     if(!id)throw Error(sheet.name+' • Code identifiant manquant à la ligne '+line+'. Vérifiez la clé de dédoublonnage.');
     const key=JSON.stringify([kind,year,horizon,id]);
     const prior=seen.get(key);
     if(prior){
       const where=prior.sheet+' ligne '+prior.line+' et '+sheet.name+' ligne '+line;
       if(prior.sheet!==sheet.name||Object.keys(map).some(k=>get(k)!==clean(prior.cells[map[k]]))){
         throw Error('Code identifiant répété sur la même vague ('+where+'). Vérifiez les deux observations avant import.');
       }
       b.duplicates.push({first:prior.line,repeat:line});
       issue('Code identifiant répété. Lignes '+prior.line+' et '+line+' identiques sur les champs reconnus. Une seule occurrence comptée. Vérifiez le classeur.');
       b.excluded++;continue;
     }
     seen.set(key,{sheet:sheet.name,line,cells});
     const r={spec:bySpec(get('spec')),sex:bySex(get('sex')),track:byTrack(norm(get('spec')+' '+get('track')))};
     if(!get('track')&&!/apprenti|fisea|fisa|\bfise\b/.test(norm(get('spec'))))r.track='NR';
     if(mob){
       if(!['oui','1','yes','diplome'].includes(norm(get('grad')))){b.excluded++;continue}
       for(const k of ['work','school','dd']){
         r[k]=num(get(k));
         if(r[k]===null&&(k!=='dd'||get(k)))issue('Durée absente ou invalide ('+({school:'études',work:'stage',dd:'double diplôme'})[k]+').',k,r);
       }
     }else{
       const reply=norm(get('reply')),s=status(norm(get('status')),norm(get('study')));
       r.responded=['oui','yes','1','o'].includes(reply);
       r.status=r.responded?s:'';
       if(!r.responded&&s)issue('Situation renseignée sans réponse affirmative. Ligne hors résultats.','status',r);
       if(r.responded&&!s)issue('Situation hors liste ou type d’études à préciser. Observation hors réponses valides.','status',r);
       if(!r.responded&&!s&&!['non','no','0','n'].includes(reply))issue('Réponse non précisée.','status',r);
       r.volunteer=volunteerType(get('volunteer'));
       if(r.volunteer&&r.status!=='vie')issue('Type de volontariat renseigné hors situation de volontariat. Situation déclarée conservée.');
       if(map.volunteer!=null&&r.status==='vie'&&!r.volunteer)issue('Type de volontariat absent. Volontariat international non confirmé.');
       if(r.volunteer==='other')issue('Type de volontariat autre ou non reconnu. Classement international à vérifier.');
       const first=/^(1er|premier|1\b)/.test(norm(get('rank')));
       Object.assign(r,{
        delayFirst:num(get('delayFirst')),delayNow:num(get('delayNow')),first,
        contractFirst:norm(get('contractFirst')),contract:norm(get('contract')),
        positionFirst:norm(get('positionFirst')),position:norm(get('position')),
        sector:get('sector').slice(0,180),sectorFirst:get('sectorFirst').slice(0,180),
        founder:norm(get('founder'))==='oui',location:location(get('dep'),get('country'),get('city')),
        salary:num(get('salary'))
       });
       if(s==='job'||s==='vie'){
         if(!r.location||r.location==='conflict')issue('Lieu absent ou incohérent entre pays, ville et département.','location',r);
         if(r.delayFirst==null&&(!first||r.delayNow==null)){
           const raw=get('delayFirst')||(first?get('delayNow'):'');
           if(!raw)issue('Délai du premier emploi manquant.','delayFirst',r);
           else {
             const k=get('delayFirst')?'delayFirst':'delayNow';
             const msg=raw.startsWith('-')?'Délai négatif ('+raw.slice(0,12)+' mois). Embauche avant le diplôme à vérifier.':'Délai non numérique à vérifier.';
             issue(msg+' Cellule '+b.columns[k]+line+' écartée des durées.',k,r);
           }
         }
         if(!r.contract)issue('Contrat actuel manquant.','contract',r);
         if(!r.sector)issue('Secteur d’activité manquant.','sector',r);
       }
     }
     if(r.sex==='NR')issue('Genre non renseigné ou non reconnu.','sex',r);
     if(!get('spec'))issue('Spécialité absente.','spec',r);
     b.rows.push(r);
   }
   if(!byYear.size)throw Error(sheet.name+' • Feuille vide après les en-têtes. Aucune observation à traiter.');
   for(const b of byYear.values()){
     if(!b.rows.length)throw Error(sheet.name+' • Aucun diplômé exploitable pour la promotion '+b.year+'. Vérifiez le champ diplômé et les observations.');
     if(unavailable.length)b.issues.push({line:headerLine,field:null,row:null,
       msg:sheet.name+' • Colonnes facultatives absentes ('+unavailable.map(k=>labels[k]).join(', ')+'). Champs indisponibles pour cette vague.'});
   }
 }
 if(!batches.length)throw Error(ignored.join(', ')+' • Aucune feuille reconnue. Importez la base d’insertion ou de mobilité au format .xlsx, et non le recueil de fiches.');
 return {batches,ignored};
}
function correct(item,value){
 if(!item.field||!item.row||!clean(value))throw Error('Choisissez une valeur pour la correction.');
 const k=item.field, row=item.row;
 if(['work','school','dd','delayFirst','delayNow'].includes(k)){
   const n=num(value);if(n==null||n>600)throw Error('Précisez une durée entre 0 et 600 mois.');row[k]=n;
 }else if(k==='status'){
   row.responded=value!=='none';row.status=row.responded?value:'';
 }else row[k]=k==='contract'?norm(value):clean(value).slice(0,180);
 item.corrected=true;
}
G.ImportExcel={version,convert,correct,read:async(bytes,name,opts)=>convert(await Classeur.read(bytes),name,opts)};
})(globalThis);
