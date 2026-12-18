'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
for(const part of ['indicateurs','rapports','vues','designs','atelier'])require('../dist/js/'+part+'.js');
const dist=path.resolve(__dirname,'../dist');
test('Le site principal et quatre pages de présentation ont chacun leur mise en page',()=>{
 const pages=Object.entries(Designs.pages);
 assert.equal(pages.length,5);
 assert.equal(Designs.pages.D5.file,'index.html');
 assert.equal(Designs.pages.D5.name,'Projection');
 assert.equal(new Set(pages.map(([,p])=>p.file)).size,5);
 for(const [code,page] of pages){
   const html=fs.readFileSync(path.join(dist,page.file),'utf8');
   assert.match(html,new RegExp('<html lang="fr" data-design="'+code+'"'));
   for(const [,asset] of html.matchAll(/(?:src|href)="(?!data:)([^"]+)"/g)){
     assert.ok(fs.existsSync(path.join(dist,asset)),asset);
   }
 }
 assert.doesNotMatch(fs.readFileSync(path.join(dist,'js/app.js'),'utf8'),/Choisir le design|design-button/);
});
test('Les anciens liens gardent les blocs sans changer de présentation',()=>{
 global.location={hash:'#M-A1-C2-D2',protocol:'file:'};
 global.window={addEventListener(){},scrollTo(){}};
 global.history={replaceState(_a,_b,hash){location.hash=hash}};
 for(const [code,page] of Object.entries(Designs.pages)){
   location.hash='#M-A1-C2-D2';
   global.document={documentElement:{dataset:{design:code}}};
   let notes;
   const a=Atelier({render(){},download:(txt,name)=>notes={txt,name}});
   assert.equal(a.design,code);
   assert.deepEqual(a.mix,['A1','C2']);
   a.handle('view','B');assert.equal(location.hash,'#B-A1-C2');
   assert.equal(a.handle('design','D1'),false);
   a.handle('notes','',Rapports.def);
   assert.ok(notes.name.includes(page.name));
   assert.ok(notes.txt.includes(Designs.label(code)));
 }
});
