'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
for(const part of ['vendor/pdf-lib','js/classeur','js/import','js/indicateurs','js/rapports','js/pdf','js/demo','js/regles','js/vues'])require('../dist/'+part+'.js');
const S=Stats,V=Vues,f={year:2022,horizon:6,spec:'',track:'',sex:''},p=Rapports.def;
const data=(async()=>{
 const batches=[];
 for(const [name,bytes] of Object.entries(Exemples))batches.push(...(await ImportExcel.read(Buffer.from(bytes,'base64'),name)).batches);
 return batches;
})();
test('Les 3 maquettes utilisent la même promotion et les chiffres du support PDF',async()=>{
 const m=V.model(await data,f);
 assert.deepEqual(m.snap.metrics.map(x=>[x.n,x.d]),[[169,195],[195,232],[116,155],[28,161]]);
 assert.deepEqual(m.snap.metrics.map((x,i)=>V.delta(x,m.previous.metrics[i],'percent')),['+6,6 pts','+1,0 pt','-3,8 pts','+2,1 pts']);
 assert.deepEqual(m.quick.map(x=>[x.n,x.d]),[[169,195],[92,161],[116,155]]);
 assert.deepEqual(m.delay.map(x=>x.n),[54,70,16,21]);
 assert.deepEqual(m.kinds.map(x=>x.n),[116,28,11]);
 assert.deepEqual(m.sectors.map(x=>x.n),[25,24,20,19,18]);
 assert.deepEqual(m.sex.map(x=>x.employed),[62,107]);
});
test('Un écart manquant est indisponible et les filtres sont appliqués aux deux promotions',async()=>{
 const batches=await data,k={...f,spec:'Informatique',track:'FISE',sex:'F'};
 const m=V.model(batches,k);
 assert.equal(m.previous.total,S.select(batches,{...k,year:2021}).length);
 assert.equal(m.sex.length,1);assert.equal(m.bySpec.length,1);
 assert.equal(V.report(batches,{...f,year:2020},p,true,'B',[]).blocks[0].body[0][3],null);
 assert.equal(V.delta(m.snap.metrics[0],undefined,'count'),'N/D');
 assert.equal(V.delta({n:4,d:6},{n:1,d:3},'count'),'+3');
 assert.equal(V.evolution({n:0,d:0},{n:4,d:4},'percent'),null);
});
test('Les vues et les combinaisons se relisent en PDF et en Excel dans l’ordre choisi',async()=>{
 const batches=await data;
 for(const view of ['A','B','C','M']){
   const rule=Regles.examples()[2];
   Regles.load({...Regles.save(),rules:[{...rule,id:'perso-deux'}]});
   const custom=Regles.metrics(S.select(batches,f));
   const prefs={...p,unit:view==='B'?'count':'percent',split:view!=='B'};
   const d=V.report(batches,f,prefs,true,view,['A1','B3','C2','A1','inconnu'],custom);
   if(view==='M')assert.deepEqual(d.blocks.map(x=>x.title.slice(0,2)),['A1','B3','C2','In','Dé']);
   if(view==='B')assert.equal(d.blocks[0].body[0][3],24);
   if(view==='C')assert.equal(d.metrics,undefined);
   for(const b of d.blocks){
     assert.equal(b.widths.length,b.head.length);
     for(const row of b.body)assert.equal(row.length,b.head.length);
   }
   const xl=await Classeur.read(Rapports.toExcel(d));
   assert.equal(xl.length,d.blocks.length+1);
   assert.ok(xl.at(-1).rows[1].cells[1].includes('2 mois'));
   const pdf=await PDFLib.PDFDocument.load(await Rapports.toPDF(d));
   assert.ok(pdf.getPageCount()>0);assert.equal(pdf.getTitle(),d.title+' - 2022');
 }
});
test('Masquer A2 en synthèse ne le retire pas d’une composition explicite',async()=>{
 const batches=await data,prefs={...p,sections:[false,true,false,false]};
 assert.deepEqual(V.ids('A',[],prefs),['A1','A3']);
 const d=V.report(batches,f,prefs,true,'M',['A2','C4']);
 assert.equal(d.blocks.length,2);assert.equal(d.blocks[0].body.length,6);
 assert.equal(d.blocks[1].body.length,5);assert.equal(d.metrics,undefined);
});
test('Bornes du délai et absence de délai, thèses et volontariat',()=>{
 const rows=[0,1,1.5,2,3,3.5,6,6.1,null].map((delayFirst,i)=>({delayFirst,sex:'F',spec:'Mathématiques',status:i<2?'phd':'vie'}));
 rows.push({sex:'F',spec:'Mathématiques',status:'seek',delayFirst:0});
 const m=V.model([{...f,rows}],f);
 assert.deepEqual(m.delay.map(x=>x.n),[1,4,2,1]);assert.equal(m.quick[1].n,3);
 assert.equal(m.kinds[0].d,0);assert.equal(m.quick[1].d,8);
});
