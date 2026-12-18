/* Scénarios du plan de recette de l'équipe. Aucune valeur privée attendue dans Git. */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
for(const part of ['vendor/pdf-lib','js/classeur','js/import','js/indicateurs','js/rapports','js/pdf','js/vues','js/regles'])require('../dist/'+part+'.js');
const S=Stats, R=Rapports;
const f={year:2022,horizon:6,spec:'',track:'',sex:''};
const demo=async()=>{
 const rows=[
   ['Code','Promotion','Spécialité','Genre','Réponse','Situation','Type d’études','Formation','Type de volontariat'],
   ['P01',2022,'Informatique','F','Oui','En activité professionnelle','','FISE'],
   ['P02',2022,'Informatique','H','Oui','En poursuite d’études','Thèse académique','FISE'],
   ['P03',2022,'Informatique','F','Oui','En volontariat','','FISE','VIE'],
   ['P04',2022,'Informatique','H','Oui','En recherche d’emploi','','FISE'],
   ['P05',2022,'Informatique','H','Oui','En poursuite d’études','Master','FISE'],
   ['P06',2022,'Informatique','F','Non','','','FISE']
 ];
 return (await ImportExcel.read(Classeur.write([{name:'Promo 2022 à 6 mois',rows}]),'pilote.xlsx')).batches;
};
test('T06 à T08 · Six lignes du cahier des charges, du classeur au formulaire CTI',async()=>{
 const batches=await demo(),rows=S.select(batches,f),m=S.cti(rows,6);
 assert.equal(rows.length,6);assert.equal(S.valid(rows).length,5);
 for(const [code,n] of [['FI001',3],['FI005',1],['FI012',1],['FI014',1]]){
   const item=m.find(x=>x.code===code);assert.deepEqual([item.n,item.d],[n,5]);
 }
 assert.equal(S.cdefi(rows).find(v=>v.name.startsWith('Volontariat international')).n,1);
});
test('T11 et T17 · Une sélection vide ou des champs absents ne créent pas un résultat nul',async()=>{
 const b=await demo();
 const d=R.report('cti',b,{...f,track:'FISA'});
 assert.equal(d.rows,0);assert.equal(d.n,0);
 assert.ok(d.blocks[0].body.every(r=>r.at(-1)===null&&r.at(-3)===null));
 const real=R.report('cti',b,f);
 assert.equal(real.blocks[0].body.find(row=>row[0]==='FI007').at(-3),null);
 assert.equal(real.blocks[0].body.find(row=>row[0]==='FI005').at(-3),1);
});
test('T12, T16 et T23 · IX-D6, filtre, version, lignes écartées et bases H/F jusque dans Excel',async()=>{
 const b=await demo(),d=R.report('cti',b,{...f,sex:'F'},R.def,true);
 const ix=d.blocks.find(v=>v.title.includes('IX-D6'));
 const trace=d.blocks.find(v=>v.title.startsWith('Trace'));
 assert.equal(ix.body.length,8);
 assert.deepEqual(ix.body[0],['IX-D6-1','FISE','FI001',2,2,0,2,0,2]);
 assert.deepEqual(trace.body[0].slice(0,5),['FI001','E, F, G',2,1,2]);
 assert.match(d.notes.join(' '),/modèle de travail v1/);
 const xl=await Classeur.read(R.toExcel(d));
 assert.match(xl[0].rows[1].cells[1],/Femmes/);
 assert.deepEqual(xl[d.blocks.indexOf(ix)+1].rows[1].cells,ix.body[0].map(String));
 assert.ok((await PDFLib.PDFDocument.load(await R.toPDF(d))).getPageCount()>0);
});
test('T10 · Différencier aucun séjour et durée manquante, pour les lignes et la synthèse',async()=>{
 const scope={...f,horizon:0};
 const b={...scope,issues:[],kind:'mob',rows:[{spec:'Mécanique',track:'Cpro',sex:'F',work:0,school:0,dd:null}]};
 const d=R.report('mob',[b],scope);
 assert.deepEqual(d.blocks[1].body[0].slice(1),[0,0,0,0,null]);
 assert.deepEqual(d.blocks[2].body[0].slice(1),[null,null,null,null,null]);
 assert.deepEqual(d.blocks[3].body[0].slice(1),[1,0,0,null]);
 const xl=await Classeur.read(R.toExcel(d));
 assert.deepEqual(xl[2].rows[1].cells.slice(1),['0','0','0','0','N/D']);
 assert.deepEqual(xl[3].rows[1].cells.slice(1),Array(5).fill('N/D'));
});
test('CDEFI · Ne pas présenter un volontariat civil comme international, ni compter deux fois une situation',()=>{
 const rows=[{status:'vie',volunteer:'international'},{status:'vie',volunteer:'civil'},{status:'vie',volunteer:''},{status:'job',volunteer:'international'}];
 const d=S.cdefi(rows);
 assert.deepEqual(d.slice(0,3).map(x=>x.n),[1,1,2]);
 assert.equal(d.reduce((a,m)=>a+m.n,0),4);
});
test('T19 · Le contrôle croisé compare des groupes sans fusionner les personnes',()=>{
 const i={kind:'ins',...f,rows:[{spec:'A',sex:'F'},{spec:'B',sex:'F'}]};
 const m={kind:'mob',...f,horizon:0,rows:[{spec:'A',sex:'H'},{spec:'B',sex:'F'}]};
 assert.deepEqual(Vues.reconcile([i,m])[0].body,[['A','F',1,0,1],['A','H',0,1,-1]]);
});
if(process.env.BASES_POLYTECH)test('Intégration privée · deux classeurs, cinq enquêtes et dix-neuf paires d’exports',async()=>{
 const batches=[],dir=process.env.BASES_POLYTECH;
 for(const name of ['Base_insertion_promos_2020_a_2022.xlsx','Base_mobilite_inscrits_promo_2022.xlsx']){
   const {batches:loaded}=await ImportExcel.read(await fs.readFile(path.join(dir,name)),name);
   batches.push(...loaded);
 }
 assert.deepEqual(batches.map(b=>[b.year,b.horizon]),[[2020,6],[2020,18],[2021,6],[2021,18],[2022,6],[2022,0]]);
 assert.equal(batches[0].columns.country,'BZ');
 assert.equal(batches[4].columns.country,'CA');
 assert.equal(Vues.reconcile(batches)[0].ins,Vues.reconcile(batches)[0].mob);
 // T24. L’identité géographique ne vaut que pour cette sous-population
 // de la source initiale. La comparaison au formulaire reste une revue privée.
 const fise=S.select(batches,{...f,year:2021,horizon:18,spec:'Informatique',track:'FISE'});
 const line=code=>S.cti(fise,18).find(x=>x.code===code).n;
 assert.ok(line('FI002')>0);
 assert.equal(line('FI011')+line('FI010'),line('FI002'));
 let nb=0;
 for(const b of batches){
   const views=b.kind==='mob'?['mob']:['home','cti','cdefi',...(b.horizon===6?['onisep']:[])];
   for(const view of views){
     const filters={...f,year:b.year,horizon:b.horizon,track:view==='onisep'?'FISE':''};
     const d=R.report(view,batches,filters),rs=S.select(batches,filters);
     assert.equal(d.rows,rs.length);assert.equal(d.n,b.kind==='mob'?rs.length:S.valid(rs).length);
     if(view==='cti')assert.equal(d.blocks[0].body[0].at(-3),S.summary(rs).employed);
     const xl=await Classeur.read(R.toExcel(d));assert.equal(xl.length,d.blocks.length+1);
     for(const [i,t] of d.blocks.entries()){
       assert.equal(xl[i+1].rows.length,t.body.length+1);
       for(const [j,row] of t.body.entries())for(const [k,value] of row.entries()){
         if(typeof value==='number')assert.ok(Math.abs(value-xl[i+1].rows[j+1].cells[k])<1e-8);
         if(value===null)assert.equal(xl[i+1].rows[j+1].cells[k],'N/D');
       }
     }
     const pdf=await PDFLib.PDFDocument.load(await R.toPDF(d));assert.ok(pdf.getPageCount()>0);
     assert.equal(pdf.getTitle(),d.title+' - '+b.year);nb++;
   }
 }
 assert.equal(nb,19);
});
test('T24 · Lignes géographiques IX-D6 à 18 mois, séparées par voie et par échéance',async()=>{
 const rows=[
  {status:'job',track:'FISE',location:'fr',spec:'Informatique',sex:'F'},
  {status:'job',track:'FISE',location:'abroad',spec:'Informatique',sex:'H'},
  {status:'seek',track:'FISE',spec:'Informatique',sex:'F'},
  {status:'job',track:'FISA',location:'fr',spec:'Informatique',sex:'H'}
 ];
 const batches=[{year:2031,horizon:18,rows},{year:2032,horizon:6,rows}];
 const d=R.report('cti',batches,{...f,year:2031,horizon:18});
 const cells=d.blocks.find(b=>b.title.includes('IX-D6')).body;
 const field=key=>cells.find(x=>x[0]==='IX-D6-'+key).slice(3,5);
 assert.deepEqual(field(11),[2,3]);assert.deepEqual(field(14),[1,2]);assert.deepEqual(field(15),[1,2]);
 assert.deepEqual(field(33),[1,1]);assert.deepEqual(field(34),[0,1]);
 assert.equal(field(14)[0]+field(15)[0],field(11)[0]);
 assert.ok(!cells.some(r=>r[0]==='IX-D6-1'));
});
test('Les volontariats à confirmer sont signalés dans la restitution CTI',()=>{
 const rows=[{status:'vie',volunteer:'civil',spec:'Informatique',track:'FISA',sex:'F'}];
 const d=R.report('cti',[{...f,rows}],f);
 assert.ok(d.notes.some(n=>n.includes('avant de déclarer des VIE')));
});
