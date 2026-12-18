'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
for(const part of ['vendor/pdf-lib','js/classeur','js/import','js/indicateurs','js/rapports','js/pdf','js/demo'])require('../dist/'+part+'.js');
const S=Stats;
const ins=['Code','Promotion','Spécialité','Genre','Réponse','Situation','Type d’études','Délai premier emploi','Contrat actuel','Pays','Département'];
const row=(k,...cells)=>[k,2022,'Informatique','F','Oui',...cells];
const book=(rows,head=ins)=>Classeur.write([{name:'Promo 2022 à 6 mois',rows:[head,...rows]}]);
const read=async bytes=>(await ImportExcel.read(bytes,'data.xlsx')).batches[0];
const job='En activité professionnelle';
const f={year:2022,horizon:6,spec:'',track:'',sex:''};
test('Seuils, non-réponses et CDI sur le bon dénominateur',async()=>{
 const b=await read(book([row(1,job,'',0,'CDI','Suisse',99),row(2,job,'',2,'CDD','',69),row(3,"En recherche d'emploi"),[4,2022,'Informatique','H','Non']]));
 assert.deepEqual(S.summary(b.rows).metrics.map(x=>[x.n,x.d]),[[2,3],[3,4],[1,2],[1,2]]);
 assert.equal(S.cti(b.rows,6)[1].n,1);
 assert.equal(S.cti(b.rows,6).find(x=>x.code==='FI007').d,0);
 assert.equal(S.cti(b.rows,6,'actuel').find(x=>x.code==='FI007').n,1);
});
test('Les thèses, dont CIFRE sur CDI, comptent comme emplois une seule fois',async()=>{
 const b=await read(book(['Thèse CIFRE, sur CDI','Thèse académique','Master'].map((k,i)=>row(i,"En poursuite d'études",k))));
 assert.deepEqual(S.cti(b.rows,6).slice(-2).map(m=>m.n),[2,1]);
 assert.equal(S.summary(b.rows).employed,2);
 assert.equal(S.cdefi(b.rows).reduce((a,m)=>a+m.n,0),3);
});
test('Les identifiants en double ne gonflent pas une enquête',async()=>{
 const b=await read(book([row('XX-TEST',job),row('XX-TEST',job)]));
 assert.equal(b.rows.length,1);assert.equal(b.excluded,1);assert.ok(!JSON.stringify(b.rows).includes('XX-TEST'));
});
test('Colonnes réordonnées et pays en conflit puis corrigé',async()=>{
 const b=await read(book([row(2,job,'',1,'CDD','Suisse',69).reverse()],ins.slice().reverse()));
 assert.equal(S.summary(b.rows).metrics[3].d,0);
 ImportExcel.correct(b.issues.find(i=>i.field==='location'),'abroad');
 assert.equal(S.summary(b.rows).metrics[3].n,1);
});
test('Une valeur négative est signalée, jamais convertie en 0',async()=>{
 const b=await read(book([row(1,job,'',-5)]));
 assert.equal(S.delay(b.rows[0]),null);assert.ok(b.issues.some(i=>i.msg.includes('négatif')));
});
test('Les vagues sont indépendantes et les voies restent filtrables',async()=>{
 const b=(await ImportExcel.read(Buffer.from(Exemples['insertion_demo.xlsx'],'base64'),'demo.xlsx')).batches;
 assert.equal(b.length,5);assert.equal(S.select(b,{...f,horizon:18}).length,0);
 const total=S.select(b,f).length;
 assert.equal(total,S.select(b,{...f,track:'FISE'}).length+S.select(b,{...f,track:'FISA'}).length);
 assert.ok(S.select(b,{...f,track:'FISA'}).length>0);
});
test('Les intervalles mobilité sont exclusifs, y compris les valeurs frontières',()=>{
 const rows=[0,1,3,4.5,6,9,18].map(x=>({school:x,work:x,dd:x,sex:'F'}));
 assert.deepEqual(S.mobility(rows).map(m=>m.items.map(x=>x.n)),[[2,1,3],[1,2,1,2],[4,1,1]]);
});
test('Onisep applique le seuil inclusif de 5 % au secteur actuel des actifs et volontaires',()=>{
 const rs=Array.from({length:20},(_,i)=>({track:'FISE',spec:'Informatique',sectorFirst:'Secteur initial',sector:i?'A':'Autre',status:i?'job':'vie'}));
 rs.push({...rs[1],sector:''},{...rs[1],status:'phd'},{...rs[1],track:'FISA'});
 const [sp]=S.onisep(rs);
 assert.deepEqual(sp.sectors.map(x=>[x.name,x.n,x.d]),[['A',19,20],['Autre',1,20]]);
 assert.equal(sp.salary,null);assert.match(sp.code,/FOR.5957/);
 rs.push({...rs[1]});assert.equal(S.onisep(rs)[0].sectors.length,1);
});
test('Onisep classe les délais valides sans chevauchement aux bornes de 1, 3 et 6 mois',()=>{
 const r={track:'FISE',spec:'Mécanique',status:'job'};
 const rs=[0,0.5,1,3,3.5,6,6.5,null].map(delayFirst=>({...r,delayFirst}));
 rs.push({...r,status:'seek',first:true,delayNow:1},{...r,first:false,delayNow:0},
  {...r,status:null,delayFirst:0},{...r,first:true,delayFirst:3,delayNow:0});
 assert.deepEqual(S.onisep(rs)[0].times.map(x=>[x.n,x.d]),[[2,9],[4,9],[2,9],[1,9]]);
});
test('CDEFI conserve une seule vague de la promotion précédente, à 12 puis 15 puis 18 mois',()=>{
 const batch=(year,horizon,k)=>({year,horizon,issues:[],rows:Array.from({length:k},()=>({status:'job',sex:'F'}))});
 const list=[batch(2022,6,5),batch(2020,12,10)];
 const report=()=>Rapports.report('cdefi',list,f);
 assert.match(report().notes[0],/Comparaison indisponible/);
 for(const [h,k] of [[18,3],[15,2],[12,1]]){
   list.push(batch(2021,h,k));
   const data=report(),blocks=data.blocks.filter(b=>b.title.startsWith('VII.1'));
   assert.equal(blocks.length,2);
   assert.match(blocks[1].title,new RegExp(h+' mois · 2021'));
   assert.deepEqual(blocks.map(b=>b.body[0].at(-2)),[5,k]);
   if(h===18)assert.match(data.notes[0],/2021.*18 mois.*confirmer.*12-15 mois/);
   else assert.doesNotMatch(data.notes.join(' '),/18 mois/);
 }
 const direct=Rapports.report('cdefi',list,{...f,year:2021,horizon:18});
 assert.match(direct.notes[0],/2021.*18 mois.*confirmer.*12-15 mois/);
 assert.equal(direct.blocks.length,2);
 list.at(-1).rows[0].sex='H';
 const filtered=Rapports.report('cdefi',list,{...f,sex:'F'});
 assert.match(filtered.notes[0],/2021 à 12 mois.*Aucune ligne/);
 assert.equal(filtered.blocks.filter(b=>b.title.startsWith('VII.1')).length,1);
});
test('Une entrée illisible et un classeur sans colonnes nécessaires sont refusés',async()=>{
 await assert.rejects(read(Buffer.from('pas un xlsx')));
 await assert.rejects(read(book([['Informatique','Oui']],['Spécialité','Réponse'])),/manquante/);
});
test('Les 5 sorties PDF et Excel sont relisibles, avec un périmètre et une base',async()=>{
 const list=[];
 for(const [name,s] of Object.entries(Exemples))list.push(...(await ImportExcel.read(Buffer.from(s,'base64'),name)).batches);
 for(const page of Object.keys(Rapports.titles)){
   const selection={...f,horizon:page==='mob'?0:6,track:page==='onisep'?'FISE':''};
   const data=Rapports.report(page,list,selection,Rapports.def,true);
   const xl=await Classeur.read(Rapports.toExcel(data));
   assert.equal(xl.length,data.blocks.length+1);assert.match(xl[0].rows[1].cells[1],/2022/);
   const pdf=await PDFLib.PDFDocument.load(await Rapports.toPDF(data));assert.ok(pdf.getPageCount()>0);
   assert.equal(pdf.getTitle(),data.title+' - 2022');
 }
});
test('Les contenus importés restent du texte dans Excel',async()=>{
 const val='=1+1';
 const data=Classeur.write([{name:'Essai',rows:[['Champ'],[val]]}]);
 assert.ok(!new TextDecoder().decode(data).includes('<f>'));
 assert.equal((await Classeur.read(data))[0].rows[1].cells[0],val);
});
