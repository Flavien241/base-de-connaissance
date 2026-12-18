'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {start,report}=require('../services/server.cjs');

const filters={year:2022,horizon:6,spec:'',track:'FISE',sex:''};
const fixture=count=>Classeur.write([{name:'Promo 2022 à 6 mois',rows:[
  ['Code','Promotion','Spécialité','Formation','Genre','Réponse','Situation'],
  ...Array.from({length:count},(_,i)=>['PRIVE-'+i,2022,'Informatique','FISE','F','Oui','En activité professionnelle'])
]}]);
async function connect(t) {
  const {server,url,passwords}=await start(0);
  t.after(()=>server.close());
  async function call(path,token='',data={},status=200){
    const res=await fetch(url+'/'+path,{method:'POST',headers:{authorization:token,'X-Trajectoires':'local'},
      body:data instanceof Uint8Array?data:JSON.stringify(data)});
    assert.equal(res.status,status,path);
    if(res.headers.get('content-type').includes('json'))return res.json();
    return new Uint8Array(await res.arrayBuffer());
  }
  async function login(name){return (await call('login','',{name,password:passwords[name]})).token;}
  return {call,login,url};
}

test('T14, T18 · Connexion, périmètres côté serveur, refus des opérations interdites et déconnexion',async t=>{
  const {call,login,url}=await connect(t);
  for(const path of ['/','/client.js','/style.css','/dm.woff','/bold.woff']){
    const r=await fetch(url+path);assert.equal(r.status,200);assert.ok((await r.arrayBuffer()).byteLength>50);
  }
  assert.equal((await fetch(url+'/server.cjs')).status,404);
  await call('state','',{},401);
  await call('login','',{name:'admin',password:'incorrect'},401);
  const a=await login('etudes'),b=await login('apprentissage');
  const filter={wave:'2022-6'};
  const x=await call('result',a,filter),y=await call('result',b,filter);
  assert.equal(x.snapshot.f.track,'FISE');assert.equal(y.snapshot.f.track,'FISA');
  assert.notEqual(x.snapshot.rows,y.snapshot.rows);
  for(const endpoint of ['model','import','history','demo','observations'])await call(endpoint,a,{},403);
  await call('result',a,{...filter,track:'FISA'},403);
  await call('result',b,{...filter,track:''},403);
  await call('export',b,{id:x.id,format:'pdf'},403);
  await call('review',a,{id:y.id},403);
  await call('logout',a);
  await call('state',a,{},401);
});

test('T20, T23 · Historique des modèles, résultats et exports immuables pour la session',async t=>{
  const {call,login}=await connect(t),admin=await login('admin'),a=await login('etudes');
  const input={wave:'2022-6',sex:'F',spec:'Informatique'};
  const before=await call('result',a,input);
  assert.equal(before.snapshot.f.sex,'F');
  assert.equal(before.snapshot.f.spec,'Informatique');
  assert.match(before.snapshot.notes.join(' '),/Lot 1.*fiches v1.*Modèle v1/);
  const pdf=await PDFLib.PDFDocument.load(await call('export',a,{format:'pdf',id:before.id}));
  assert.ok(pdf.getPageCount()>0);
  await call('model',admin,{threshold:1,methodsFirst:true},400);
  const v=await call('model',admin,{threshold:4,methodsFirst:true});
  assert.equal(v.version,2);
  const after=await call('result',a,input);
  assert.match(after.snapshot.blocks[0].title,/Méthodes/);
  assert.match(after.snapshot.notes.join(' '),/Modèle v2/);
  await call('export',a,{format:'xlsx',id:before.id},403);
  const archive=await call('review',admin,{id:before.id});
  assert.deepEqual(archive,before);
  const entries=await call('history',admin);
  assert.equal(entries.length,2);
  assert.equal(entries.find(e=>e.id===before.id).downloads,1);
});

test('T21 · Seuil fictif de trois appliqué à la consultation, à la trace et aux exports',async t=>{
  const {call,login}=await connect(t),admin=await login('admin'),a=await login('etudes');
  for(const n of [1,2,3]){
    await call('import',admin,fixture(n));
    const {snapshot,id}=await call('result',a,{wave:'2022-6'});
    const expected=n<3?'Masqué':3;
    assert.equal(snapshot.rows,expected);assert.equal(snapshot.n,expected);
    assert.ok(!JSON.stringify(snapshot).includes('PRIVE-'));
    assert.equal(snapshot.blocks[0].body[0][2],expected);
    const sheets=await Classeur.read(await call('export',a,{id,format:'xlsx'}));
    assert.equal(String(sheets[1].rows[1].cells[2]),String(expected));
    const pdf=await PDFLib.PDFDocument.load(await call('export',a,{id,format:'pdf'}));
    assert.ok(pdf.getPageCount()>0);
    if(n<3){
      assert.ok(snapshot.blocks[0].body.every(line=>line.slice(2).every(v=>v==='Masqué')));
      assert.match(snapshot.notes[1],/Population Masqué.*valides Masqué/);
    }
  }
  await call('import',admin,Buffer.from('illisible'),400);
  assert.equal((await call('state',admin)).source.version,4);
  await call('demo',admin);
  assert.ok((await call('state',admin)).source.demo);
});

test('T11, T21 · Base vide et petits numérateurs sur un groupe plus grand',()=>{
  const wave={...filters,rows:[]};
  const get=()=>report(wave,filters,{label:'Test',version:1,demo:1},{threshold:3,version:1});
  assert.equal(get().blocks[0].body[0][2],null);
  for(const n of [1,2,3]){
    wave.rows=Array.from({length:10},(_,i)=>({track:'FISE',status:i<n?'phd':'job',sex:'F'}));
    const line=get().blocks[0].body.find(row=>row[0]==='FI012');
    assert.equal(line[2],n<3?'Masqué':3);
    assert.equal(line[5],n<3?'Masqué':0.3);
  }
});

if(process.env.BASES_POLYTECH)test('T12, T18 · Cinq vagues locales avec les trois profils, sans inscription des données dans le dépôt',async t=>{
  const {call,login}=await connect(t);
  const bytes=await require('node:fs/promises').readFile(require('node:path').join(process.env.BASES_POLYTECH,'Base_insertion_promos_2020_a_2022.xlsx'));
  const admin=await login('admin');
  await call('import',admin,bytes);
  const {waves}=await call('state',admin);
  assert.equal(waves.length,5);
  for(const name of ['admin','etudes','apprentissage']){
    const user=await login(name);
    for(const wave of waves){
      const {id,snapshot}=await call('result',user,{wave:wave.id});
      const doc=await PDFLib.PDFDocument.load(await call('export',user,{id,format:'pdf'}));
      assert.ok(doc.getPageCount());
      const xl=await Classeur.read(await call('export',user,{id,format:'xlsx'}));
      const rows=snapshot.blocks[0].body;
      for(let i=0;i<rows.length;i++){
        for(const j of [0,2,3,4])assert.equal(String(xl[1].rows[i+1].cells[j]),String(rows[i][j]??'N/D'));
      }
    }
  }
});
