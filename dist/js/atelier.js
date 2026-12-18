/* Atelier de choix. Les codes sont identiques à ceux du support de réunion.
   Seuls les codes de composants sont inscrits dans le fragment d’URL. */
(function(G){
'use strict';
const S=G.Stats,V=G.Vues;
function atelier({esc,btn,icon,modal,flash,download,metricRow,barPanel,donut,trend,table,blockCard,tabs,titlebar,render}){
 let design='D1',view='A',mix=[],comment='',accent=null;
 const readHash=()=>{
   const [id,...ids]=(location.hash.slice(1)||'A').split('-');
   if(!Object.hasOwn(V.titles,id))return;
   design=Designs.read(location.hash);view=id;mix=[...new Set(ids.filter(k=>Object.hasOwn(V.names,k)))];
 };
 readHash();
 window.addEventListener('hashchange',()=>{readHash();render()});
 function remember(){
   const hash='#'+[view,...mix,design].join('-');
   try{history.replaceState(null,'',hash)}catch{/* L’affichage local reste utilisable sans historique. */}
 }
 const tone=()=>accent??({A:0,B:1,C:2,M:0}[view]);
 function bar(){
   const links=Object.entries(V.titles).map(([v,n])=>btn('view','',`${v==='M'?icon('Layers',17):'<b>'+v+'</b>'} ${n}${v==='M'?' <em>'+mix.length+'</em>':''}`,
     'vtab '+(view===v?'current':''),`data-value="${v}" aria-pressed="${view===v}"`));
   return `<nav class="chooser" aria-label="Vues du tableau de bord"><div class="vlinks">${links.join('')}</div>
    ${btn('choices','NotebookText','Fiche de choix','link')}</nav>`;
 }
 const current=prefs=>V.ids(view,mix,prefs);
 const selected=k=>mix.includes(k);
 const adapt=new Set(),discard=new Set();
 function decide(k,choice){
   adapt.delete(k);discard.delete(k);
   if(choice==='edit'||choice==='keep'){
     if(!selected(k))mix.push(k);
     if(choice==='edit')adapt.add(k);
   }else{
     mix=mix.filter(x=>x!==k);if(choice==='drop')discard.add(k);
   }
   remember();render();
 }
 function clear(){
   mix=[];comment='';adapt.clear();discard.clear();view='A';accent=null;remember();
 }
 function pick(k){
   const label=(selected(k)?'Retirer ':'Ajouter ')+k+' · '+V.names[k]+(selected(k)?' de la sélection':' à la sélection');
   return btn('keep','',k+(selected(k)?icon(adapt.has(k)?'PencilLine':'Check',14):'<b>+</b>'),'pick-code '+(selected(k)?'kept':''),
     `data-value="${k}" aria-label="${label}" title="${label}" aria-pressed="${selected(k)}"`);
 }
 function controls(k){
   if(view!=='M')return pick(k);
   const shift=(d,txt,disabled)=>btn('move','',d<0?'↑':'↓','shift',`data-value="${k}${d<0?'u':'d'}" aria-label="${txt} ${k}" title="${txt} ${k}" ${disabled?'disabled':''}`);
   return `<div class="reorder">${pick(k)}${shift(-1,'Monter',mix[0]===k)}${shift(1,'Descendre',mix.at(-1)===k)}</div>`;
 }
 function choiceSheet(){
   const options={open:'À décider',keep:'Garder',edit:'Adapter',drop:'Écarter'};
   const decision=k=>selected(k)?(adapt.has(k)?'edit':'keep'):(discard.has(k)?'drop':'open');
   const selector=k=>`<select aria-label="Décision pour ${k}" data-code="${k}" class="${decision(k)}">${Object.entries(options).map(([v,n])=>`<option value="${v}" ${decision(k)===v?'selected':''}>${n}</option>`).join('')}</select>`;
   const cells=Object.keys(V.titles).slice(0,3).map(v=>`<fieldset><legend>${v} · ${V.titles[v]}</legend>${Object.keys(V.names).filter(k=>k[0]===v).map(k=>
     `<label><span><b>${k}</b> ${V.names[k]}</span>${selector(k)}</label>`).join('')}</fieldset>`).join('');
   modal('Fiche de choix',`<p class="intro">« Garder » et « Adapter » ajoutent le bloc à la sélection. Notez les changements souhaités, puis téléchargez vos choix avant de quitter la page.</p>
    <div id="decision"><div class="decision-grid">${cells}</div>
    <label for="remarks">Notes de réunion</label><textarea rows="3" maxlength="4000" id="remarks" placeholder="Couleurs, ordre, éléments à retirer, libellés à revoir…">${esc(comment)}</textarea>
    <div class="meeting-links"><a class="link" href="Choix_tableaux_de_bord.pdf" download>${icon('FileText')} Maquettes PDF à remplir</a>
    ${btn('notes','Download','Télécharger mes choix (.txt)','link')}</div>
    <div class="modal-foot">${btn('close','','Fermer')}${btn('showMix','Layers','Voir ma sélection','btn primary')}</div></div>`,true);
   const area=document.getElementById('decision');
   area.onchange=e=>{
     const k=e.target.dataset.code;
     if(!k)return;
     e.target.className=e.target.value;
     decide(k,e.target.value);
   };
   document.getElementById('remarks').oninput=e=>{comment=e.target.value};
 }
 function saveNotes(prefs){
   const lines=['TRAJECTOIRES    /    CHOIX DU TABLEAU DE BORD',new Date().toLocaleDateString('fr-FR'),'',
     'Composants retenus, dans l’ordre souhaité',...mix.map((k,i)=>`${i+1}. ${k} · ${V.names[k]} — ${adapt.has(k)?'À adapter':'À garder'}`),
     ...(mix.length?[]:['Aucun choix enregistré']),'','Éléments écartés',...[...discard].map(k=>k+' · '+V.names[k]),'','À décider',...Object.keys(V.names).filter(k=>!selected(k)&&!discard.has(k)).map(k=>k+' · '+V.names[k]),'',
     'Maquette '+design.slice(1)+' · '+Designs.styles.find(s=>s[0]===design)[1],'Affichage actuel',prefs.unit==='count'?'Effectifs':'Pourcentages',accent===null?'Couleur selon la vue':'Couleur '+Rapports.tones[accent],
     'Chiffres clés visibles (A1 et B1) — '+['Emploi','Réponse','CDI','Étranger'].filter((_,i)=>prefs.visible[i]).join(', '),'',
     'Notes de réunion',comment||'Aucune note.','','Pour retrouver la sélection, ajouter ce fragment à la fin de l’adresse du site, après avoir supprimé le fragment précédent.',['#M',...mix,design].join('-'),...(location.protocol==='https:'?['',location.origin+location.pathname+['#M',...mix,design].join('-')]:[])];
   download('\ufeff'+lines.join('\r\n'),'Trajectoires_choix.txt','text/plain;charset=utf-8');
 }
 function select(id){
   view=id;remember();render();
   window.scrollTo(0,0);
 }
 function handle(act,v,prefs){
   if(act==='designs')Designs.picker(design,modal);
   else if(act==='design'&&Designs.styles.some(s=>s[0]===v)){
     design=v;remember();document.getElementById('dialog').close();render();
     document.querySelector('[data-act="designs"]')?.focus({preventScroll:true});
   }
   else if(act==='view')select(v);
   else if(act==='choices')choiceSheet();
   else if(act==='notes')saveNotes(prefs);
   else if(act==='showMix'){document.getElementById('dialog').close();select('M')}
   else if(act==='keep'){
     const add=!selected(v);
     decide(v,add?'keep':'open');
     flash(v+(add?' ajouté à « Ma sélection ».':' retiré de la sélection.'));
   }else if(act==='move'){
     const i=mix.indexOf(v.slice(0,2)),j=i+(v.at(-1)==='u'?-1:1);
     if(i>=0&&j>=0&&j<mix.length){
       [mix[i],mix[j]]=[mix[j],mix[i]];remember();render();
       document.querySelector('[data-act="keep"][data-value="'+mix[j]+'"]')?.focus();
     }
   }else return false;
   return true;
 }
 function dashboard(batches,f,prefs,demo){
   const m=V.model(batches,f),rows=m.rows,snap=m.snap,count=prefs.unit==='count',keys=current(prefs);
   const val=x=>!x.d?'N/D':count?x.n:S.percent(x.n,x.d);
   const den=x=>x.d?x.n+' sur '+x.d:'Aucune réponse utile';
   const section=(k,html,small='')=>`<section class="card vpanel">${titlebar(V.names[k],controls(k),small)}${html}</section>`;
   const box=(k,raw)=>raw.replace('<h2>',`<h2>${controls(k)}`);
   const keyHeading=(k)=>`<div class="key-label">${controls(k)}<span>${V.names[k]}${k==='B1'?' · '+(f.year-1):''}</span></div>`;
   const legend=`<div class="chart-key"><span>Emploi</span><span>Réponse</span></div>`;
   function series(){
     const list=m.years,w=Math.max(410,list.length*86),h=188;
     const points=list.flatMap(r=>r.metrics.slice(0,2).filter(x=>x.d).map(x=>count?x.n:S.pct(x.n,x.d)));
     const max=Math.max(1,...points),min=Math.min(max,...points),step=count?Math.max(1,Math.ceil(max/4)):Math.min(25,Math.max(3,Math.ceil((max-min+5)/4)));
     const bottom=count?0:Math.min(100-step*4,Math.max(0,Math.floor(min-1)));
     const top=count?step*4:bottom+step*4;
     const X=i=>list.length===1?w/2:58+(w-98)*i/(list.length-1);
     const Y=x=>x.d?157-128*((count?x.n:S.pct(x.n,x.d))-bottom)/(top-bottom):null;
     const levels=Array.from({length:5},(_,i)=>`<text x="34" y="${161-i*32}" text-anchor="end">${Math.round(bottom+(top-bottom)*i/4)}${count?'':' %'}</text><path d="M43 ${157-i*32} H${w-10}" stroke="#e2e8ef" stroke-dasharray="4 4"/>`).join('');
     const yearLabels=list.map((e,i)=>`<text x="${X(i)}" y="183" text-anchor="middle" font-weight="${e.year===f.year?700:400}">${e.year}</text>`).join('');
     const paths=[0,1].map(j=>{
       const color=j?'var(--second)':'var(--a)';
       return list.map((r,i)=>{
         const x=X(i),metric=r.metrics[j],y=Y(metric),last=i?Y(list[i-1].metrics[j]):null;
         if(y==null)return '';
         const other=Y(r.metrics[1-j]);
         const up=other===null||y<other||(y===other&&!j);
         const line=last==null||r.year!==list[i-1].year+1?'':`<path d="M${X(i-1)} ${last} L${x} ${y}" stroke="${color}" fill="none" stroke-width="2.7" ${j?'stroke-dasharray="6 3"':''}/>`;
         return line+`<g fill="${color}"><title>${r.year} · ${metric.name} · ${den(metric)}</title><circle cx="${x}" cy="${y}" r="${j?3.7:5}" stroke="#fff" stroke-width="1.6"/><text x="${x}" y="${y+(up?-11:18)}" font-weight="700" text-anchor="middle">${val(metric)}</text></g>`;
       }).join('');
     }).join('');
     return section('B2',legend+`<div class="scroll plot"><svg role="img" aria-label="${list.map(r=>r.year+' · Emploi '+val(r.metrics[0])+' · Réponse '+val(r.metrics[1])).join(', ')}" viewBox="0 0 ${w} ${h}" style="min-width:${Math.max(285,w*.8)}px">${levels}${yearLabels}${paths}</svg></div>
        <div class="panel-foot muted">${list.filter(y=>y.total).length<2?'Une seule promotion disponible pour ces filtres.':'Comparaison à '+f.horizon+' mois après le diplôme.'}</div>`);
   }
   function gender(){
     const max=count?Math.max(1,...m.sex.map(x=>x.replies)):100;
     return section('B3',legend+`<div class="genders">${m.sex.map(x=>`<div><b>${x.name}</b><div>${x.metrics.slice(0,2).map(y=>`<div class="gender-row" title="${y.name} · ${den(y)}"><span class="bar"><i style="width:${(count?y.n:S.pct(y.n,y.d)||0)*100/max}%"></i></span><b>${val(y)}</b></div>`).join('')}</div></div>`).join('')}</div><div class="panel-foot muted">${f.sex?'Un seul genre sélectionné.':'Même promotion et même délai pour chaque groupe.'}</div>`);
   }
   function heat(){
     const max=snap.metrics.map((_,j)=>Math.max(1,...m.bySpec.map(x=>x.metrics[j].n)));
     return section('B4',`<div class="scroll"><table class="heat"><thead><tr><th>Spécialité</th>${snap.metrics.map(x=>`<th>${count?({'Taux d’emploi':'En emploi','Taux de réponse':'Réponses','Part de CDI':'CDI'}[x.name]||x.name):x.name}</th>`).join('')}</tr></thead>
        <tbody>${m.bySpec.map(x=>`<tr><td>${esc(x.name)}</td>${x.metrics.map((y,j)=>`<td title="${den(y)}" style="--level:${y.d?3+24*(count?y.n/max[j]:y.n/y.d):0}%">${val(y)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,count?'Intensité relative au maximum de chaque colonne.':'La teinte fonce quand le taux augmente. Survolez chaque taux pour lire sa base.');
   }
   function quick(){
     return `<section class="metrics quick">${m.quick.map((x,i)=>`<article class="card kpi k${i}"><div class="kpi-top"><span class="tile">${icon(['BriefcaseBusiness','ChartNoAxesCombined','FileCheck2'][i],19)}</span>${x.name}</div>
       <strong>${i?val(x):x.d?x.n:'N/D'}</strong><small>${x.d?den(x)+' '+['réponses valides','délais connus','contrats connus'][i]:'Aucune réponse utile'}</small></article>`).join('')}</section>`;
   }
   function histogram(){
     const max=Math.max(1,...m.delay.map(x=>x.n));
     return section('C2',`<div class="histogram">${m.delay.map((x,i)=>`<div class="bin" title="${den(x)}"><b>${val(x)}</b><div class="column" style="height:${120*x.n/max}px;background:var(--v${i})"></div><span>${esc(x.name)}</span></div>`).join('')}</div>
        <div class="panel-foot muted">${m.delay[0].d} délais connus · Thèses et volontariats inclus</div>`);
   }
   function contracts(){
     return section('C3',`<div class="contract-chart"><div class="stripes">${m.kinds.map((x,i)=>`<span style="width:${S.pct(x.n,x.d)||0}%;background:var(--v${i})" title="${x.name} · ${den(x)}"></span>`).join('')}</div>
      ${m.kinds.map((x,i)=>`<div class="contract-line"><i style="background:var(--v${i})"></i>${x.name}<span>${x.d?(count?S.percent(x.n,x.d):x.n):'—'}</span><b>${val(x)}</b></div>`).join('')}</div>
      <div class="panel-foot muted">${m.kinds[0].d} contrats connus · Hors thèses et volontariats</div>`);
   }
   function sectors(){
     const list=m.sectors,base=list[0]?.d||0;
     return section('C4',`<div class="sector-list">${list.map(x=>`<div class="sector" title="${den(x)}"><span>${esc(x.name)}</span><span class="bar"><i style="width:${100*x.n/list[0].n}%"></i></span><span>${count?S.percent(x.n,x.d):x.n}</span><b>${val(x)}</b></div>`).join('')||'Aucun secteur renseigné.'}</div>`,base+' réponses sur le secteur · Personnes en activité ou en volontariat');
   }
   const blocks={
     A1:()=>metricRow(snap.metrics),A2:()=>box('A2',barPanel(rows)),A3:()=>box('A3',donut(snap)),A4:()=>box('A4',trend(rows)),
     B1:()=>metricRow(snap.metrics,m.previous?.metrics||[]),B2:series,B3:gender,B4:heat,C1:quick,C2:histogram,C3:contracts,C4:sectors
   };
   const lead=keys[0]?.endsWith('1');
   let html=`<div class="vdesk"><div class="key-shelf">${lead?keyHeading(keys[0]):'<span class="muted">Ma sélection</span>'}${tabs([['percent','%'],['count','Nombre']],'unit',prefs.unit)}</div>`;
   if(!keys.length)html+=`<section class="card empty">${icon('Layers',34)}<h2>Composez votre tableau de bord</h2><p>Cliquez sur le + d’un élément dans les vues A, B ou C, ou choisissez plusieurs éléments sur la fiche.</p>${btn('choices','NotebookText','Choisir mes éléments','btn primary')}</section>`;
   const half=k=>k&&'23'.includes(k[1]);
   for(let i=0;i<keys.length;i++){
     const k=keys[i];
     if(i>0&&k.endsWith('1'))html+=keyHeading(k);
     if(half(k)){
       html+='<div class="pair">'+blocks[k]()+(half(keys[i+1])?blocks[keys[++i]]():'')+'</div>';
     }else html+=blocks[k]();
   }
   const custom=Regles.metrics(rows,f.horizon);
   if(custom.length)html+=`<section class="card block">${titlebar('Indicateurs personnalisés',btn('page','Settings2','Gérer','link','data-to="admin"'))}<div class="custom-grid">${custom.map(x=>`<article><b>${esc(x.name)}</b><strong>${val(x)}</strong><small>${den(x)}</small><p>${esc(x.info)}</p></article>`).join('')}</div></section>`;
   if(view==='A'&&prefs.sections[3])html+=Rapports.report('home',batches,f,prefs,demo).blocks.filter(b=>/^(Emploi par voie|Secteurs)/.test(b.title)).map(b=>blockCard(b,true)).join('');
   return html+'</div>';
 }
 return {dashboard,bar,handle,clear,tone,get design(){return design},paint:c=>accent=c,get view(){return view},get mix(){return [...mix]}};
}
G.Atelier=atelier;
})(globalThis);
