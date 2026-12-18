/* Définitions et versions locales. L’export ordinaire écarte les résultats.
   L’archive facultative ajoute les relevés agrégés, sans lignes d’enquête. */
(function(G){
'use strict';
const bases={
 valid:['Réponses valides',r=>!!r.status],
 all:['Tous les diplômés',()=>true],
 job:['En activité professionnelle',r=>r.status==='job'],
 emp:['En emploi, thèses et volontariat inclus',r=>['job','vie','phd'].includes(r.status)],
 paid:['En activité ou en volontariat',r=>['job','vie'].includes(r.status)]
};
const fields={
 status:['Situation',{job:'En activité',seek:'En recherche',phd:'En thèse',vie:'En volontariat',study:'Études hors thèse',other:'Autre situation'}],
 location:['Lieu du poste',{fr:'France',abroad:'Étranger'}],
 contract:['Contrat actuel',{cdi:'CDI',cdd:'CDD',volontariat:'Volontariat',other:'Autre contrat renseigné'}],
 contractFirst:['Premier contrat',{cdi:'CDI',cdd:'CDD',volontariat:'Volontariat',other:'Autre contrat renseigné'}],
 position:['Statut actuel',{cadre:'Cadre','non cadre':'Non cadre'}],
 positionFirst:['Premier statut',{cadre:'Cadre','non cadre':'Non cadre'}],
 delay:['Délai du premier emploi complété',null],
 delayFirst:['Délai du premier emploi déclaré',null],
 delayNow:['Délai du poste actuel',null],
 track:['Voie de formation',{FISE:'FISE',FISA:'FISA',FISEA:'FISEA',Cpro:'Cpro',FC:'Continue'}],
 sex:['Genre',{F:'Femme',H:'Homme'}]
};
const ops={eq:'est',ne:'diffère de',lt:'<',le:'≤',gt:'>',ge:'≥',set:'renseigné',blank:'non renseigné'};
const join={all:'Toutes les conditions (ET)',any:'Au moins une condition (OU)'};
const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const available=k=>fields[k][1]?['eq','ne','set','blank']:['lt','le','eq','ge','gt','set','blank'];
const needs=op=>op!=='set'&&op!=='blank';
const cond=(field='status',value='job',op='eq')=>({field,value,op});
const example=(name,base,criteria,denominator=[],match='all')=>({name,base,criteria,denominator,match,active:true});
const examples=[
 example('Taux d’emploi','valid',['job','phd','vie'].map(k=>cond('status',k)),[],'any'),
 example('CDI parmi les contrats actuels','job',[cond('contract','cdi')],[cond('contract',null,'set')]),
 example('Premier emploi en moins de 2 mois','emp',[cond('delay',2,'lt')],[cond('delay',null,'set')]),
 example('Part de cadres en France','job',[cond('position','cadre')],[cond('location','fr'),cond('position',null,'set')]),
 example('Taux de réponse','all',[cond('status',null,'set')]),
 example('Emplois à l’étranger','emp',[cond('location','abroad')],[cond('location',null,'set')])
];
const clone=x=>JSON.parse(JSON.stringify(x));
let rules=[],draft=null;
function ensure(test,msg='Format des règles non reconnu.'){if(!test)throw Error(msg)}
function validCondition(c){
 ensure(c&&has(fields,c.field)&&available(c.field).includes(c.op),'Champ ou comparaison non reconnu.');
 const values=fields[c.field][1];
 if(!needs(c.op))ensure(c.value===null);
 else if(values)ensure(has(values,c.value),'Valeur inconnue pour le champ choisi.');
 else ensure(Number.isFinite(c.value)&&c.value>=0&&c.value<=600,'Saisissez un délai de 0 à 600 mois.');
 return cond(c.field,c.value,c.op);
}
const horizons=[0,6,12,15,18];
const applies=(r,horizon)=>!r.horizon||r.horizon===horizon;
function cleanText(x,max,required=false){
 ensure(typeof x==='string'&&(!required||x.trim())&&x.length<=max&&!/[<>\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(x),'Vérifiez les libellés, leur longueur et les champs obligatoires.');
 return x.trim();
}
function stamp(t){
 if(t==null)return null;
 ensure(typeof t==='string'&&t.length===24&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t,'Date de version incorrecte.');
 return t;
}
function readResult(v,horizon){
 if(v==null)return null;
 const {n,d,total}=v;
 ensure([n,d,total].every(Number.isSafeInteger)&&0<=n&&n<=d&&d<=total,'Comptages incohérents dans l’historique.');
 ensure(horizons.includes(v.horizon)&&(!horizon||horizon===v.horizon)&&stamp(v.date),'Périmètre du relevé invalide.');
 return {n,d,total,date:v.date,label:cleanText(v.label,400),horizon:v.horizon};
}
function definition(r){
 ensure(r&&typeof r.id==='string'&&/^perso-[a-zA-Z0-9-]{1,60}$/.test(r.id));
 const name=cleanText(r.name,70,true),requester=cleanText(r.requester??'Direction',50,true);
 const code=cleanText(r.code??'',24).toUpperCase(),horizon=r.horizon??0;
 ensure(/^[A-Z0-9._-]{0,24}$/.test(code),'Utilisez des lettres, chiffres, points ou tirets pour la référence.');
 ensure(horizons.includes(horizon),'Échéance inconnue.');
 ensure(has(bases,r.base)&&has(join,r.match)&&typeof r.active==='boolean');
 ensure(Array.isArray(r.denominator)&&Array.isArray(r.criteria)&&r.criteria.length>=1&&r.criteria.length<=6&&r.denominator.length<=6);
 return {id:r.id,name,requester,code,horizon,base:r.base,active:r.active,match:r.match,denominator:r.denominator.map(validCondition),criteria:r.criteria.map(validCondition)};
}
function readVersion(raw,revision){
 const r=definition(raw);
 ensure((raw.revision??1)===revision,'Suite des versions incohérente.');
 return {...r,revision,savedAt:stamp(raw.savedAt),result:readResult(raw.result,r.horizon)};
}
function validate(list){
 ensure(Array.isArray(list)&&list.length<=30,'Limite de 30 indicateurs par configuration.');
 const ids=new Set(),names=new Set(),codes=new Set();
 return list.map(raw=>{
   ensure(raw&&Array.isArray(raw.history??[]));
   const previous=raw.history??[],r=readVersion(raw,previous.length+1);
   const nameKey=[r.requester,r.name].join('|').toLowerCase(),codeKey=[r.requester,r.code].join('|').toLowerCase();
   ensure(!ids.has(r.id),'Identifiant déjà présent.');
   ensure(!names.has(nameKey),'Ce demandeur possède déjà un indicateur de ce nom.');
   ensure(!r.code||!codes.has(codeKey),'Ce demandeur utilise déjà cette référence.');
   ids.add(r.id);names.add(nameKey);if(r.code)codes.add(codeKey);
   const history=previous.map((item,i)=>{
     ensure(item?.id===r.id&&!item.history,'Historique lié à un autre indicateur.');
     return readVersion(item,i+1);
   });
   return {...r,history};
 });
}
function inspect(snapshot){
 ensure(snapshot&&snapshot.format==='trajectoires-regles'&&[1,2].includes(snapshot.version));
 return validate(snapshot.rules);
}
function load(snapshot){rules=inspect(snapshot);draft=null}
function save({includeResults=false}={}){
 const exportRules=clone(rules);
 if(!includeResults)for(const r of exportRules)for(const item of [r,...r.history])delete item.result;
 return {format:'trajectoires-regles',version:2,rules:exportRules};
}
function resultFor(r,{rows,horizon=0,label=''},date){
 if(!r.active||!Array.isArray(rows)||!rows.length||!applies(r,horizon))return null;
 const {n,d}=measure(r,rows);
 const scope=String(label).replace(/[<>\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,400);
 return {n,d,total:rows.length,date,label:scope,horizon};
}
// Une édition remet uniquement la définition au moteur. L’historique provient
// de la version déjà enregistrée, et non de la copie modifiée dans le formulaire.
function record(input,scope={}){
 const def=definition(input),before=rules.find(r=>r.id===def.id),date=new Date().toISOString();
 const history=before?[...before.history]:[];
 if(before){
   const {history:ignored,...version}=before;
   if(!version.result)version.result=resultFor(version,scope,date);
   history.push(version);
 }
 const draftVersion={...def,history,revision:history.length+1,savedAt:date,result:resultFor(def,scope,date)};
 const next=before?rules.map(r=>r.id===def.id?draftVersion:r):[...rules,draftVersion];
 rules=validate(next);
 return clone(rules.find(r=>r.id===def.id));
}
function valueOf(row,field){
 let v=field==='delay'?(row.delayFirst??(row.first?row.delayNow:null)):row[field];
 if(field.startsWith('contract')&&v&&!has(fields[field][1],v))v='other';
 return fields[field][1]?(has(fields[field][1],v)?v:null):(Number.isFinite(v)&&v>=0?v:null);
}
function accepts(row,c){
 const v=valueOf(row,c.field),x=c.value;
 if(c.op==='blank')return v===null;
 if(v===null)return false;
 return {eq:v===x,ne:v!==x,lt:v<x,le:v<=x,gt:v>x,ge:v>=x,set:true}[c.op];
}
function describe(c){
 const [name,values]=fields[c.field];
 const v=needs(c.op)?' '+(values?values[c.value]:String(c.value).replace('.',',')+' mois'):'';
 return name+' '+ops[c.op]+v;
}
function method(r){
 const base=[bases[r.base][0],...r.denominator.map(describe)].join(' ET ');
 const ref=[r.requester||'Direction',r.code,'v'+(r.revision||1),r.horizon?r.horizon+' mois':'Toutes échéances'].filter(Boolean).join(' · ');
 return ref+'. Base = '+base+'. Dans cette base, compter les lignes où '+r.criteria.map(describe).join(r.match==='any'?' OU ':' ET ')+'.';
}
function measure(r,rows){
 const base=rows.filter(x=>bases[r.base][1](x)&&r.denominator.every(c=>accepts(x,c)));
 const num=base.filter(x=>r.criteria[r.match==='all'?'every':'some'](c=>accepts(x,c)));
 const bySex=(a,k)=>a.filter(r=>r.sex===k).length;
 return {id:r.id,name:r.name,revision:r.revision,requester:r.requester,code:r.code,n:num.length,d:base.length,h:bySex(num,'H'),f:bySex(num,'F'),u:bySex(num,'NR'),dh:bySex(base,'H'),df:bySex(base,'F'),info:method(r)};
}
const metrics=(rows,horizon=0)=>rules.filter(r=>r.active&&applies(r,horizon)).map(r=>{
 const m=measure(r,rows);
 m.name=[r.requester,r.code,r.name].filter(Boolean).join(' · ');
 return m;
});
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const opts=(entries,val)=>entries.map(([key,name])=>`<option value="${esc(key)}" ${val===key?'selected':''}>${esc(name)}</option>`).join('');
const choices=obj=>Object.entries(obj).map(([k,v])=>[k,v[0]]);
const percent=v=>v.d?(v.n/v.d).toLocaleString('fr-FR',{style:'percent',maximumFractionDigits:1}):'N/D';
const uid=()=>'perso-'+(G.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));
function mount(root,{rows=[],label='',horizon=0,icon=()=>'',flash=()=>{},changed=()=>{}}={}){
 root.classList.add('rg-root');
 let pending=null;
 const scope={rows,horizon,label};
 const find=key=>root.querySelector('[data-rg="'+key+'"]');
 const button=(act,txt,cls='rg-link',ico='')=>`<button type="button" class="${cls}" data-rg-do="${act}">${ico?icon(ico,16):''}${txt}</button>`;
 const fresh=i=>({...clone(examples[i]),id:uid(),requester:'Direction',code:'',horizon:0,revision:1});
 const when=t=>t?new Date(t).toLocaleString('fr-FR'):'Date initiale non renseignée';
 function versions(r){
   const lines=[r,...r.history.slice().reverse()].map(v=>{
     const a=v.result;
     return `<li><strong>Version ${v.revision} · ${v.active?'Active':'Désactivée'}</strong> <small>${esc(when(v.savedAt))}</small>
      <p>${esc(v.name)} · ${esc(method(v))}</p>
      ${a?`<p class="rg-archive">Relevé du ${esc(when(a.date))} · ${esc(a.label||'Sélection sans libellé')}<br>${a.d?a.n+' sur '+a.d+' · '+percent(a):'N/D · Base vide'} · ${a.total} lignes dans la sélection · ${a.total-a.d} hors base</p>`:'<small>Aucun relevé conservé pour cette version.</small>'}</li>`;
   }).join('');
   return `<details class="rg-history"><summary>Historique · ${r.revision} version${r.revision>1?'s':''}</summary><small>Identifiant stable · ${esc(r.id)}</small><ol>${lines}</ol></details>`;
 }
 function filterRow(c,k,j){
   const key=k+'-'+j,option=fields[c.field][1],removable=k==='denominator'||draft.criteria.length>1;
   const control=(name,items)=>`<select aria-label="${name==='field'?'Champ':name==='op'?'Opérateur':'Valeur'} ${j+1}" data-rg="${key}-${name}">${opts(items,c[name])}</select>`;
   return `<div class="rg-rule">${control('field',choices(fields))}${control('op',available(c.field).map(op=>[op,ops[op]]))}
     ${!needs(c.op)?'<span></span>':option?control('value',Object.entries(option)):`<label class="rg-num"><input aria-label="Délai en mois" type="number" step="any" min="0" max="600" data-rg="${key}-value" value="${esc(c.value)}"> mois</label>`}
     ${removable?button('drop-'+key,'<span class="rg-sr">Retirer la condition '+(j+1)+'</span>','rg-minus','X'):''}</div>`;
 }
 const filters=k=>draft[k].map((c,i)=>filterRow(c,k,i)).join('')+(draft[k].length<6?button('add-'+k,k==='criteria'?'Ajouter un critère':'Restreindre la base','rg-link','ListFilter'):'');
 function preview(){
   if(!draft||!find('preview'))return;
   if(!applies(draft,horizon)){
     find('preview').innerHTML='<p>Cette règle concerne une enquête à '+draft.horizon+' mois. Sélectionnez cette échéance pour calculer un résultat.</p>';
     return;
   }
   const v=measure(draft,rows);
   const invalid=[...draft.criteria,...draft.denominator].some(c=>!fields[c.field][1]&&needs(c.op)&&(!Number.isFinite(c.value)||c.value<0||c.value>600));
   find('preview').innerHTML=invalid?'Saisissez un délai de 0 à 600 mois.':`<strong>${percent(v)}</strong><b>${v.d?v.n+' sur '+v.d:'Base vide'}</b><p>${esc(v.info)}</p>`;
 }
 function editor(){
   return `<article class="card rg-edit"><div class="rg-flex"><h2>${rules.some(x=>x.id===draft.id)?'Modifier la règle':'Nouvelle règle'}</h2>${button('cancel','Annuler')}</div>
    <div class="rg-columns"><div><label class="rg-label">Nom de l’indicateur<input data-rg="name" maxlength="70" value="${esc(draft.name)}" placeholder="Ex. Part de CDI"></label>
    <div class="rg-meta">
      <label class="rg-label">Demandeur<input data-rg="requester" maxlength="50" value="${esc(draft.requester)}" placeholder="Direction, CTI, Onisep…"></label>
      <label class="rg-label">Référence facultative<input data-rg="code" maxlength="24" value="${esc(draft.code)}" placeholder="Code métier"></label>
      <label class="rg-label">Enquête<select data-rg="horizon">${opts(horizons.map(h=>[h,h?h+' mois':'Toutes']),draft.horizon)}</select></label>
    </div>
    <h3>Population de référence</h3><select aria-label="Population de référence" data-rg="base">${opts(choices(bases),draft.base)}</select>
    ${filters('denominator')}
    <h3>Critères à compter dans cette population</h3>
    ${draft.criteria.length>1?`<select aria-label="Combinaison des critères" data-rg="match">${opts(Object.entries(join),draft.match)}</select>`:''}
    ${filters('criteria')}</div>
    <div><div class="rg-box"><div class="rg-kicker">Aperçu de la sélection</div><small>${esc(label)}</small><div data-rg="preview" aria-live="polite"></div></div>
    <p class="rg-tip">Pour exclure les valeurs absentes du dénominateur, restreignez la base au champ « renseigné ». Le délai complété utilise le poste actuel seulement si c’est le premier.</p>
    <label class="rg-check"><input type="checkbox" data-rg="active" ${draft.active?'checked':''}>Afficher dans le tableau de bord</label>
    ${button('save','Enregistrer la règle','btn primary','Check')}<div data-rg="error" role="alert"></div></div></div></article>`;
 }
 function view(){
   if(draft){root.innerHTML=editor();preview();return}
   root.innerHTML=`<article class="card rg-head"><div class="rg-flex"><div><h2>Indicateurs personnalisés</h2><p>Les règles s’appliquent aux enquêtes d’insertion. Les calculs des formulaires restent inchangés.</p></div>${button('new','Nouvel indicateur','btn primary','Calculator')}</div>
   <div class="rg-template"><label for="rg-template">Partir d’un exemple</label><select id="rg-template" data-rg="template">${opts(examples.map((r,i)=>[i,r.name]),0)}</select>${button('example','Adapter','btn','SquarePen')}</div></article>
   ${rules.map((r,i)=>{
     const v=measure(r,rows);
     const result=!r.active?'Désactivée':!applies(r,horizon)?'Hors échéance':`<strong>${percent(v)}</strong><small>${v.d?v.n+' sur '+v.d:'Base vide'}</small>`;
     return `<article class="card rg-item"><div class="rg-flex"><div><h3>${esc(r.name)}</h3><p>${esc(v.info)}</p></div><div class="rg-result">${result}</div></div>
      <div class="rg-tools">${button('toggle-'+i,r.active?'Désactiver':'Réactiver','rg-link',r.active?'Eye':'EyeOff')}${button('edit-'+i,'Modifier','rg-link','SquarePen')}</div>${versions(r)}</article>`;
   }).join('')||'<div class="rg-empty">Aucune règle personnelle enregistrée. Créez un indicateur ou adaptez un exemple.</div>'}
   <article class="card rg-files"><div><h3>Conserver mes règles</h3><p>Les règles restent dans cet onglet. Le fichier de règles conserve les définitions et leurs versions. L’archive interne ajoute les résultats agrégés des versions et leurs filtres. Réservez-la aux personnes habilitées, surtout en cas de petits effectifs.</p></div>
   <div class="rg-tools">${rules.length?button('download','Télécharger les règles','btn','Download')+button('archive','Archive avec résultats','btn','FileDown'):''}${button('read','Importer un fichier JSON','btn','Upload')}<input data-rg="file" type="file" accept=".json,application/json" hidden></div>
   ${pending?`<div class="rg-tools">Le remplacement effacera les règles et l’historique de cet onglet. Conservez une archive avant de charger les ${pending.length} définitions importées. ${button('cancel','Annuler')}${button('replace','Confirmer','btn primary')}</div>`:''}
   <div data-rg="error" role="alert"></div></article>`;
 }
 function message(e){if(find('error'))find('error').textContent=e.message}
 function commit(next){
   if(next===pending){
     const date=new Date().toISOString();
     rules=validate(next.map(r=>({...r,result:r.result??resultFor(r,scope,date)})));
   }else record(next,scope);
   draft=null;pending=null;view();changed(save());flash('Règles mises à jour.');
 }
 function handle(el){
   const [key,i,col]=el.dataset.rg.split('-');
   if(['name','requester','code','horizon','base','active','match'].includes(key)){
     draft[key]=key==='active'?el.checked:key==='horizon'?Number(el.value):el.value;
   }else if(['denominator','criteria'].includes(key)){
     const c=draft[key][i];
     if(col==='field'){c.field=el.value;c.op=available(c.field)[0]}
     if(col==='op')c.op=el.value;
     if(col!=='value'){
       c.value=!needs(c.op)?null:fields[c.field][1]?Object.keys(fields[c.field][1])[0]:2;
       view();return;
     }
     c.value=el.type==='number'?(el.value===''?null:Number(el.value)):el.value;
   }
   preview();
 }
 root.oninput=e=>{if(draft&&e.target.dataset.rg&&e.target.tagName==='INPUT')handle(e.target)};
 root.onchange=async e=>{
   const el=e.target;
   if(el.dataset.rg==='file'){
     const file=el.files?.[0];if(!file)return;
     try{
       ensure(file.size<=8*1024*1024,'Fichier trop volumineux. Utilisez un export de règles.');
       pending=inspect(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));view();
     }catch(err){pending=null;view();message(err instanceof SyntaxError?Error('Fichier JSON illisible.'):err)}
   }else if(draft&&el.dataset.rg&&el.tagName==='SELECT')handle(el);
 };
 root.onclick=e=>{
   const target=e.target.closest('[data-rg-do]');if(!target)return;
   const [act,k,j]=target.dataset.rgDo.split('-');
   try{
    if(act==='read'){find('file').click();return}
    if(act==='download'||act==='archive'){
      const url=URL.createObjectURL(new Blob([JSON.stringify(save({includeResults:act==='archive'}),null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download=act==='archive'?'Trajectoires_archive_interne.json':'Trajectoires_regles.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),40000);return;
    }
    if(act==='save')return commit(draft);
    if(act==='toggle')return commit({...rules[k],active:!rules[k].active});
    if(act==='replace'&&pending)return commit(pending);
    if(act==='edit')draft={...clone(rules[k]),revision:rules[k].revision+1};
    if(act==='example')draft=fresh(+find('template').value);
    if(act==='new')draft={...fresh(0),name:'',criteria:[cond()],match:'all'};
    if(act==='add')draft[k].push(k==='criteria'?cond():cond('contract',null,'set'));
    if(act==='drop')draft[k].splice(+j,1);
    if(act==='cancel')draft=null;
    pending=null;view();
    if(['edit','example','new'].includes(act))find('name').focus();
   }catch(err){message(err)}
 };
 view();
}
G.Regles={mount,record,list:()=>clone(rules),metrics,save,load,inspect,examples:()=>clone(examples)};
})(globalThis);
