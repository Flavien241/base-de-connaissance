/* Rôle 3. Application navigateur autonome. Aucun appel réseau, aucune donnée
   d'enquête enregistrée dans le stockage du navigateur. */
(()=>{
'use strict';
const S=Stats,R=Rapports,$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const icon=(name,size=18)=>`<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Icons[name]||''}</svg>`;
const btn=(action,ico,text,cls='btn',attrs='')=>`<button type="button" class="${cls}" data-act="${action}" ${attrs}>${ico?icon(ico):''}${text}</button>`;
const only=(action,ico,title,cls='iconbtn')=>btn(action,ico,'',cls,`title="${esc(title)}" aria-label="${esc(title)}"`);
let batches=[],demo=true, page='home',f={year:0,horizon:6,spec:'',track:'',sex:''},prefs=structuredClone(R.def);
let pending=null,toastId,lastInsertion=null,reading=false;
const dialog=$('dialog');
const choices={sex:{H:'Hommes',F:'Femmes',NR:'Non renseigné'},track:{FISE:'FISE',FISA:'FISA',FISEA:'FISEA',Cpro:'Cpro',FC:'Continue',NR:'Non renseignée'}};
const menus=[['home','LayoutDashboard','Tableau de bord'],['mob','Globe2','Mobilité'],['cti','ClipboardList','CTI'],['cdefi','Landmark','CDEFI'],['onisep','BookOpen','Onisep'],['admin','Settings2','Administration']];
const metricIcons=['BriefcaseBusiness','UsersRound','FileCheck2','Globe2'];
const panelNames=['Emploi par spécialité','Situation des diplômés','Évolution des promotions','Voies et secteurs d’activité'];
const names=['Taux d’emploi','Taux de réponse','Part de CDI','Emplois à l’étranger'];
const units=['réponses','diplômés','contrats','emplois localisés'];
function flash(message,error=false){
 const el=$('toast');clearTimeout(toastId);el.textContent=message;el.hidden=false;el.classList.toggle('error',error);toastId=setTimeout(()=>el.hidden=true,4500);
}
function modal(title,html,wide=false){
 dialog.className=wide?'big':'';dialog.innerHTML=`<div class="modal-head"><h2 id="modalHeading">${esc(title)}</h2>${only('close','X','Fermer')}</div>${html}`;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function note(message,ico='Info',cls=''){return `<div class="note ${cls}">${icon(ico,17)}<div>${esc(message)}</div></div>`}
function titlebar(title,actions='',small=''){
 return `<div class="card-title"><div><h2>${esc(title)}</h2>${small?`<p>${esc(small)}</p>`:''}</div>${actions}</div>`;
}
const logo=`<svg width="37" height="37" viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect width="40" height="40" rx="11" fill="var(--a)"/><path d="M9 28L15 17" stroke="#90E9D1" stroke-width="4.3" stroke-linecap="round"/><path d="M17 28L26.5 10.5" stroke="white" stroke-width="4.3" stroke-linecap="round"/><path d="M25 28L31 17" stroke="#90E9D1" stroke-width="4.3" stroke-linecap="round"/></svg>`;
function sidebar(){
 const links=menus.map(([id,ico,title])=>btn('page',ico,title,'nav '+(page===id?'active':''),`data-to="${id}" ${page===id?'aria-current="page"':''}`));
 const num=batches.reduce((n,b)=>n+b.issues.filter(i=>!i.corrected).length,0);
 $('sidebar').innerHTML=`<div class="brand">${logo}<div>Trajectoires<small>Polytech Lyon</small></div>${only('menu','X','Fermer le menu','iconbtn mobile')}</div>
 <nav aria-label="Navigation principale"><div class="nav-title">Analyse</div>${links.slice(0,2).join('')}
 <div class="nav-title">Formulaires</div>${links.slice(2,5).join('')}
 <div class="nav-title">Gestion</div>${btn('sources','Database','Mes données'+(num?`<span class="badge">${num}</span>`:''),'nav')}
 ${btn('prefs','SlidersHorizontal','Personnaliser','nav')}${links[5]}
 </nav>
 <div class="side-end">${btn('help','CircleHelp','Guide d’utilisation','nav')}
 <div class="space"><div class="school">${icon('GraduationCap',22)}</div><div><b>Polytech Lyon</b><small>Service qualité</small></div></div></div>`;
}
function eligible(){
 return batches.filter(b=>page==='mob'?b.kind==='mob':b.kind==='ins'&&(page==='onisep'?b.horizon===6:page==='cdefi'?[6,12,15,18].includes(b.horizon):true));
}
function align(){
 const list=eligible();
 if(!list.length)return [];
 if(!list.some(b=>b.year===f.year))f.year=Math.max(...list.map(b=>b.year));
 const horizons=S.unique(list.filter(b=>b.year===f.year).map(b=>b.horizon));
 if(!horizons.includes(f.horizon))f.horizon=horizons[0];
 if(page==='onisep')f.track='FISE';
 return list;
}
function selectField(key,label,values,all=null,disabled=false){
 const opts=(all?[['',all]]:[]).concat(values.map(x=>[x,choices[key]?.[x]||String(x)+(key==='horizon'?' mois':'')]));
 return `<label class="field"><span>${label}</span><span class="select"><select data-filter="${key}" ${disabled?'disabled':''}>${opts.map(([val,n])=>`<option value="${esc(val)}" ${String(f[key])===String(val)?'selected':''}>${esc(n)}</option>`).join('')}</select>${icon('ChevronDown',16)}</span></label>`;
}
function filterPanel(list){
 const base=S.select(list,{year:f.year,horizon:f.horizon});
 const years=S.unique(list.map(b=>b.year)).reverse(),horizons=S.unique(list.filter(b=>b.year===f.year).map(b=>b.horizon));
 const specs=S.unique(base.filter(r=>page!=='onisep'||r.track==='FISE').map(r=>r.spec)),tracks=S.unique(base.map(r=>r.track)),sexes=S.unique(base.map(r=>r.sex));
 if(!specs.includes(f.spec))f.spec='';if(page!=='onisep'&&!tracks.includes(f.track))f.track='';if(!sexes.includes(f.sex))f.sex='';
 return `<section aria-label="Filtres de sélection" class="filters ${page==='mob'?'withoutTime':''}">${selectField('year','Promotion',years)}
 ${page==='mob'?'':selectField('horizon','Enquête',horizons,null,horizons.length===1)}
 ${selectField('spec','Spécialité',specs,'Toutes les spécialités')}
 ${selectField('track','Formation',page==='onisep'?['FISE']:tracks,page==='onisep'?null:'Toutes les voies',page==='onisep')}
 ${selectField('sex','Genre',sexes,'Tous les genres')}
 ${only('reset','RotateCcw','Réinitialiser les filtres','iconbtn reset')}</section>`;
}
const atelier=Atelier({esc,btn,icon,modal,flash,download,metricRow,barPanel,donut,trend,table,blockCard,tabs,titlebar,render});
function buildReport(){
 if(page!=='home')return R.report(page,batches,f,prefs,demo);
 return Vues.report(batches,f,{...prefs,color:atelier.tone()},demo,atelier.view,atelier.mix,Regles.metrics(S.select(batches,f),f.horizon));
}
function pageTitle(){return page==='admin'?'Administration des indicateurs':R.titles[page]}
function render(){
 document.documentElement.style.setProperty('--a',R.tones[page==='home'?atelier.tone():prefs.color]);
 sidebar();
 const list=align(),filters=list.length?filterPanel(list):'';
 const rows=list.length?S.select(batches,f):[],empty=!rows.length;
 const src=demo?'Données fictives':'Import Excel';
 const canExport=!empty&&!(page==='home'&&atelier.view==='M'&&!atelier.mix.length&&!Regles.metrics(rows,f.horizon).length);
 const top=`<header><div class="topline">${only('menu','Menu','Menu','iconbtn mobile')}<span class="mobile-brand">Trajectoires</span>
 <div class="crumb">${icon('GraduationCap',19)} ${atelier.design==='D5'?'Polytech Lyon':Designs.label(atelier.design)} ${icon('ChevronRight',15)} <span>${menus.find(x=>x[0]===page)[2]}</span></div>
 ${btn('sources',demo?'FlaskConical':'Database',src,'source '+(demo?'demo':''))}</div>
 <div class="headline"><h1>${pageTitle()}</h1><div class="buttons">${btn('import','Upload','Importer Excel') }${page==='admin'?btn('page','LayoutDashboard','Voir le tableau','btn primary','data-to="home"'):btn('export','Download','Exporter '+icon('ChevronDown',15),'btn primary',canExport?'':'disabled')}</div></div></header>`;
 let html;
 if(page==='admin')html='<section id="editor"></section>';
 else if(empty){
   html=`<div class="card empty">${icon('FolderOpen',36)}<h2>${list.length?'Aucun résultat pour cette sélection':'Aucune enquête compatible'}</h2><p>${list.length?'Modifiez la spécialité, le genre ou la voie de formation.':page==='mob'?'Importez la base de mobilité des inscrits.':page==='onisep'?'Une enquête FISE à six mois est nécessaire.':page==='cdefi'?'Le formulaire utilise les enquêtes à 6 mois et le suivi de la promotion précédente.':'Importez la base d’insertion des diplômés.'}</p>${list.length?btn('reset','RotateCcw','Réinitialiser'):btn('import','Upload','Importer Excel')}</div>`;
 }else if(page==='home')html=atelier.dashboard(batches,f,prefs,demo);
 else html=reportView(rows,buildReport());
 $('content').innerHTML=top+(page==='home'?atelier.bar():'')+filters+html+`<footer>${icon('LockKeyhole',15)} Mode autonome · Les données restent sur cet appareil. Résultats non masqués. ${btn('help','','Aide','link')}</footer>`;
 if(page==='admin')Regles.mount($('editor'),{rows,horizon:f.horizon,label:rows.length?src+' · '+S.label(f):'Aucune donnée pour cette sélection',icon,flash});
 document.title=pageTitle()+' · '+(atelier.design==='D5'?'Trajectoires':Designs.label(atelier.design));
}
function tabs(items,key,active){
 return `<div class="tabs">${items.map(([id,text])=>btn(key,'',text,active===id?'on':'',`data-value="${id}" aria-pressed="${active===id}"`)).join('')}</div>`;
}
function value(m){return !m.d?'N/D':prefs.unit==='count'?m.n:S.percent(m.n,m.d)}
function metricRow(metrics,previous){
 const detail=(m,i)=>{
   const base=m.d?`${m.n} sur ${m.d} ${units[i]}`:'Aucune réponse utile';
   if(!previous)return esc(base);
   const v=Vues.delta(m,previous[i],prefs.unit);
   return (v==='N/D'?'Écart indisponible':`<b>${v}</b> sur un an`)+'<span class="base-line">'+base+'</span>';
 };
 return `<section class="metrics">${metrics.map((m,i)=>!prefs.visible[i]?'':`<article class="card kpi k${i}">
 <div class="kpi-top"><span class="tile">${icon(metricIcons[i],19)}</span><span>${prefs.unit==='count'?Vues.labels[i]:m.name}</span>${only('explain'+i,'Info','Définition · '+m.name,'meta-action')}</div>
 <strong>${value(m)}</strong><small>${detail(m,i)}</small>
 ${!i?`<svg class="waves" viewBox="0 0 260 155" preserveAspectRatio="none" aria-hidden="true">${Array.from({length:18},(_,j)=>`<path d="M ${65+j*5} 170 C ${205+j*3} ${111+j*3} ${130+j*6} ${77-j} 276 ${32+j*5}"/>`).join('')}</svg>`:''}</article>`).join('')}</section>`;
}
function barPanel(rows){
 const data=S.breakdown(rows), hasOne=data.length===1;
 if(prefs.unit==='count')data.sort((a,b)=>b.employed-a.employed);
 const max=prefs.unit==='count'?Math.max(1,...data.map(x=>x.employed)):100;
 return `<section class="card bars-panel">${titlebar('Emploi par spécialité')}
 <div class="bars">${data.map((x,i)=>{
   const w=(prefs.unit==='count'?x.employed:S.pct(x.employed,x.replies)||0)*100/max;
   return `<button type="button" class="bar-row" data-act="focusSpec" data-value="${esc(hasOne?'':x.name)}" title="${esc(x.name)} · ${x.employed} en emploi sur ${x.replies} réponses. ${hasOne?'Afficher tout':'Filtrer'}"><span>${esc(x.name.replace('Mathématiques appliquées','Maths appliquées'))}</span><span class="bar"><i style="width:${w}%"></i></span><b>${value(x.metrics[0])}</b></button>`;
 }).join('')}</div>
 <div class="panel-foot">${btn('details','Table2','Voir les effectifs','link')}</div></section>`;
}
function donut(snap){
 const colors=['var(--a)','#eda549','#7285e0','#46babb','#ba87d5','#9aaaba'];
 let total=0;
 const arcs=snap.states.map((m,i)=>{
   if(!m.n)return '';
   const p=m.n*100/snap.replies,skip=Math.min(p*.14,.55);
   const item=`<circle cx="90" cy="90" r="73" pathLength="100" stroke="${colors[i]}" stroke-dasharray="${p-skip} ${100-p+skip}" stroke-dashoffset="${-total}" fill="none" stroke-width="23"><title>${m.name} · ${m.n} (${S.percent(m.n,m.d)})</title></circle>`;
   total+=p;return item;
 }).join('');
 return `<section class="card donut-panel">${titlebar('Situation des diplômés',only('states','Info','Détail des situations','meta-action'))}
 <div class="donut-wrap"><div class="donut"><svg viewBox="0 0 180 180" role="img" aria-label="Répartition des situations"><g transform="rotate(-90 90 90)">${arcs||'<circle cx="90" cy="90" r="73" stroke="#dee6eb" fill="none" stroke-width="23"/>'}</g></svg><div><strong>${snap.replies}</strong><small>répondants</small></div></div>
 <div class="legend">${snap.states.map((m,i)=>`<div title="${m.n} sur ${m.d}"><i style="background:${colors[i]}"></i><span>${m.name}</span><b>${value(m)}</b></div>`).join('')}</div></div>
 <div class="panel-foot muted">${snap.total-snap.replies} sans réponse exploitable sur ${snap.total} diplômés</div></section>`;
}
function table(b){
 const head=b.head.map((h,i)=>`<th scope="col" class="${i>0?'numeric':''}">${esc(h)}</th>`).join('');
 return `<div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${b.body.map(row=>`<tr>${row.map((v,j)=>`<td class="${typeof v==='number'||v===null?'numeric':''} ${v===null?'muted':''}">${esc(R.display(row,j,b))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function blockCard(b,collapse=false){
 return collapse?`<details class="card block"><summary>${esc(b.title)}${icon('ChevronDown')}</summary>${table(b)}</details>`:`<section class="card block">${titlebar(b.title)}${table(b)}</section>`;
}
function trend(rows){
 const years=S.unique(batches.filter(b=>b.horizon===f.horizon).map(b=>b.year));
 const data=years.map(year=>({year,...S.summary(S.select(batches,{...f,year}))})).filter(x=>x.total);
 return `<section class="card trends">${titlebar('Évolution des promotions',`<span class="subtag">Enquête à ${f.horizon} mois</span>`)}
 <div class="scroll"><table><thead><tr><th>Promotion</th><th>Diplômés</th><th>Répondants</th><th>En emploi</th><th>Taux d’emploi</th><th>Taux de réponse</th></tr></thead><tbody>${data.map(t=>`<tr class="${t.year===f.year?'selected':''}"><td>${btn('setyear','',t.year,'link',`data-value="${t.year}"`)}</td><td>${t.total}</td><td>${t.replies}</td><td>${t.employed}</td><td><span class="mini"><i style="width:${S.pct(t.employed,t.replies)||0}%"></i></span>${S.percent(t.employed,t.replies)}</td><td>${S.percent(t.replies,t.total)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function reportView(rows,data){
 const b=data.blocks;
 let html=`<div class="report-intro"><b>${data.n} ${page==='mob'?'diplômés':'réponses valides'}</b> ${page==='cti'?tabs([['fiche','Selon les fiches'],['actuel','Variante complétée']],'mode',prefs.mode):''}</div>`;
 if(page==='mob')html+=`<div class="metrics mobility">${S.mobility(rows).map((m,i)=>`<div class="card kpi"><div class="kpi-top">${icon(['GraduationCap','BriefcaseBusiness','Layers'][i])} ${m.name}</div><strong>${m.known?m.n:'N/D'}</strong><small>${m.known?m.h+' hommes · '+m.f+' femmes':'Aucune durée renseignée'}</small></div>`).join('')}</div>`;
 html+=note(data.notes[0]);
 if(page==='cti')html+=note('CTI 2023 · Gabarit de travail. Les bases varient selon les champs renseignés. Dépliez les tableaux par filière et la trace des calculs avant de transmettre les résultats.');
 if(page==='cdefi'&&data.notes.some(t=>t.includes('Contrôle du périmètre')))html+=note(data.notes.find(t=>t.includes('Contrôle du périmètre')),'CircleAlert','warn');
 if(page==='onisep'&&data.notes.some(t=>t.includes('salaire')))html+=note(data.notes.find(t=>t.includes('salaire')),'CircleAlert','warn');
 html+=b.map((v,i)=>blockCard(v,page==='cti'&&i>0||page==='mob'&&i>3||page==='onisep'&&i>0)).join('');
 html+=`<div class="card explanation"><h2>Repères de lecture</h2><p>Base = réponses utiles à chaque champ. N/D = donnée indisponible.</p>${data.notes.slice(1).filter(t=>!t.includes('Contrôle du périmètre')&&!t.includes('salaire')).map(t=>`<p>${esc(t)}</p>`).join('')}</div>`;
 return html;
}


function download(bytes,name,mime){
 const url=URL.createObjectURL(new Blob([bytes],{type:mime}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),40000);
}
const xMime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const b64=str=>Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
async function showDemo(){
 const files=await Promise.all(Object.entries(Exemples).map(([name,s])=>ImportExcel.read(b64(s),name)));
 batches=files.flatMap(x=>x.batches);demo=true;lastInsertion=null;page='home';reset();render();
}
function reset(){f={year:0,horizon:page==='mob'?0:6,spec:'',track:'',sex:''};align()}
function updatePage(target){
 if((target==='onisep'&&f.horizon>6))flash('Affichage à 6 mois. Ce formulaire ne couvre pas la vague à '+f.horizon+' mois.');
 if(page!=='mob'&&page!=='onisep'&&page!=='cdefi')lastInsertion={...f};
 if(page==='mob'&&target!=='mob')f=lastInsertion?{...lastInsertion}:{...f,horizon:6,spec:'',track:''};
 if(page==='onisep'&&target!=='onisep'&&f.track==='FISE')f.track=lastInsertion?.track||'';
 page=target;document.body.classList.remove('menu-open');render();window.scrollTo(0,0);
}
function exportPanel(){
 const data=buildReport();
 const names={cti:'CTI · Insertion',mob:'CTI · Mobilité',cdefi:'CDEFI',onisep:'Onisep'};
 const keys=page==='home'?Object.keys(names):[page];
 const forms=keys.map(k=>{
   const ok=Formulaires.available(k,batches);
   return btn('formpdf','FileText',`<span><b>${names[k]} · PDF</b><small>${Formulaires.descriptions[k]}</small>${ok?'':'<small class="amber">Importez le classeur 2022 correspondant.</small>'}</span>${icon('Download')}`,'filebtn',`data-value="${k}" ${ok&&Formulaires.loaded?'':'disabled'}`);
 }).join('');
 modal('Exporter les résultats',`
 ${demo?note('Données fictives de démonstration. Importez les classeurs avant de préparer les formulaires.','FlaskConical','warn'):''}
 <h3>Formulaires · Campagne 2023</h3>
 <p class="sub">Chaque modèle reprend son périmètre complet, indépendamment des filtres à l’écran. Les cases sans données restent vides. Vérifiez les résultats avant diffusion.</p>
  ${Formulaires.loaded?note('Quatre modèles chargés sur cet appareil.','FileCheck2'):`<div class="import-alerts"><strong>Charger les modèles pour activer les PDF</strong><p>Sélectionnez Modeles_Polytech_2023.json une fois par session. Le fichier reste sur cet appareil.</p>
 <input id="models" type="file" accept=".json,application/json" hidden>
 ${btn('models','Upload','Charger les modèles','btn')}<p role="alert" id="model-error"></p></div>`}
 <div class="stack">${forms}</div>
 <h3>Vue filtrée · ${esc(data.title)}</h3><p class="sub">${esc(data.label)}</p>
 <div class="stack">${[['xlsx','FileSpreadsheet','Classeur Excel','Tableaux modifiables de la sélection.']].map(([key,ico,title,txt])=>btn('save'+key,ico,`<span><b>${title}</b><small>${txt}</small></span>${icon('Download')}`,'filebtn')).join('')}</div>
 <div id="result" role="status"></div>`);
}
async function generate(ext,form){
 const data=buildReport();
 const enabled=dialog.querySelectorAll('.filebtn:enabled');enabled.forEach(el=>el.disabled=true);
 $('result').textContent='Préparation du fichier…';
 try{
   const bytes=form?await Formulaires.pdf(form,batches):R.toExcel(data);
   const name=form?[demo?'DEMO':'Formulaire',form,'2022',form==='cti'?'fiche':''].filter(Boolean).join('_'):['Trajectoires',demo?'demo':'',page==='home'?'insertion_'+atelier.view:page,f.year,f.horizon?f.horizon+'m':'',f.spec,f.track,f.sex,page==='cti'?prefs.mode:''].filter(Boolean).join('_').replace(/[^\p{L}\d_]+/gu,'-');
   download(bytes,name+'.'+ext,ext==='pdf'?'application/pdf':xMime);dialog.close();flash('Le fichier est prêt. Retrouvez-le dans vos téléchargements.');
 }catch(e){if($('result'))$('result').textContent='Export impossible. '+e.message;enabled.forEach(el=>el.disabled=false)}
}
function settings(){
 const checks=(key,items)=>items.map((n,i)=>`<label class="check"><input type="checkbox" data-array="${key}" value="${i}" ${prefs[key][i]?'checked':''}>${esc(n)}</label>`).join('');
 modal('Personnaliser',`<form id="preferences"><h3>Affichage du tableau de bord</h3>
 <div class="radios">${[['percent','Pourcentages'],['count','Effectifs']].map(([v,n])=>`<label><input name="unit" type="radio" value="${v}" ${prefs.unit===v?'checked':''}>${n}</label>`).join('')}</div>
 ${atelier.design==='D1'?`<h3>Couleur principale</h3><div class="swatches">${R.tones.map((c,i)=>`<label title="${['Sarcelle','Bleu','Violet','Terre cuite'][i]}"><input name="color" type="radio" value="${i}" aria-label="${['Sarcelle','Bleu','Violet','Terre cuite'][i]}" ${(page==='home'?atelier.tone():prefs.color)===i?'checked':''}><i style="background:${c}">${icon('Check')}</i></label>`).join('')}</div>`:''}
 <h3>Chiffres clés des vues A1 et B1</h3><div class="check-grid">${checks('visible',names)}</div>
 <h3>Rubriques de la synthèse A</h3><div class="check-grid">${checks('sections',panelNames)}</div>
 <h3>Tableaux et formulaires</h3>
 <label class="check"><input type="checkbox" name="split" ${prefs.split?'checked':''}>Afficher les colonnes hommes et femmes</label>
 <div class="modal-foot">${btn('prefreset','RotateCcw','Par défaut','link')}<button class="btn primary" type="submit">Appliquer</button></div><div class="error-text" id="prefError"></div></form>`,true);
 $('preferences').onsubmit=e=>{
   e.preventDefault();const form=e.currentTarget;
   const values=k=>[...form.querySelectorAll('[data-array="'+k+'"]')].map(el=>el.checked);
   if(!values('visible').some(Boolean)){$('prefError').textContent='Gardez au moins un chiffre clé.';return}
   if(form.elements.color&&+form.elements.color.value!==(page==='home'?atelier.tone():prefs.color))atelier.paint(+form.elements.color.value);
   prefs={...prefs,unit:form.elements.unit.value,color:form.elements.color?+form.elements.color.value:prefs.color,split:form.elements.split.checked,visible:values('visible'),sections:values('sections')};
   dialog.close();render();flash('Affichage personnalisé pour cette session.');
 };
}
function picker(){
 pending=null;
 modal('Importer les enquêtes',`<p class="intro">Sélectionnez la base d’insertion, la base de mobilité ou les deux. Les colonnes sont repérées par leur intitulé.</p>
 <input type="file" id="files" accept=".xlsx" multiple hidden>
 <button type="button" class="drop" id="drop" data-act="pick">${icon('CloudUpload',35)}<b>Déposer les fichiers Excel ici</b><span>ou parcourir mes fichiers</span><small>.xlsx · 25 Mo maximum par classeur</small></button>
 <div id="review" aria-live="polite"></div>
 <div class="templates"><h3>Exemples de fichiers compatibles</h3>${Object.keys(Exemples).map((name,i)=>btn('sample','FileSpreadsheet',i?'Mobilité (.xlsx)':'Insertion (.xlsx)','link',`data-value="${name}"`)).join('')}</div>
 ${note('Traitement dans votre navigateur. L’import remplace la démonstration ou les vagues de même promotion et même délai. Un rechargement efface la session.','LockKeyhole')}`);
 $('files').onchange=e=>prepare([...e.target.files]);
 const drop=$('drop');
 for(const ev of ['dragenter','dragover','dragleave','drop'])drop.addEventListener(ev,e=>{
   e.preventDefault();drop.classList.toggle('over',!['drop','dragleave'].includes(ev));
   if(ev==='drop')prepare([...e.dataTransfer.files]);
 });
}
async function prepare(files){
 if(!files.length||reading)return;
 const review=$('review');pending=null;reading=true;review.innerHTML='<p>Lecture et vérification des feuilles…</p>';
 try{
   const result=[],ignored=[];
   if(files.length>10)throw Error('Ajoutez au maximum 10 fichiers à la fois.');
   for(const file of files){
     if(!/\.xlsx$/i.test(file.name))throw Error('Le format attendu est .xlsx.');
     if(file.size>25*1024*1024)throw Error('Fichier trop volumineux. Maximum 25 Mo par classeur.');
     const parsed=await ImportExcel.read(await file.arrayBuffer(),file.name);
     for(const b of parsed.batches){
       if(result.some(z=>same(z,b)))throw Error('Deux feuilles couvrent la même promotion et le même délai. Gardez une seule source par vague.');
       result.push(b);
     }
     ignored.push(...parsed.ignored);
   }
   if(!review.isConnected)return;
   pending=result;
   review.innerHTML=listing(result,false)+(ignored.length?note('Feuilles ignorées : '+ignored.join(', ')):'')+`<div class="modal-foot">${btn('close','','Annuler')}${btn('confirm','Check','Utiliser ces données','btn primary')}</div>`;
 }catch(e){review.innerHTML=note(e.message,'CircleAlert','warn')}
 finally{reading=false;if($('files'))$('files').value=''}
}
const same=(a,b)=>a.year===b.year&&a.horizon===b.horizon;
function listing(list,tools=true){
 return `<div class="filelist">${list.map((b,i)=>{
   const alerts=b.issues.filter(it=>!it.corrected);
   const issues=alerts.length,summary=issues===1?'1 alerte non bloquante':issues+' alertes non bloquantes';
   const details=issues?`<section class="import-alerts"><strong>Import possible · ${summary}</strong><ul>${alerts.map(it=>`<li>${esc(Formulaires.alertText(b,it))}</li>`).join('')}</ul></section>`:'';
   return `<div class="record"><div><b>${esc(b.kind==='mob'?'Mobilité · '+b.year:'Promotion '+b.year+' · '+b.horizon+' mois')}</b><small>${esc(b.filename)} · ${esc(b.sheet)}</small><small>${b.rows.length} diplômés · ${b.horizon?S.valid(b.rows).length+' réponses valides':b.excluded+' dossiers écartés'}${b.horizon&&b.excluded?' · '+b.excluded+' doublons écartés':''}</small>${details}</div>
   ${tools?btn('audit',issues?'CircleAlert':'FileCheck2',issues?'Consulter':'Contrôle','link '+(issues?'amber':''),`data-value="${i}"`):issues?'':'<span class="good">Prêt</span>'}</div>`
 }).join('')}</div>`;
}
function reconciliation(){
 const items=Vues.reconcile(batches);
 if(!items.length)return '';
 return '<h3>Contrôle croisé des effectifs</h3><p class="sub">Comparaison des diplômés par spécialité et par genre. Les deux bases restent indépendantes. Seuls les écarts sont détaillés.</p>'+
 items.map(r=>`<p class="intro"><b>${r.year} · ${r.horizon} mois</b> — Insertion ${r.ins} · Mobilité ${r.mob}</p>`+(r.body.length?table({head:['Spécialité','Genre','Insertion','Mobilité','Écart'],body:r.body,percent:[]}):note('Les effectifs concordent. Les identités individuelles ne sont pas vérifiées.','CircleCheckBig'))).join('');
}
function sources(){
 modal('Mes données',`<p class="intro">${demo?'Les enquêtes de démonstration sont fictives. Importez les classeurs de l’école pour calculer les résultats réels.':'Vos données restent en mémoire dans cet onglet. Exportez vos résultats avant de le fermer.'}</p>${listing(batches)}${reconciliation()}
 <div class="modal-foot">${demo?'':btn('erase','Trash2','Vider la session','link danger')}${btn('import','Upload','Importer Excel','btn primary')}</div>`,true);
}
const labels={id:'Identifiant utilisé pour les doublons',year:'Promotion',track:'Formation',rank:'Rang du poste',volunteer:'Type de volontariat',sectorFirst:'Secteur du premier emploi',city:'Ville',founder:'Création d’entreprise',salary:'Salaire brut annuel',reply:'Réponse',spec:'Spécialité',sex:'Genre',status:'Situation',study:'Études',delayFirst:'Délai du premier emploi',delayNow:'Délai du poste actuel',contractFirst:'Premier contrat',contract:'Contrat actuel',positionFirst:'Premier statut',position:'Statut actuel',country:'Pays',dep:'Département',sector:'Secteur',work:'Stage',school:'Études',dd:'Double diplôme',grad:'Diplômé'};
function audit(i){
 const b=batches[i],col=b.columns;
 const fields=Object.entries(labels).filter(([k])=>col[k]).map(([k,name])=>[name,col[k]]);
 const issues=b.issues.map((item,j)=>`<div class="record"><div><b>Ligne ${item.line}</b><small>${esc(Formulaires.alertText(b,item))}</small></div>${item.field?btn('fix','SquarePen',item.corrected?'Corrigé':'Corriger','link',`data-value="${i}-${j}"`):''}</div>`).join('');
 modal(b.sheet,`<p class="intro">${esc(b.filename)}</p>${issues||note('Aucune anomalie détectée par les contrôles automatiques.','CircleCheckBig')}
 ${b.horizon?note('Les non-répondants restent dans le dénominateur du taux de réponse. Une valeur manquante exclut uniquement la ligne du calcul concerné.'):note('Seules les lignes indiquées comme diplômées sont retenues.')}
 <h3>Colonnes reconnues</h3>${table({head:['Champ','Colonne Excel'],body:fields,percent:[]})}
 <div class="modal-foot">${btn('sources','Database','Mes données')}</div>`);
}
function fix(id){
 const [i,j]=id.split('-').map(Number),item=batches[i].issues[j];
 const opts={status:{none:'Non-réponse',job:'En activité',vie:'Volontariat',study:'Études hors thèse',phd:'Thèse',seek:'Recherche d’emploi',other:'Autre'},location:{fr:'France',abroad:'Étranger'},sex:{H:'Homme',F:'Femme'}}[item.field];
 const control=opts?`<select id="correct" required><option value="">Choisir…</option>${Object.entries(opts).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>`:'<input id="correct" required maxlength="160" placeholder="Saisir la valeur">';
 modal('Corriger la ligne '+item.line,`<p class="intro">${esc(item.msg)} La correction s’applique à cette session uniquement. Le fichier source reste intact.</p>
 <form id="fix"><label class="edit">Nouvelle valeur${control}</label><div id="fixError" class="error-text"></div>
 <div class="modal-foot">${btn('audit','','Retour','btn',`data-value="${i}"`)}<button type="submit" class="btn primary">Enregistrer</button></div></form>`);
 $('fix').onsubmit=e=>{e.preventDefault();try{ImportExcel.correct(item,$('correct').value);render();audit(i)}catch(e){$('fixError').textContent=e.message}};
}
function help(){
 modal('Guide d’utilisation',`<div class="guide"><h3>1. Choisir les données</h3><p>« Importer Excel » lit une ou plusieurs enquêtes .xlsx. Nommez les onglets « Promo 2022 à 6 mois » ou « Promo 2021 à 18 mois » et indiquez l’année dans le nom du fichier de mobilité. Les exemples sont téléchargeables dans la fenêtre d’import.</p>
 <h3>2. Vérifier les réponses</h3><p>Dans « Mes données », ouvrez le contrôle d’une feuille pour vérifier les colonnes et corriger les anomalies. Une cellule vide n’est jamais convertie en zéro. « N/D » signifie que le calcul n’a pas de base exploitable.</p>
 <h3>3. Explorer</h3><p>Choisissez une promotion, puis une vague disponible. Cliquez sur une barre pour isoler une spécialité. FISE désigne la formation sous statut étudiant, FISA l’apprentissage. Les filières de la base de mobilité sont conservées séparément des enquêtes d’emploi.</p>
 <h3>4. Restituer</h3><p>Les PDF suivent les modèles de la campagne 2023. Les filtres et le design à l’écran ne changent pas les formulaires. Le classeur Excel reprend la sélection affichée. Vérifiez les petits effectifs avant diffusion.</p>
 <h3>5. Composer la vue de la direction</h3><p>Parcourez A, B et C. Les filtres restent identiques. Ajoutez un élément avec son bouton + puis ouvrez « Ma sélection ». Les flèches changent l’ordre. La « Fiche de choix » permet de télécharger le relevé et vos notes ou les maquettes PDF vierges.</p>
 <h3>6. Adapter les indicateurs</h3><p>Dans « Administration », créez une règle ou adaptez un modèle. Indiquez sa base et les réponses à compter, puis vérifiez l’aperçu. Les règles actives apparaissent sous les graphiques et dans les deux exports du tableau de bord. Conservez-les en JSON avant de quitter la page. Seul le mode services sur serveur local gère les accès distincts et le masquage de démonstration. La vue autonome est réservée au traitement local par une personne autorisée.</p>
 ${note('Un rechargement rétablit la démonstration. Aucun classeur ni identifiant n’est envoyé à un serveur.','ShieldCheck')}</div>`);
}
document.addEventListener('change',async e=>{
 if(e.target.id==='models'){
   const file=e.target.files[0];if(!file)return;
   try{await Formulaires.loadModels(file);if($('models')===e.target)exportPanel()}
   catch(err){e.target.value='';if($('model-error'))$('model-error').textContent=err.message}
   return;
 }
 const k=e.target.dataset.filter;if(!k)return;
 f[k]=['year','horizon'].includes(k)?+e.target.value:e.target.value;render();
 document.querySelector('[data-filter="'+k+'"]')?.focus({preventScroll:true});
});
document.addEventListener('click',async e=>{
 const target=e.target.closest('[data-act]');if(!target)return;
 const {act,value:v,to}=target.dataset;
 if(act!=='menu')document.body.classList.remove('menu-open');
 const actions={
   page:()=>updatePage(to),menu:()=>document.body.classList.toggle('menu-open'),close:()=>dialog.close(),
   reset:()=>{reset();render()},sources,import:picker,help,prefs:settings,export:exportPanel,
   models:()=>$('models').click(),pick:()=>$('files').click(),sample:()=>download(b64(Exemples[v]),v,xMime),
   audit:()=>audit(+v),fix:()=>fix(v),formpdf:()=>generate('pdf',v),savexlsx:()=>generate('xlsx'),
   confirm:()=>{
     if(!pending)return;
     batches=[...(demo?[]:batches.filter(old=>!pending.some(next=>same(old,next)))),...pending];
     page=pending.some(b=>b.kind==='ins')?'home':'mob';demo=false;
     const added=pending.length,byKind=pending.filter(b=>(page==='mob')===(b.kind==='mob')).sort((a,b)=>b.year-a.year||a.horizon-b.horizon);
     pending=null;lastInsertion=null;dialog.close();reset();f.year=byKind[0].year;f.horizon=byKind[0].horizon;render();
     flash(added+' feuille'+(added>1?'s importées':' importée')+' · Résultats mis à jour.');window.scrollTo(0,0);
   },
   erase:()=>modal('Vider la session ?',`<p class="intro">Les données, les corrections, les choix et les règles personnelles seront effacés de la mémoire. Téléchargez vos notes et vos règles avant de continuer. Vous retrouverez les données fictives.</p><div class="modal-foot">${btn('sources','','Annuler')}${btn('demo','','Vider la session','btn primary')}</div>`),
   demo:async()=>{dialog.close();atelier.clear();Formulaires.clear();prefs=structuredClone(R.def);Regles.load({...Regles.save(),rules:[]});await showDemo()},
   prefreset:()=>{atelier.paint(null);prefs=structuredClone(R.def);dialog.close();render()},
   unit:()=>{prefs.unit=v;render()},mode:()=>{prefs.mode=v;render()},
   focusSpec:()=>{f.spec=v;render()},setyear:()=>{f.year=+v;render()},
   details:()=>modal('Effectifs par spécialité',table(R.report('home',batches,f,{...prefs,sections:[true,true,true,true]},demo).blocks.find(b=>b.title==='Emploi par spécialité')),true),
   states:()=>modal('Situation des diplômés',table(R.report('home',batches,f,{...prefs,sections:[true,true,true,true]},demo).blocks.find(b=>b.title==='Situation des diplômés'))+note('Les catégories sont exclusives. Les thèses et le volontariat sont aussi inclus dans le taux d’emploi.'),true)
 };
 try{
   if(atelier.handle(act,v,prefs))return;
   if(act.startsWith('explain')){
     const x=S.summary(S.select(batches,f)).metrics[+act.slice(-1)];
     modal(x.name,`<p class="intro">${esc(x.info)}</p>${note(x.d?x.n+' sur '+x.d+' · '+S.percent(x.n,x.d):'Aucune réponse utile.','Calculator')}`);
   }else if(actions[act])await actions[act]();
 }catch(err){console.error(err);flash(err.message,true)}
});
$('shade').onclick=()=>document.body.classList.remove('menu-open');
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('menu-open')});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
dialog.addEventListener('close',()=>{if(dialog.open)return;pending=null;dialog.innerHTML=''});
showDemo().catch(err=>{
 demo=false;render();flash('Lecture de la démonstration impossible. '+err.message,true);console.error(err);
});
})();
