'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
require('../dist/vendor/pdf-lib.js');
for(const part of ['indicateurs','designs','formulaires'])require('../dist/js/'+part+'.js');
const rows=[{spec:'Informatique',track:'FISE',status:'job',sex:'H',location:'fr',contract:'cdi',sector:'Commerce',delayFirst:2}];
const batches=[{year:2022,horizon:6,rows},{year:2021,horizon:18,rows},{year:2022,horizon:0,rows:[{spec:'Mathématiques appliquées',track:'FISE',work:6,school:4.5,sex:'F'}]}];
test('Cinq designs compatibles avec la sélection et les anciens liens',()=>{
 assert.equal(Designs.read('#M-A1-B2'),'D1');
 assert.equal(Designs.styles.length,5);
 for(const [code] of Designs.styles){
  assert.equal(Designs.read('#M-A1-C2-'+code),code);
  Designs.picker(code,(_,s)=>{
   assert.equal(s.match(/data-act="design"/g).length,5);
   assert.ok(s.includes('data-value="'+code+'" aria-pressed="true"'));
  });
 }
});
test('Import – une explication et une cellule quand elle existe',()=>{
 const b={sheet:'Source',columns:{delayFirst:'G',volunteer:'V'}};
 assert.match(Formulaires.alertText(b,{msg:'Source • Délai négatif (-3 mois).',field:'delayFirst',line:9}),/G9 .* -3 mois exclu/);
 assert.match(Formulaires.alertText(b,{msg:'Type de volontariat absent.',line:5}),/V5/);
 assert.match(Formulaires.alertText(b,{msg:'Colonnes facultatives absentes (salaire).'}),/Onisep/);
});
for(const [key,n] of Object.entries({cti:7,mob:4,cdefi:6,onisep:2})){
 test(key+' – pagination, format et contrôle de campagne',async()=>{
   await assert.rejects(Formulaires.pdf(key,[{year:2020,horizon:6,rows}]),/Aucune enquête/);
   await assert.rejects(Formulaires.pdf(key,batches),/Chargez les modèles/);
   if(process.env.MODELES_PDF){
    const sample=require('node:fs').readFileSync(process.env.MODELES_PDF);
    await Formulaires.loadModels(new Blob([sample]));
    const doc=await PDFLib.PDFDocument.load(await Formulaires.pdf(key,batches));
    const blank=await PDFLib.PDFDocument.load(JSON.parse(sample)[key]);
    assert.equal(doc.getPageCount(),n);
    assert.deepEqual(doc.getPages().map(p=>p.getSize()),blank.getPages().map(p=>p.getSize()));
    Formulaires.clear();
   }
 });
}
test('Refuser les modèles modifiés',async()=>{
 await assert.rejects(Formulaires.loadModels(new Blob(['{}'])),/non reconnus/);
});
