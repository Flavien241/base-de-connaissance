'use strict';
// Démonstration isolée. Aucun identifiant, fichier ou résultat écrit sur disque.
const { createServer } = require('node:http');
const { DatabaseSync } = require('node:sqlite');
const { randomBytes, randomUUID } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
for (const part of ['vendor/pdf-lib','js/classeur','js/import','js/indicateurs','js/rapports','js/pdf','js/demo'])
  require('../dist/'+part+'.js');

const DEMO = Buffer.from(Exemples['insertion_demo.xlsx'],'base64');
const SPEC = ['Informatique','Génie biomédical','Génie industriel','Matériaux','Mathématiques appliquées','Mécanique'];
const ACCOUNTS = {
  admin: { role:'Administration', track:'' },
  etudes: { role:'Service des études', track:'FISE' },
  apprentissage: { role:'Service apprentissage', track:'FISA' }
};
const METHODS = 'CTI · fiches v1';
const MASK = 'Masqué';
const fail = (status,message) => { throw Object.assign(new Error(message), {status}); };
const limited = (value, threshold) => value > 0 && value < threshold;

// Conserver uniquement les variables exploitées par le formulaire.
// Les noms libres de fichier, feuille et spécialité ne sont jamais renvoyés aux lecteurs.
async function normalize(bytes) {
  const {batches} = await ImportExcel.read(bytes, 'insertion.xlsx');
  const keys = new Set();
  return batches.map(b => {
    const id = b.year+'-'+b.horizon;
    if (b.kind!=='ins' || keys.has(id)) fail(400,'Une seule feuille d’insertion par promotion et échéance est attendue.');
    keys.add(id);
    const rows = b.rows.map(r => ({
      spec:SPEC.includes(r.spec)?r.spec:'Autre', track:r.track, sex:r.sex, status:r.status,
      delayFirst:r.delayFirst, contractFirst:r.contractFirst, positionFirst:r.positionFirst, location:r.location
    }));
    return { id, year:b.year, horizon:b.horizon, rows, alerts:b.issues.length };
  }).sort((a,b)=>b.year-a.year || a.horizon-b.horizon);
}

function report(wave,f,source,model) {
  const rows = Stats.select([wave],f);
  const responses = Stats.valid(rows).length;
  const threshold = model.threshold;
  const small = v => limited(v,threshold);
  const omitted = rows.length-responses;
  const hidden = small(rows.length) || small(responses);
  const population = hidden || small(omitted) ? MASK : rows.length;
  const base = hidden ? MASK : responses;
  const values = Stats.cti(rows,f.horizon,'fiche');
  const notes = [
    source.label+' · Lot '+source.version+' · '+METHODS+' · Modèle v'+model.version+'.',
    'Population '+population+' · Réponses valides '+base+' · Hors réponses valides '+(hidden||small(omitted)?MASK:omitted)+'.',
    'Seuil de démonstration '+threshold+'. Les petits effectifs et les taux associés sont masqués. N/D indique une base absente.',
    'Formulaire de travail. Correspondance des voies et règles métier à confirmer.'
  ];
  if (!rows.length) notes.push('Aucune observation pour les filtres choisis.');
  const result = values.map(x => {
    const conceal = hidden || small(x.d) || small(x.n);
    const other = rows.length-x.d;
    // Si l’effectif complémentaire est petit, ne pas afficher le total exploitable de la ligne.
    const hideBase = conceal || small(other);
    return [
      x.code,x.name,conceal?MASK:(x.d?x.n:null),hideBase?MASK:x.d,
      hideBase?MASK:other,hideBase?MASK:(x.d?x.n/x.d:null)
    ];
  });
  const resultBlock = {
    title:'Résultats et réponses utiles',head:['Code','Indicateur','Retenues','Base','Exclues de la base','Part'],
    body:result,widths:[49,191,55,48,70,53],percent:[5]
  };
  const methodBlock = { title:'Méthodes · '+METHODS, head:['Code','Règle appliquée'],
    body:values.map(x=>[x.code,x.info]), widths:[60,420],percent:[] };
  const blocks = model.methodsFirst ? [methodBlock,resultBlock] : [resultBlock,methodBlock];
  return { title:'Insertion · CTI',page:'cti',label:Stats.label(f),f,blocks,notes,
    n:base,rows:population,tone:'#087c72',demo:!!source.demo };
}

