'use strict';
const $=id=>document.getElementById(id);
const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el;};
let token='',resultId='',epoch=0;
function reset(){
  token=resultId='';epoch++;
  $('workspace').hidden=$('exit').hidden=$('admin').hidden=true;
  $('profile').textContent='Démonstration locale';
  $('login').hidden=false;
  for(const id of ['scope','trace','log','tables','source','alerts'])$(id).replaceChildren();
  $('file').value='';$('password').value='';
  $('admin').open=false;
}
async function request(path,data={},binary=false){
  const session=token;
  const response=await fetch('/'+path,{
    method:'POST',headers:{'X-Trajectoires':'local',Authorization:token},
    body:data instanceof File?data:JSON.stringify(data)
  });
  if(session!==token)throw Error('Session modifiée.');
  if(!response.ok){
    if(response.status===401)reset();
    throw Error((await response.json()).error);
  }
  return binary?response.blob():response.json();
}
function handle(id,type,fn){
  $(id).addEventListener(type,async event=>{
    event.preventDefault();$('error').hidden=true;
    try{await fn()}catch(err){
      $('error').textContent=err.message;
      $('error').hidden=false;
      $('error').scrollIntoView();
    }
  });
}
function display({id,snapshot:s}){
  resultId=id;$('scope').textContent=s.label;
  $('trace').replaceChildren(...s.notes.map(n=>node('p',n)));
  $('tables').replaceChildren(...s.blocks.map(b=>{
    const box=document.createElement('section'),table=document.createElement('table');
    box.className='block';box.append(node('h2',b.title),table);
    const head=table.createTHead().insertRow(),body=table.createTBody();
    for(const text of b.head)head.append(node('th',text));
    for(const line of b.body){
      const tr=body.insertRow();
      line.forEach((v,j)=>{
        const cell=tr.insertCell();
        cell.textContent=v==null?'N/D':b.percent.includes(j)&&typeof v==='number'
          ?v.toLocaleString('fr-FR',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1}):v;
        if(v==='Masqué')cell.className='mask';
      });
    }
    return box;
  }));
  $('result').hidden=false;
}
async function refresh(){
  const local=++epoch;
  $('result').hidden=true;
  const data=await request('result',Object.fromEntries(['wave','spec','track','sex'].map(k=>[k,$(k).value])));
  if(local===epoch)display(data);
}
async function load(){
  const state=await request('state');
  const admin=state.name==='admin';
  $('profile').textContent=state.role;
  $('source').textContent=state.source.label+' · Lot '+state.source.version+' · Modèle CTI v'+state.model.version;
  $('admin').hidden=!admin;
  $('wave').replaceChildren(...state.waves.map(w=>new Option(w.year+' · '+w.horizon+' mois',w.id)));
  $('track').replaceChildren(...(admin?['','FISE','FISA','FC','FISEA','Cpro','NR']:[state.track]).map(t=>new Option(t||'Toutes les voies',t)));
  $('track').disabled=!admin;
  $('spec').replaceChildren(new Option('Toutes les spécialités',''),...state.specs.map(t=>new Option(t,t)));
  $('sex').value='';
  $('threshold').value=state.model.threshold;$('order').value=state.model.methodsFirst?'methods':'results';
  $('log').replaceChildren();
  if(admin)$('alerts').textContent=state.waves.reduce((n,w)=>n+w.alerts,0)+' anomalie(s) détectée(s). Contrôlez les feuilles avec la version autonome avant diffusion.';
  $('workspace').hidden=$('exit').hidden=false;$('login').hidden=true;
  await refresh();
}
handle('signin','submit',async()=>{
  const password=$('password').value;$('password').value='';
  token=(await request('login',{name:$('name').value,password})).token;
  await load();
});
handle('filters','submit',refresh);
handle('filters','change',refresh);
handle('exit','click',async()=>{try{await request('logout')}finally{reset()}});
handle('settings','submit',async()=>{
  await request('model',{threshold:+$('threshold').value,methodsFirst:$('order').value==='methods'});
  await load();
});
handle('import','submit',async()=>{
  await request('import',$('file').files[0]);$('file').value='';await load();
});
handle('demo','click',async()=>{await request('demo');await load()});
handle('history','click',async()=>{
  const history=await request('history');
  $('log').replaceChildren(...history.map(entry=>{
    const button=node('button',new Date(entry.created).toLocaleString('fr-FR')+' · '+entry.owner+' · Lot '+entry.lot+' · v'+entry.model+' · '+entry.downloads+' export(s)');
    button.onclick=async()=>{
      try{const local=++epoch;const saved=await request('review',{id:entry.id});if(local===epoch){
        display(saved);$('scope').textContent='Archive · '+saved.snapshot.label;$('result').scrollIntoView();
      }}catch(err){$('error').textContent=err.message;$('error').hidden=false;}
    };
    return button;
  }));
});
for(const format of ['pdf','xlsx'])handle(format,'click',async()=>{
  const file=await request('export',{id:resultId,format},true);
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='CTI_'+resultId.slice(0,8)+'.'+format;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
});
