/* Modèle de restitution partagé, indépendant de la présentation. */
(function(G){
'use strict';
const S=G.Stats;
const titles={home:'Insertion professionnelle',cti:'Indicateurs CTI',cdefi:'Formulaire CDEFI',onisep:'Fiches Onisep',mob:'Mobilité internationale'};
const tones=['#087c72','#345cca','#7753ac','#ac4c28'];
const def={mode:'fiche',color:0,unit:'percent',visible:[true,true,true,true],sections:[true,true,true,true],split:true};
function human(v){return v===null?'N/D':typeof v==='number'&&!Number.isInteger(v)?v.toLocaleString('fr-FR',{maximumFractionDigits:2}):String(v)}
function display(row,j,block){
 const v=row[j];
 return v==null?'N/D':block.percent.includes(j)&&typeof v==='number'?S.percent(v,1):human(v);
}
function report(page,batches,f,prefs=def,demo=false){
 const rows=S.select(batches,f),a=S.valid(rows);
 const data={title:titles[page],page,label:S.label(f),f,blocks:[],notes:S.warnings(page,f,rows,batches,prefs.mode),demo,
   tone:tones[prefs.color],n:page==='mob'?rows.length:a.length,rows:rows.length};
 const blocks=data.blocks, rate=(n,d)=>d?n/d:null;
 const push=(title,head,body,widths,percent=[],opts={})=>{if(body.length)blocks.push({title,head,body,widths,percent,...opts})};
 const metrics=(title,items,code=false,opts={})=>{
   const split=prefs.split;
   const body=items.map(x=>{
     // Zéro séjour avec durées connues et absence de durée sont deux cas distincts.
     const ok=x.d>0||x.known===true;
     return [...(code?[x.code]:[]),x.name,...(split?[ok?x.h:null,ok?x.f:null]:[]),ok?x.n:null,x.known===false?null:x.d,rate(x.n,x.d)];
   });
   push(title,[...(code?['Code']:[]),'Indicateur',...(split?['H','F']:[]),'Nombre','Base','Part'],body,[...(code?[54]:[]),240,...(split?[35,35]:[]),58,46,57],[body[0]?.length-1],opts);
 };
 if(page==='home'){
   const snap=S.summary(rows);
   data.metrics=snap.metrics.filter((_,i)=>prefs.visible[i]);data.unit=prefs.unit;
   metrics('Chiffres clés',data.metrics);
   const detail=(title,parts,name='Spécialité')=>{
     if(name==='Promotion'){
       push(title,[name,'Diplômés','Réponses','En emploi','Taux d’emploi','Taux de réponse'],parts.map(x=>[x.name,x.total,x.replies,x.employed,rate(x.employed,x.replies),rate(x.replies,x.total)]),[82,65,66,69,90,98],[4,5],{bar:4});
       return;
     }
     push(title,[name,'Diplômés','Réponses','En emploi','Taux d’emploi'],parts.map(x=>[x.name,x.total,x.replies,x.employed,rate(x.employed,x.replies)]),[190,65,66,69,90],[4],{bar:4});
   };
   if(prefs.sections[0])detail('Emploi par spécialité',S.breakdown(rows));
   if(prefs.sections[1])metrics('Situation des diplômés',snap.states,false,{bar:prefs.split?5:3});
   if(prefs.sections[2]){
     const years=S.unique(batches.filter(b=>b.horizon===f.horizon).map(b=>b.year));
     const trend=years.map(y=>({name:String(y),...S.summary(S.select(batches,{...f,year:y}))})).filter(x=>x.total);
     detail('Évolution à '+f.horizon+' mois',trend,'Promotion');
   }
   if(prefs.sections[3]){
     detail('Emploi par voie de formation',S.breakdown(rows,'track'),'Voie');
     metrics('Secteurs d’activité du poste actuel',S.distribution(a.filter(S.employed),r=>r.sector));
   }
 }else if(page==='cti'){
   const list=S.cti(rows,f.horizon,prefs.mode);
   const source=batches.find(b=>b.year===f.year&&b.horizon===f.horizon);
   const columns=source?.columns||{};
   const revision='CTI 2023 · modèle de travail v1 · règles 1.1 · '+(prefs.mode==='fiche'?'fiches':'variante');
   data.notes.push(revision+'. Les résultats restent à valider par le service qualité.');
   data.notes.push('Source · '+(source?.sheet||'Enquête sélectionnée')+' · '+(source?.mappingVersion||'correspondance locale')+' · '+rows.length+' diplômés après filtres, '+a.length+' réponses exploitables. Chaque base est propre au champ mesuré.');
   const fields=x=>{
     const initial=prefs.mode==='fiche';
     const extras={FI003:initial?['delayFirst']:['delayFirst','rank','delayNow'],FI006:[initial?'positionFirst':'position'],FI007:[initial?'contractFirst':'contract'],FI009:['dep','country','city']};
     extras.FI004=extras.FI003;extras.FI008=extras.FI007;extras.FI010=extras.FI011=extras.FI009;
     return ['reply','status','study',...(extras[x.code]||[])].map(k=>columns[k]).filter(Boolean).join(', ')||'N/D';
   };
   metrics('Résultats de la sélection',list,true);
   if(prefs.split)push('Réponses utiles par genre',['Code','Indicateur','Base H','Base F','Base totale'],list.map(x=>[x.code,x.name,x.dh,x.df,x.d]),[55,230,60,60,76]);
   for(const [name,part] of Sgroups(rows)){
     if(part.length===rows.length)break;
     metrics(name,S.cti(part,f.horizon,prefs.mode),true);
   }
   const groupRows=[];
   const ix={'FI001':1,'FI003':2,'FI005':3,'FI006':4,'FI007':5,'FI009':6,'FI012':8,'FI014':10,
             'FI002':11,'FI004':12,'FI008':13,'FI011':14,'FI010':15,'FI013':17,'FI015':19};
   const map={FISE:0,FISA:19,FC:38};
   for(const [name,part] of Sgroups(rows)){
     const {spec,track}=part[0];
     const ref=spec==='Informatique'&&Object.hasOwn(map,track);
     if(!ref)continue;
     const ixRows=S.cti(part,f.horizon,prefs.mode).sort((a,b)=>ix[a.code]-ix[b.code]);
     for(const x of ixRows)groupRows.push(['IX-D6-'+(ix[x.code]+map[track]),track,x.code,x.d?x.n:null,x.d,...(prefs.split?[x.d?x.h:null,x.d?x.f:null,x.dh,x.df]:[])]);
   }
   if(groupRows.length){
     push('CTI 2023 · IX-D6 · Informatique · correspondance provisoire',
       ['Champ','Voie','Code','Nombre','Base',...(prefs.split?['H','F','Base H','Base F']:[])],
       groupRows,[77,53,56,60,44,...(prefs.split?[35,35,49,49]:[])]);
     if(!f.track)data.notes.push('IX-D6 · Voies sans observation ou absentes de la sélection (N/D) · '+(Object.keys(map).filter(k=>!rows.some(r=>r.spec==='Informatique'&&r.track===k)).join(', ')||'aucune')+'.');
   }
   if(prefs.split)push('Bases par diplôme · cadre et CDI',['Diplôme','Code','H','F','Base H','Base F','Base'],
     Sgroups(rows).flatMap(([name,part])=>S.cti(part,f.horizon,prefs.mode).filter(x=>['FI006','FI007','FI008'].includes(x.code))
       .map(x=>[name,x.code,x.d?x.h:null,x.d?x.f:null,x.dh,x.df,x.d])),[170,52,36,36,51,51,45]);
   push('Trace des calculs · sélection',['Code','Colonnes reconnues','Retenues','Écartées','Dont positives','État'],
     list.map(x=>[x.code,fields(x),x.d,rows.length-x.d,x.d?x.n:null,x.d?'À valider':'Indisponible']),[56,139,62,64,69,82]);
   push('Règles de calcul',['Code','Champ et population de référence'],list.map(x=>[x.code,x.info]),[58,420]);
 }else if(page==='cdefi'){
   function situation(rs,year,horizon){
     const scope=horizon+' mois · '+year+(+horizon===18?' (rapprochement)':'');
     const items=S.cdefi(rs);
     if(!rs.some(x=>x.volunteer==='international'&&x.status==='vie')&&rs.some(x=>x.status==='vie'&&x.volunteer!=='international'))Object.assign(items[1],{d:0});
     metrics('VII.1  /  Situation à '+scope,items);
     const totals=[S.measure('Total des répondants',rs,r=>!!r.status),S.measure('Total des diplômés',rs,()=>true)];
     push('Population · '+scope,['Population',...(prefs.split?['H','F']:[]),'Total'],totals.map(x=>[x.name,...(prefs.split?[x.h,x.f]:[]),x.n]),[280,...(prefs.split?[55,55]:[]),75]);
   }
   situation(rows,f.year,f.horizon);
   if(+f.horizon===6){
     const prior=S.priorCdefi(batches,f);
     if(prior?.rows.length)situation(prior.rows,prior.year,prior.horizon);
     metrics('VII.2  /  Secteurs d’activité à 6 mois',S.distribution(a.filter(S.employed),r=>r.sector));
   }
 }else if(page==='onisep'){
   for(const spec of S.onisep(rows)){
     const lines=[['Codification Onisep',spec.code,'',''],['Réponses valides','',spec.n,'']];
     const metric=(type,x)=>[type,x.name,x.d?x.n:null,rate(x.n,x.d)];
     for(const x of spec.sectors)lines.push(metric('Secteur · base '+x.d,x));
     if(!spec.sectors.length)lines.push(['Secteurs à 5 % ou plus',spec.base?'Aucun secteur à ce seuil':'Non renseigné',null,null]);
     lines.push(metric('Lieu · base '+spec.geo.d,spec.geo));
     for(const x of spec.times)lines.push(metric('Délai · base '+x.d,x));
     lines.push(['Salaire brut annuel moyen',spec.salary==null?'Non disponible':spec.salary.toLocaleString('fr-FR')+' €',spec.salary==null?'':spec.payCount,'']);
     push(spec.name,['Rubrique','Résultat ou modalité','Effectif','Part'],lines,[135,230,58,58],[3]);
   }
 }else if(page==='mob'){
   for(const v of S.mobility(rows))metrics(v.code+'  /  '+v.name,v.items);
   const tab=Sgroups(rows).map(([name,rs])=>[name,rs.length,...S.mobility(rs).map(x=>x.known?x.n:null)]);
   push('Mobilités par filière',['Filière','Diplômés','Études','Stages','Double diplôme'],tab,[180,64,58,60,100]);
   for(const [name,part] of Sgroups(rows)){
     if(part.length===rows.length)break;
     metrics(name,S.mobility(part).flatMap(v=>v.items.map(x=>({...x,code:v.code}))),true);
   }
 }
 const fixes=batches.filter(b=>b.horizon===f.horizon&&b.year===f.year).flatMap(b=>b.issues||[]).filter(i=>i.corrected).length;
 const alerts=batches.filter(b=>b.horizon===f.horizon&&b.year===f.year).flatMap(b=>b.issues||[]).filter(i=>!i.corrected).length;
 if(alerts)data.notes.push('Points restant à contrôler sur la vague complète : '+alerts+'. Les valeurs manquantes ou invalides sont exclues des calculs concernés.');
 if(fixes)data.notes.push('Corrections manuelles effectuées dans cette vague : '+fixes+'.');
 return data;
}
function Sgroups(rows){
 const names=S.unique(rows.map(r=>r.spec+' · '+r.track));
 return names.map(n=>[n,rows.filter(r=>r.spec+' · '+r.track===n)]);
}
function toExcel(data){
 const table=[['Trajectoires',data.title],['Polytech Lyon',data.label],['Origine',data.demo?'Démonstration fictive':'Import Excel'],['Population',data.rows],['Réponses / diplômés retenus',data.n],['Lecture','N/D = donnée indisponible. Les parts sont calculées sur les réponses utiles à chaque champ.']];
 data.notes.forEach(n=>table.push(['Méthode',n]));
 const sheets=[{name:'Périmètre',rows:table,widths:[32,96]}];
 data.blocks.forEach((b,i)=>{
   const name=String(i+1).padStart(2,'0')+' '+b.title.replace(/[\\/?*:\[\]]/g,' ').replace(/\s+/g,' ');
   sheets.push({name:name.slice(0,31),rows:[b.head,...b.body.map(row=>row.map(x=>x??'N/D'))],percent:b.percent,widths:b.widths.map(w=>Math.max(14,Math.round(w/4.2)))});
   table.push(['Feuille '+(i+1),b.title]);
 });
 return Classeur.write(sheets);
}
G.Rapports={report,titles,def,tones,display,toExcel};
})(globalThis);
