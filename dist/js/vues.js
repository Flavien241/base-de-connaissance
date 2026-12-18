/* Catalogue des composants et données communes à l’écran, au PDF et à Excel. */
(function(G){
'use strict';
const S=G.Stats,R=G.Rapports;
const titles={A:'Synthèse',B:'Comparaisons',C:'Parcours',M:'Ma sélection'};
const names={
 A1:'Indicateurs clés',A2:'Emploi par spécialité',A3:'Situation des diplômés',A4:'Évolution des promotions',
 B1:'Écart avec la promotion précédente',B2:'Évolution de l’emploi et des réponses',B3:'Indicateurs par genre',B4:'Indicateurs par spécialité',
 C1:'Accès à l’emploi',C2:'Délai avant le premier emploi',C3:'Contrat du poste actuel',C4:'Les cinq principaux secteurs d’activité'
};
const labels=['En emploi','Réponses valides','Contrats en CDI','Emplois à l’étranger'];
const fraction=m=>m?.d?m.n/m.d:null;
function evolution(m,ref,unit){
 if(!m?.d||!ref?.d)return null;
 return unit==='count'?m.n-ref.n:100*(fraction(m)-fraction(ref));
}
function delta(m,ref,unit){
 const d=evolution(m,ref,unit);
 if(d==null)return 'N/D';
 const decimals=unit==='percent'?1:0,v=+d.toFixed(decimals)||0;
 return v.toLocaleString('fr-FR',{signDisplay:'exceptZero',minimumFractionDigits:decimals,maximumFractionDigits:decimals})+(decimals?(Math.abs(v)>1?' pts':' pt'):'');
}
function model(batches,f){
 const rows=S.select(batches,f),snap=S.summary(rows);
 const years=S.unique(batches.filter(b=>b.horizon===f.horizon).map(b=>b.year)).map(year=>({year,...S.summary(S.select(batches,{...f,year}))}));
 const previous=years.find(y=>y.year===f.year-1);
 const sex=['F','H','NR'].map((code,i)=>({name:['Femmes','Hommes','Non renseigné'][i],...S.summary(rows.filter(r=>r.sex===code))})).filter(x=>x.total);
 const bySpec=S.breakdown(rows);
 const times=rows.filter(r=>['job','vie','phd'].includes(r.status)&&S.delay(r)!=null);
 const delay=[['< 1 mois',v=>v<1],['1 à 3 mois',v=>v>=1&&v<=3],['> 3 à 6 mois',v=>v>3&&v<=6],['> 6 mois',v=>v>6]].map(([name,fn])=>S.measure(name,times,r=>fn(S.delay(r))));
 const contracts=rows.filter(r=>r.status==='job'&&r.contract);
 const kinds=[['CDI',v=>v==='cdi'],['CDD',v=>v==='cdd'],['Autres contrats',v=>!['cdd','cdi'].includes(v)]].map(([n,fn])=>S.measure(n,contracts,r=>fn(r.contract)));
 const sectors=S.distribution(rows.filter(S.employed),r=>r.sector).slice(0,5);
 const quick=[{...snap.metrics[0],name:'Personnes en emploi'},S.measure('Premier emploi en moins de 2 mois',times,r=>S.delay(r)<2),{...snap.metrics[2],name:'CDI au poste actuel'}];
 return {rows,snap,years,previous,sex,bySpec,delay,kinds,sectors,quick};
}
function ids(view,mix,prefs){
 if(view==='M')return [...new Set(mix)].filter(k=>Object.hasOwn(names,k));
 return Object.keys(names).filter(k=>k[0]===view&&(view!=='A'||k==='A1'||prefs.sections[+k[1]-2]));
}
function report(batches,f,prefs,demo,view,mix,custom=[]){
 const keys=ids(view,mix,prefs),m=model(batches,f);
 const data=R.report('home',batches,f,{...prefs,sections:[true,true,true,true]},demo);
 const [a1,a2,a3,a4,...extra]=data.blocks;
 const count=prefs.unit==='count',snap=m.snap;
 const block=(title,head,body,widths,percent=[],bar)=>({title,head,body,widths,percent,bar});
 const metrics=(title,items)=>block(title,['Indicateur',...(prefs.split?['H','F']:[]),'Nombre','Base','Part'],
   items.map(v=>[v.name,...(prefs.split?[v.d?v.h:null,v.d?v.f:null]:[]),v.d?v.n:null,v.d,fraction(v)]),
   [232,...(prefs.split?[33,33]:[]),55,50,59],[prefs.split?5:3],prefs.split?5:3);
 const compare=(title,head,list,size)=>block(title,[head,'Indicateur','Nombre','Base','Part'],
   list.flatMap(x=>x.metrics.slice(0,size).map(v=>[x.name||String(x.year),v.name,v.d?v.n:null,v.d,fraction(v)])),
   [133,164,54,49,60],[4],4);
 const sections={
   A1:a1,A2:a2,A3:a3,A4:a4,
   B1:block(names.B1,['Indicateur',String(f.year-1),String(f.year),count?'Écart en nombre':'Écart en points'],
     snap.metrics.flatMap((v,i)=>{
       const ref=m.previous?.metrics[i],n=x=>count?(x?.d?x.n:null):fraction(x);
       return prefs.visible[i]?[[count?labels[i]:v.name,n(ref),n(v),evolution(v,ref,prefs.unit)]]:[];
     }),[200,84,84,100],count?[]:[1,2]),
   B2:compare(names.B2,'Promotion',m.years,2),B3:compare(names.B3,'Genre',m.sex,2),B4:compare(names.B4,'Spécialité',m.bySpec,4),
   C1:metrics(names.C1,m.quick),C2:metrics(names.C2,m.delay),C3:metrics(names.C3,m.kinds),
   C4:m.sectors.length?metrics(names.C4,m.sectors):block(names.C4,['Secteurs'],[['Aucun secteur renseigné pour cette sélection.']],[460])
 };
 data.title='Insertion · '+titles[view];
 if(!keys.some(k=>k==='A1'||k==='B1'))delete data.metrics;
 if(count&&data.metrics)data.metrics=data.metrics.map(m=>({...m,name:labels[snap.metrics.findIndex(z=>z.name===m.name)]}));
 data.blocks=keys.map(k=>({...sections[k],title:k+'  /  '+sections[k].title}));
 if(view==='A'&&prefs.sections[3])data.blocks.push(...extra);
 if(keys.includes('B1'))data.notes.push('Écart avec la promotion précédente au même délai, avant arrondi. '+(count?'Différence des effectifs.':'Différence en points de pourcentage.')+' N/D en l’absence de base de comparaison.');
 if(keys.includes('C1')||keys.includes('C2'))data.notes.push('Le délai porte sur les personnes en emploi avec un délai de premier emploi connu. Le poste actuel complète le délai uniquement si c’est le premier emploi.');
 if(keys.includes('C4'))data.notes.push('Secteurs du poste actuel parmi les personnes en activité ou volontariat dont le secteur est connu. Les cinq premiers sont présentés.');
 if(custom.length){
   data.blocks.push(metrics('Indicateurs personnalisés',custom));
   data.blocks.push(block('Définitions personnalisées',['Indicateur','Méthode'],custom.map(x=>[x.name,x.info]),[134,340]));
 }
 return data;
}
/* Les identifiants ne permettent pas de construire une jointure entre ces deux sources.
   On compare chaque vague séparément à la base de mobilité de la même promotion. */
function reconcile(batches){
 const result=[];
 for(const a of batches.filter(b=>b.kind==='ins')){
   const b=batches.find(b=>b.kind==='mob'&&b.year===a.year);
   if(!b)continue;
   const body=[];
   for(const spec of S.unique([...a.rows,...b.rows].map(r=>r.spec))){
     for(const sex of ['F','H','NR']){
       const total=batch=>batch.rows.filter(r=>r.spec===spec&&r.sex===sex).length;
       const ins=total(a),mob=total(b);
       if(ins!==mob)body.push([spec,sex,ins,mob,ins-mob]);
     }
   }
   result.push({year:a.year,horizon:a.horizon,ins:a.rows.length,mob:b.rows.length,body});
 }
 return result;
}
G.Vues={labels,titles,names,model,ids,report,reconcile,delta,evolution};
})(globalThis);
