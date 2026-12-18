'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const part of ['classeur','import','indicateurs'])require('../dist/js/'+part+'.js');

const name='Sélection fictive 2035 à 6 mois';
const head=['Code','Spécialité','Genre','Réponse','Situation','Type de volontariat','Contrat actuel'];
const row=(id,status='En activité professionnelle',type='',contract='CDI')=>[id,'Calcul','F','Oui',status,type,contract];
const sheet=(body,header=head,title=name)=>({name:title,rows:[header,...body]});
const load=(...sheets)=>ImportExcel.read(Classeur.write(sheets),'essai.xlsx');
const first=async(...sheets)=>(await load(...sheets)).batches[0];

test('T01 · Le champ obligatoire absent est indiqué avec sa feuille',async()=>{
 for(const key of ['Code','Spécialité','Genre','Réponse','Situation']){
   const header=head.filter(k=>k!==key);
   await assert.rejects(load(sheet([],header)),err=>err.message.includes(name)&&err.message.toLowerCase().includes(key.toLowerCase()));
 }
 await assert.rejects(load(sheet([row('')])),/Code identifiant manquant.*ligne 2/);
});
test('T01 · Un onglet vide est signalé, une enquête sans observations est refusée',async()=>{
 const blank={name:'Annexe',rows:[['']]};
 await assert.rejects(load(blank),/Annexe.*feuille vide/);
 await assert.rejects(load(sheet([])),/Sélection fictive.*Feuille vide/);
 const data=await load(blank,sheet([row('A')]));
 assert.match(data.ignored[0],/Annexe.*feuille vide/);
 assert.equal(data.batches.length,1);
});
test('T01 · Un champ facultatif absent ne devient pas un contrat sans CDI',async()=>{
 const b=await first(sheet([row('A').slice(0,-1)],head.slice(0,-1)));
 assert.ok(b.unavailable.includes('contract'));
 assert.ok(b.issues.some(x=>x.msg.includes(name)&&x.msg.includes('contrat actuel')));
 const m=Stats.summary(b.rows);
 assert.equal(m.employed,1);
 assert.equal(m.metrics[2].d,0);
 assert.equal(Stats.percent(0,m.metrics[2].d),'N/D');
});
test('T01 · Une situation inconnue ne compte ni comme recherche ni comme activité',async()=>{
 const b=await first(sheet([row('A','Pas en recherche d’emploi'),row('B')]));
 const snap=Stats.summary(b.rows);
 assert.deepEqual([snap.total,snap.replies,snap.employed,snap.states[1].n],[2,1,1,0]);
 assert.ok(b.issues.some(x=>x.field==='status'&&x.line===2&&x.msg.includes(name)));
});
test('T02 · Questions déplacées, préciser le type actuel sans lire les textes libres',async()=>{
 const h=['Quel était le type de volontariat ?','Quel type de volontariat ? [Autre]','Quel type de volontariat ?','Situation','Réponse','Genre','Spécialité','Code'];
 const b=await first(sheet([['VIE','Texte libre','Volontariat civil','En volontariat','Oui','F','Calcul','A']],h));
 assert.equal(b.columns.volunteer,'C');
 assert.equal(b.rows[0].volunteer,'civil');
 assert.ok(!JSON.stringify(b).includes('Texte libre'));
 assert.equal(b.mappingVersion,ImportExcel.version);
});
test('T03 · Deux intitulés équivalents empêchent toute sélection arbitraire',async()=>{
 await assert.rejects(load(sheet([row('A')],[...head,'Sexe'])),/Sélection fictive.*ambigu.*genre.*C, H.*Corrigez/);
});
test('T04 · Les répétitions identiques sont tracées et les versions concurrentes bloquées',async()=>{
 const id='CODE-FICTIF-ARBITRAIRE';
 const b=await first(sheet([row(id),row(id)]));
 assert.deepEqual(b.duplicates,[{first:2,repeat:3}]);assert.equal(b.excluded,1);assert.equal(b.rows.length,1);
 assert.ok(!JSON.stringify(b).includes(id));
 await assert.rejects(load(sheet([row(id),row(id,'En volontariat')])),e=>/ligne 2.*ligne 3/.test(e.message)&&!e.message.includes(id));
});
test('T05 · Un code inchangé reste une observation dans chacune de deux vagues',async()=>{
 const r=row('A');
 const data=await load(sheet([r]),sheet([r],head,'Sélection 2035 à 18 mois'));
 assert.deepEqual(data.batches.map(x=>[x.horizon,x.rows.length,x.excluded]),[[6,1,0],[18,1,0]]);
});
test('Le type de volontariat ne remplace jamais la situation déclarée',async()=>{
 const types=['Volontariat International en Entreprise','Volontariat civil','Autre','','VIA'];
 const b=await first(sheet([...types.map((t,i)=>row(i,'En volontariat',t)),row(9,'En activité professionnelle','VIE')]));
 assert.deepEqual(b.rows.map(r=>r.volunteer),['international','civil','other','','international','international']);
 assert.equal(b.rows.at(-1).status,'job');
 assert.ok(b.issues.some(i=>i.msg.includes('hors situation de volontariat')));
 assert.ok(b.issues.some(i=>i.msg.includes('Type de volontariat absent')));
});