async function body(req, max=8192) {
  const chunks=[]; let size=0;
  for await (const chunk of req) {
    size+=chunk.length;
    if (size>max) fail(413,'Fichier trop volumineux.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
async function json(req) {
  const raw=await body(req);
  try {
    const parsed=JSON.parse(raw);
    if (parsed && !Array.isArray(parsed) && typeof parsed==='object') return parsed;
  } catch {}
  fail(400,'Requête incorrecte.');
}

async function start(port=8787) {
  const db=new DatabaseSync(':memory:');
  db.exec('PRAGMA temp_store=MEMORY; CREATE TABLE lots(version INTEGER PRIMARY KEY,demo INTEGER,label TEXT);'+
    'CREATE TABLE model(version INTEGER PRIMARY KEY,threshold INTEGER,methodsFirst INTEGER);'+
    'CREATE TABLE outputs(id TEXT PRIMARY KEY,owner TEXT,created TEXT,lot INTEGER,model INTEGER,snapshot TEXT);'+
    'CREATE TABLE exports(id TEXT,format TEXT,created TEXT); INSERT INTO model VALUES(1,3,0)');
  const latest = table => db.prepare('SELECT * FROM '+table+' ORDER BY version DESC LIMIT 1').get();
  const passwords=Object.fromEntries(Object.keys(ACCOUNTS).map(name=>[name,randomBytes(12).toString('base64url')]));
  const sessions=new Map();
  let waves;
  async function replace(bytes,demo) {
    const parsed=await normalize(bytes);
    db.prepare('INSERT INTO lots(demo,label) VALUES(?,?)').run(Number(demo),demo?'Données fictives':'Import Excel local');
    waves=parsed;
  }
  await replace(DEMO,true);
  const assets = {
    '/':['text/html; charset=utf-8','index.html'],
    '/style.css':['text/css; charset=utf-8','style.css'],
    '/client.js':['text/javascript; charset=utf-8','client.js'],
    '/dm.woff':['font/woff','../dist/fonts/DMSans_400Regular.woff'],
    '/bold.woff':['font/woff','../dist/fonts/DMSans_700Bold.woff']
  };
  let host;
  const server=createServer(async (req,res)=>{
    const send=(data,status=200,type='application/json; charset=utf-8')=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
        'Referrer-Policy':'no-referrer'});
      res.end(type.startsWith('application/json')?JSON.stringify(data):data);
    };
    try {
      if(req.headers.host!==host || (req.headers.origin && req.headers.origin!=='http://'+host))
        fail(403,'Origine refusée.');
      if(req.method==='GET' && Object.hasOwn(assets,req.url)){
        const [type,file]=assets[req.url];
        return send(readFileSync(join(__dirname,file)),200,type);
      }
      if(req.method!=='POST' || req.headers['x-trajectoires']!=='local') fail(404,'Ressource indisponible.');
      if(req.url==='/login'){
        const {name,password}=await json(req);
        if(typeof name!=='string'||!Object.hasOwn(passwords,name)||password!==passwords[name])fail(401,'Identifiants incorrects.');
        const token=randomBytes(32).toString('hex');
        sessions.set(token,{name,expires:Date.now()+3600000});
        return send({token});
      }
      const token=req.headers.authorization;
      const session=sessions.get(token);
      if(!session || session.expires<=Date.now()){sessions.delete(token);fail(401,'Session terminée. Reconnectez-vous.');}
      const {name}=session,account=ACCOUNTS[name],admin=name==='admin';
      if(req.url==='/logout'){sessions.delete(token);return send({ok:true});}
      if(req.url==='/state'){
        return send({name,...account,source:latest('lots'),model:latest('model'),
          waves:waves.map(w=>({id:w.id,year:w.year,horizon:w.horizon,
            ...(admin?{alerts:w.alerts}:{})})),specs:[...SPEC,'Autre']});
      }
      if(req.url==='/result'){
        const input=await json(req);
        if(!admin && input.track!==undefined && input.track!==account.track)fail(403,'Voie hors périmètre.');
        const wave=waves.find(w=>w.id===input.wave);
        const {spec='',sex=''}=input,track=account.track||input.track||'';
        if(!wave||!['',...SPEC,'Autre'].includes(spec)||!['','H','F','NR'].includes(sex)||!['','FISE','FISA','FC','FISEA','Cpro','NR'].includes(track))
          fail(400,'Filtres inconnus.');
        const f={year:wave.year,horizon:wave.horizon,track,spec,sex};
        const source=latest('lots'),model=latest('model');
        const snapshot=report(wave,f,source,model),id=randomUUID();
        db.prepare('INSERT INTO outputs VALUES (?,?,?,?,?,?)').run(id,name,new Date().toISOString(),source.version,model.version,JSON.stringify(snapshot));
        return send({id,snapshot});
      }
      if(req.url==='/export'||req.url==='/review'){
        const {id,format}=await json(req);
        const row=typeof id==='string' && db.prepare('SELECT * FROM outputs WHERE id=?').get(id);
        if(!row||(!admin && (row.owner!==name || row.model!==latest('model').version ||row.lot!==latest('lots').version)))
          fail(403,'Restitution hors périmètre ou obsolète. Actualisez la sélection.');
        const snapshot=JSON.parse(row.snapshot);
        if(req.url==='/review')return send({id,snapshot});
        if(!['pdf','xlsx'].includes(format))fail(400,'Format inconnu.');
        const bytes=format==='pdf'?await Rapports.toPDF(snapshot):Rapports.toExcel(snapshot);
        db.prepare('INSERT INTO exports VALUES(?,?,?)').run(id,format,new Date().toISOString());
        res.setHeader('Content-Disposition','attachment; filename="CTI-'+snapshot.f.year+'-v'+row.model+'.'+format+'"');
        return send(bytes,200,format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      }
      if(!admin)fail(403,'Accès réservé à l’administration.');
      if(req.url==='/history'){
        return send(db.prepare('SELECT o.id,o.owner,o.created,o.lot,o.model,COUNT(e.id) AS downloads FROM outputs o LEFT JOIN exports e ON e.id=o.id GROUP BY o.id ORDER BY o.rowid DESC').all());
      }
      if(req.url==='/model'){
        const {threshold,methodsFirst}=await json(req);
        if(!Number.isInteger(threshold)||threshold<3||threshold>50||typeof methodsFirst!=='boolean')fail(400,'Seuil attendu entre 3 et 50.');
        db.prepare('INSERT INTO model(threshold,methodsFirst) VALUES(?,?)').run(threshold,Number(methodsFirst));
        return send(latest('model'));
      }
      if(req.url==='/import'||req.url==='/demo'){
        const demo=req.url==='/demo';
        const bytes=demo?DEMO:await body(req,25*1024*1024);
        try{await replace(bytes,demo)}catch{fail(400,'Classeur d’insertion incompatible. Import précédent conservé. Vérifiez les feuilles dans l’outil autonome.');}
        return send({ok:true});
      }
      fail(404,'Ressource indisponible.');
    }catch(error){send({error:error.status?error.message:'Traitement impossible.'},error.status||500);}
  });
  server.on('close',()=>db.close());
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(port,'127.0.0.1',()=>{host='127.0.0.1:'+server.address().port;resolve();});
  });
  return {server,passwords,url:'http://'+host};
}
module.exports={start, report};
if(require.main===module){
  start().then(({url,passwords})=>{
    console.log('Trajectoires • Accès par service\nOuvrir '+url+'\nMots de passe temporaires. Ne pas partager le terminal ni les enregistrer dans Git.');
    for(const [name,password] of Object.entries(passwords))console.log(name.padEnd(16),password);
    console.log('Ctrl+C pour quitter et effacer la session.');
  }).catch(e=>{console.error('Démarrage impossible.',e.code||e.message);process.exitCode=1;});
}
