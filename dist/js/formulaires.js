/* Gabarits nettoyés. Coordonnées en points, depuis le bord supérieur de la page. */
(function(G){
'use strict';
const S=G.Stats;
let templates=null;
async function loadModels(file){
 if(!file||file.size>3000000)throw Error('Sélectionnez le fichier Modeles_Polytech_2023.json.');
 const bytes=await file.arrayBuffer();
 const digest=await G.crypto.subtle.digest('SHA-256',bytes);
 const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 if(hash!=='20c02fcfb41d67b2b5a750fc644a3027994ac15b6fbb6667ec56f5eb5b1bc469')throw Error('Modèles non reconnus. Utilisez le fichier Modeles_Polytech_2023.json sans le modifier.');
 templates=JSON.parse(new TextDecoder().decode(bytes));
}
function alertText(b,it){
 const msg=it.msg.replace(b.sheet+' • ','');
 if(msg.startsWith('Colonnes facultatives absentes (salaire)'))return 'Colonne salaire absente. La fiche Onisep restera sans salaire moyen.';
 const col=b.columns?.[it.field||(/volontariat/i.test(msg)?'volunteer':'')];
 const where=col?col+it.line:'Ligne '+it.line;
 const neg=msg.match(/^Délai négatif \(([^)]+)\)/);
 if(neg)return where+' · Délai de '+neg[1]+' exclu du calcul des délais. Vérifiez si l’embauche a précédé le diplôme.';
 return where+' · '+msg;
}
const descriptions={
 cti:'CTI · Insertion · Informatique, toutes voies. Promotion 2022 à 6 mois et 2021 à 18 mois. Calcul selon les fiches. Le pays du contrat est inconnu, les lignes cadre et CDI restent à confirmer.',
 mob:'CTI · Mobilité · Mathématiques appliquées, FISE 2022. Pays des doubles diplômes indisponibles. Les stages de 6 mois exactement sont hors des tranches fournies.',
 cdefi:'CDEFI · Toutes formations 2022. La colonne 2021 exige une enquête à 12 ou 15 mois. Les contrats français et le reclassement du conseil restent à confirmer.',
 onisep:'Onisep · Les cinq spécialités FISE du modèle 2022. Génie industriel n’y figure pas. Les salaires non renseignés restent vides.'
};
function select(batches,year,horizon,spec,track){return S.select(batches,{year,horizon,spec,track})}
function available(page,batches){
 if(page==='cti')return [[2022,6],[2021,18]].some(([y,h])=>select(batches,y,h,'Informatique').length);
 if(page==='mob')return !!select(batches,2022,0,'Mathématiques appliquées','FISE').length;
 return !!select(batches,2022,6,'',page==='onisep'?'FISE':'').length;
}
async function pdf(page,batches){
 if(!descriptions[page]||!available(page,batches))throw Error('Aucune enquête compatible avec le modèle fourni.');
 const {PDFDocument,StandardFonts,rgb}=G.PDFLib;
 if(!templates)throw Error('Chargez les modèles de la campagne 2023.');
 const doc=await PDFDocument.load(templates[page]);
 const pages=doc.getPages(),normal=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const ink=rgb(.2,.2,.2),blue=rgb(68/255,114/255,196/255);
 function write(i,x,y,v,size=10,font=normal,center=false,color=ink){
  if(v==null||v==='')return;
  const text=String(v).replace(/[\u202f\u00a0]/g,' ').replace(/[^\x20-\xffœŒ’–•€]/g,' ');
  pages[i].drawText(text,{x:x-(center?font.widthOfTextAtSize(text,size)/2:0),y:pages[i].getHeight()-y,size,font,color});
 }
 if(page==='cti'){
  const positions=[
   [[1,514.39],[1,557.47],[1,605.86],[2,46.08],[2,106.10],[2,150.26],[2,221.54],[2,269.93,191.09,386.11],[2,394.85,239.81,408.67,395.09],[2,427.03,239.81,408.67,427.51],[2,464.71,240.17,408.67,465.07],[2,502.39,239.81,408.67,502.87],[2,534.67,239.81,408.67,534.19],[3,50.88,239.57,408.79],[3,104.54,239.57,408.43]],
   [[3,296.09,191.81,386.11,295.97],[3,338.81,191.33,386.11,339.05],[3,396.41],[3,466.15],[3,526.15],[3,569.95],[4,51.36],[4,84.14,191.09,386.11],[4,209.78],[4,242.06],[4,278.81],[4,317.45],[4,349.73],[4,381.89,239.57,408.43],[4,439.51,239.57,408.43]],
   [[5,157],[5,200],[5,248],[5,323],[5,383],[5,428],[5,481],[6,25],[6,150],[6,182],[6,220],[6,247],[6,276],[6,320],[6,365]]
  ];
  ['FISE','FISA','FC'].forEach((track,t)=>{
   const indicators=[6,18].flatMap(h=>S.cti(select(batches,h===6?2022:2021,h,'Informatique',track),h,'fiche'));
   // L’extrait place la France avant l’étranger, à l’inverse des codes FI.
   const order=[1,3,5,6,7,9,12,14,2,4,8,11,10,13,15];
   order.forEach((code,k)=>{
    const m=indicators.find(item=>Number(item.code.slice(2))===code);
    if(!m?.d)return;
    const [i,y,left=k<8?191.09:239.81,right=k<8?385.75:408.79,baseY=y]=positions[t][k],split=k===3||k===4;
    const xs=split?(t===1?[249.05,304.73,360.43,470.38,526.18]:[249.53,305.21,360.91,470.98,526.66]):[left,right];
    (split?[m.h,m.f,m.n,m.dh,m.df]:[m.n,m.d]).forEach((v,j)=>write(i,xs[j],j===1?baseY:y,v,9.96,bold));
   });
  });
 }
 if(page==='mob'){
  const groups=S.mobility(select(batches,2022,0,'Mathématiques appliquées','FISE'));
  groups.forEach((g,k)=>{
   if(!g.known)return;
   const items=g.items.filter((_,j)=>k!==1||j!==2);
   items.forEach((m,j)=>['h','f','n'].forEach((field,r)=>write(k===2?3:2,199.704+j*128.006,[399.005,539.183,284][k]+21.555*r,m[field],10,bold)));
  });
 }
 const rows=select(batches,2022,6);
 if(page==='cdefi'){
  const prior=[12,15].map(h=>select(batches,2021,h)).find(a=>a.length)||[];
  function triple(i,y,a,side=0){
   const xs=side?[615,697,779]:i===2||i===5&&y>200?[368,450,532]:[461,605,750];
   [a.h,a.f,a.n].forEach((v,j)=>write(i,xs[j],y,j===2&&(i===2||i===5)?v+',00':v,10,normal,true));
  }
  const count=a=>S.measure('',a,()=>true);
  for(const [side,list] of [rows,prior].entries()){
   if(!list.length)continue;
   const groups=S.cdefi(list);
   [0,1,3,4,5,6].forEach((g,k)=>triple(2,[197,220,243,272,300,323][k],groups[g],side));
   triple(2,359,count(S.valid(list)),side);
   write(2,450+247*side,382,list.length,10,normal,true);
   const contracts=S.valid(list).filter(r=>r.status==='job'&&r.contract);
   if(contracts.length){
    const patterns=[/^contrat local/,/expatriation/,/^cdi$/,/cdic/,/fonction publique/,/^cdd$/,/interim/];
    const cat=r=>patterns.findIndex(p=>p.test(r.contract));
    [271,289,312,335,364,388,411,435].forEach((y,k)=>triple(5,y,count(contracts.filter(r=>cat(r)===(k===7?-1:k))),side));
    triple(5,466,count(contracts),side);
   }
   write(5,450+247*side,485,list.length,10,normal,true);
  }
  const sectors=S.valid(rows).filter(r=>S.employed(r)&&r.sector);
  const map=[[3,86,/^Agriculture/],[3,100,/extractive/],[3,169,/chimique/],[3,183,/pharmaceutique/],[3,214,/caoutchouc/],[3,255,/Métallurgie/],[3,294,/automobile/],[3,316,/technologies de l/],[3,397,/^Energie/],[3,441,/distribution d.eau/],[3,468,/^Bâtiment/],[3,482,/Commerce/],[3,496,/Transports/],[3,510,/Hébergement/],[3,528,/Edition/],[4,43,/Télécommunications/],[4,60,/Activités informatiques/],[4,83,/Banque/],[4,101,/immobilières/],[4,176,/Recherche-Développement/],[4,199,/Autres activités scientifiques/],[4,217,/Tourisme/],[4,244,/Administration/],[4,266,/Enseignement/],[4,284,/Santé/],[4,306,/Arts/]];
  const remaining=sectors.filter(r=>!map.some(m=>m[2].test(r.sector)));
  for(const [i,y,re] of map){
   const matches=sectors.filter(r=>re.test(r.sector));
   if(matches.length)triple(i,y,count(matches));
  }
  if(remaining.length){
   triple(4,354,count(remaining));
   const details=S.distribution(remaining,r=>r.sector);
   const labels=details.map(x=>x.name+' ('+x.n+')');
   if(labels.length<=5&&labels.every(l=>normal.widthOfTextAtSize(l,8)<137))
    labels.forEach((l,j)=>write(4,318,339+j*10,l,8,normal,true));
  }
  if(sectors.length)triple(4,404,count(sectors));
  write(4,605,418,rows.length,10,normal,true);
  const delays=S.valid(rows).map(r=>({...r,t:S.delay(r)})).filter(r=>r.t!=null);
  if(delays.length){
   [61,75,89,102,116,130,144].forEach((y,j)=>triple(5,y+3,count(delays.filter(r=>Math.min(6,Math.floor(r.t))===j))));
   triple(5,173,count(delays));
  }
  write(5,605,187,rows.length,10,normal,true);
 }
 if(page==='onisep'){
  const stats=S.onisep(rows);
  const pct=m=>m.d?S.percent(m.n,m.d).replace(/[\u202f\u00a0]/g,' '):'';
  // Les légendes et leurs styles restent ceux du document. Seules les réponses varient.
  for(const [name,i,y,end,geo,lineCount] of [['Génie biomédical',0,509.85,587.1,553.8,3],['Informatique',0,644.25,721.1,687.8,3],['Matériaux',1,103.7,207.45,174.15,5],['Mathématiques appliquées',1,275.5,366,319.05,3],['Mécanique',1,423.15,513.65,466.7,3]]){
   const a=stats.find(t=>t.name===name);
   if(!a)continue;
   const start=232.6;
   const text=a.sectors.map(s=>s.name+' ('+pct(s)+')').join(', ');
   let size=10,lines;
   do{
    lines=[''];
    for(const word of text.split(' ')){
     const max=553-(lines.length===1?start:57.6);
     if(normal.widthOfTextAtSize(lines.at(-1)+word,size)>max)lines.push('');
     lines[lines.length-1]+=word+' ';
    }
    if(lines.length<=lineCount||size<=8&&lines.length===lineCount+1)break;
    size-=.25;
   }while(size>=6);
   if(lines.length>lineCount+1)throw Error('Liste des secteurs trop longue pour la fiche '+name);
   lines.forEach((line,j)=>write(i,j?57.6:start,y+j*(lines.length>lineCount?10:13.65),line,size,normal,false,blue));
   write(i,316.5,geo,pct(a.geo),10,normal,false,blue);
   const times=a.times.map((m,j)=>m.n?['de 0 à 1 mois','de 1 à 3 mois','de 4 à 6 mois','plus de 6 mois'][j]+' ('+pct(m)+')':'').filter(Boolean).join(', ');
   write(i,229.4,geo+16.65,times,Math.min(10,322/normal.widthOfTextAtSize(times||' ',1)),normal,false,blue);
   write(i,365.15,end,(a.salary||'              ')+' euros en 2022',10,normal,false,blue);
  }
 }
 return doc.save();
}
G.Formulaires={loadModels,get loaded(){return !!templates},clear(){templates=null},alertText,descriptions,pdf,available};
})(globalThis);
