#!/usr/bin/env node
/* Utilitaire facultatif. Le site lui-même se lance sans Node ni installation. */
'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
for(const part of ['vendor/pdf-lib','js/classeur','js/import','js/indicateurs','js/rapports','js/pdf','js/vues','js/regles'])require('../dist/'+part+'.js');
const names={home:'Insertion',cti:'CTI',cdefi:'CDEFI',onisep:'Onisep',mob:'Mobilite'};
async function main(){
 const args=process.argv.slice(2);
 if(!args.length||args[0]==='--help'){
  console.log('node scripts/rapports.cjs --sortie resultats [--promo 2022] [--mois 6] [--variante] [--vue A|B|C|A1,B3,C2] [--regles regles.json] insertion.xlsx [mobilite_2022.xlsx]');
  console.log('CDEFI à 6 mois avec une seule comparaison pour la promotion précédente, à 12, 15 ou à défaut 18 mois. Utilisez --mois 18 pour une extraction directe à 18 mois.');
  return;
 }
 const opts={},files=[],batches=[];
 while(args.length){
   const key=args.shift();
   if(key==='--variante'){opts.mode='actuel';continue}
   if(['--sortie','--promo','--mois','--vue','--regles'].includes(key)){
    const val=args.shift();if(!val)throw Error('Paramètre manquant pour '+key);
    opts[key.slice(2)]=val;continue;
   }
   if(!/\.xlsx$/i.test(key))throw Error('Classeur .xlsx attendu, argument inconnu : '+key);
   files.push(key);
 }
 if(!files.length)throw Error('Indiquez au moins un classeur Excel.');
 const codes=opts.vue?.toUpperCase().split(',').map(s=>s.trim())||[];
 const mix=codes.length>0&&codes.every(k=>Object.hasOwn(Vues.names,k));
 if(opts.vue&&!mix&&!['A','B','C'].includes(codes[0])||!mix&&codes.length>1)throw Error('Indiquez A, B, C ou une liste de composants, par exemple A1,B3,C2.');
 const view=mix?'M':codes[0]||(opts.regles?'A':'');
 if(opts.regles)Regles.load(JSON.parse((await fs.readFile(opts.regles,'utf8')).replace(/^\uFEFF/,'')));
 const out=path.resolve(opts.sortie||'resultats');
 const prefs={...Rapports.def,mode:opts.mode||'fiche'};
 for(const file of files){
   const data=await ImportExcel.read(await fs.readFile(file),path.basename(file));
   for(const b of data.batches){
      if(batches.some(x=>x.year===b.year&&x.horizon===b.horizon))throw Error('Vague en double : '+b.sheet);
      batches.push(b);
      console.log(b.sheet,'|',b.rows.length,'diplômés |',b.excluded,'écartés |',b.issues.length,'à vérifier');
      for(const i of b.issues.slice(0,20))console.log('  Ligne',i.line,i.msg);
   }
 }
 let count=0;await fs.mkdir(out,{recursive:true});
 for(const b of batches){
   if(opts.promo&&b.year!==+opts.promo||opts.mois&&b.horizon!==+opts.mois)continue;
   const pages=b.horizon===0?['mob']:['home','cti'];
   if([6,12,15,18].includes(b.horizon))pages.push('cdefi');
   if(b.horizon===6&&b.rows.some(r=>r.track==='FISE'))pages.push('onisep');
   for(const page of pages){
     const f={year:b.year,horizon:b.horizon,track:page==='onisep'?'FISE':'',spec:'',sex:''};
     const custom=page==='home'&&view;
     const data=custom?Vues.report(batches,f,{...prefs,color:{A:0,B:1,C:2,M:0}[view]},false,view,codes,Regles.metrics(b.rows,b.horizon)):Rapports.report(page,batches,f,prefs,false);
     if(page==='cdefi'&&(b.horizon===18||Stats.priorCdefi(batches,f)?.horizon===18))console.warn('CDEFI',b.year,'·',data.notes[0]);
     const base=path.join(out,[names[page],b.year,b.horizon?b.horizon+'_mois':'',page==='cti'&&opts.mode?'variante':'',custom?view:''].filter(Boolean).join('_'));
     await fs.writeFile(base+'.pdf',await Rapports.toPDF(data),{flag:'wx'});
     await fs.writeFile(base+'.xlsx',Rapports.toExcel(data),{flag:'wx'});
     count++;
   }
 }
 if(!count)throw Error('Aucune vague ne correspond à la sélection.');
 console.log(count+' rapports générés en PDF et en XLSX dans '+out);
}
main().catch(e=>{console.error(e.code==='EEXIST'?'Fichier déjà présent. Utilisez un autre dossier de sortie.':e.message);process.exitCode=1});
