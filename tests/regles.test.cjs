'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../dist/js/regles.js');
const R=globalThis.Regles;
const rows=[
 {status:'job',sex:'H',location:'fr',contract:'cdi',position:'cadre',first:true,delayNow:0},
 {status:'job',sex:'F',location:'abroad',contract:'cdd',delayFirst:2},
 {status:'job',sex:'F',location:'conflict',contract:''},
 {status:'phd',sex:'H'}, {status:'vie',sex:'F'}, {status:'study',sex:'H'}, {sex:'F',status:''}
];
const config=()=>({format:'trajectoires-regles',version:1,rules:R.examples().map((r,i)=>({...r,id:'perso-'+i}))});
test('Les exemples reproduisent les bases et les seuils attendus',()=>{
 R.load(config());
 assert.deepEqual(R.metrics(rows).map(m=>[m.n,m.d]),[[5,6],[1,2],[1,2],[1,1],[6,7],[1,2]]);
 const m=R.metrics(rows)[0];assert.deepEqual([m.h,m.f,m.dh,m.df],[2,3,3,3]);
});
test('Les règles enregistrées sont portables et indépendantes des réponses',()=>{
 R.load(config());const data=R.save();data.rules[0].active=false;
 assert.equal(R.list()[0].active,true);R.load(JSON.parse(JSON.stringify(data)));
 assert.equal(R.metrics(rows).length,5);assert.equal(R.list().length,6);
 assert.equal(R.metrics([])[0].d,0);assert.ok(!JSON.stringify(R.save()).includes('"rows"'));
});
test('Une importation invalide ne modifie pas les règles existantes',()=>{
 R.load(config());const before=R.save();
 for(const change of [r=>r.criteria[0].field='__proto__',r=>r.criteria[0].op='constructor',r=>r.name='<svg>',r=>r.base='absent',r=>r.active='false',r=>r.criteria=[]]){
   const file=config();change(file.rules[0]);assert.throws(()=>R.load(file));assert.deepEqual(before,R.save());
 }
});
test('Les conditions combinées par ET et les bases explicites restent indépendantes',()=>{
 const data=config(),r=data.rules[0];r.match='all';r.criteria=[{field:'status',op:'eq',value:'job'},{field:'location',op:'eq',value:'fr'}];R.load(data);
 const result=R.metrics(rows)[0];assert.deepEqual([result.n,result.d],[1,6]);
});

const fi014=()=>structuredClone(require('../exemples/FI014.json'));
const pilot=['job','phd','vie','seek','study',''].map((status,i)=>({status,sex:i%2?'H':'F',secret:'Code-individuel-'+i}));
const scope={rows:pilot,label:'Démo · promotion test · 6 mois · toutes voies',horizon:6};

test('T15 • Les six cas de recette donnent FI014 = 1 à six mois, puis 2 si les thèses sont incluses',()=>{
 R.load(fi014());
 const [a]=R.metrics(pilot,6);
 assert.deepEqual([a.n,a.d,a.revision,a.requester,a.code],[1,5,1,'CTI','FI014']);
 assert.match(a.info,/CTI · FI014 · v1 · 6 mois/);
 assert.equal(R.metrics(pilot,18).length,0);
 assert.equal(R.metrics(pilot).length,0);
 const draft=R.list()[0];
 draft.match='any';draft.criteria.push({field:'status',op:'eq',value:'phd'});
 const v2=R.record(draft,scope);
 const [b]=R.metrics(pilot,6);
 assert.deepEqual([b.n,b.d,b.revision],[2,5,2]);
 assert.equal(v2.history[0].result.n,1);
 assert.equal(v2.result.n,2);
 R.record({...v2,active:false},scope);
 assert.equal(R.metrics(pilot,6).length,0);
 const disabled=R.list()[0];
 assert.equal(disabled.revision,3);assert.equal(disabled.result,null);
 assert.deepEqual(disabled.history.map(x=>[x.revision,x.result.n,x.result.d]),[[1,1,5],[2,2,5]]);
 R.record({...disabled,active:true},scope);
 assert.deepEqual(R.list()[0].history.map(v=>v.active),[true,true,false]);
 assert.equal(R.metrics(pilot,6)[0].revision,4);
});

test('T13 • Un ancien relevé reste attaché à son périmètre, même après un changement de filtres',()=>{
 R.load({...fi014(),rules:[]});
 const first=R.record(fi014().rules[0],scope);
 assert.equal(first.revision,1);assert.equal(first.result.total,6);
 const newer=R.record({...first,name:'Études hors thèses'},{rows:pilot.slice(0,2),horizon:6,label:'Autre sélection'});
 assert.equal(newer.result.d,2);assert.equal(newer.result.n,0);
 assert.deepEqual(newer.history[0].result,first.result);
 const archive=R.save({includeResults:true}),definitions=R.save();
 assert.ok(!JSON.stringify(archive).includes('Code-individuel'));
 assert.ok(!JSON.stringify(definitions).includes('"result"'));
 assert.ok(!JSON.stringify(definitions).includes('Autre sélection'));
 R.load(JSON.parse(JSON.stringify(archive)));assert.deepEqual(R.list()[0],newer);
 const bad=structuredClone(archive); bad.rules[0].history[0].result.n=999;
 assert.throws(()=>R.load(bad));assert.deepEqual(R.list()[0],newer);
 R.load(definitions);assert.equal(R.list()[0].history[0].result,null);
 assert.equal(R.list()[0].revision,2);
});

test('Deux demandeurs peuvent définir différemment un même indicateur',()=>{
 const snapshot=fi014(),copy=structuredClone(snapshot.rules[0]);
 copy.id='perso-alternative';copy.requester='Direction';
 copy.match='any';copy.criteria.push({field:'status',op:'eq',value:'phd'});
 snapshot.rules.push(copy);R.load(snapshot);
 const [a,b]=R.metrics(pilot,6);
 assert.notEqual(a.name,b.name);assert.equal(a.n,1);assert.equal(b.n,2);
 copy.requester='CTI';assert.throws(()=>R.load(snapshot));
 assert.equal(R.list()[1].requester,'Direction');
});

test('Une configuration héritée reste lisible et son historique est contrôlé à l’import',()=>{
 R.load(config());const old=R.list()[0];
 assert.deepEqual([old.requester,old.horizon,old.revision],['Direction',0,1]);
 assert.equal(R.metrics(rows,18).length,6);
 R.record({...old,active:false},scope);
 const before=R.save({includeResults:true});
 for(const change of [r=>r.history[0].id='perso-other',r=>r.history[0].revision=4,r=>r.history[0].requester='<abc>',r=>r.horizon=4,r=>r.savedAt='hier',r=>r.history[0].criteria[0].field='constructor']){
   const file=structuredClone(before);change(file.rules[0]);assert.throws(()=>R.load(file));assert.deepEqual(R.save({includeResults:true}),before);
 }
});
