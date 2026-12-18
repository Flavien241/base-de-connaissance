/* Le fragment contient uniquement les codes des blocs et du design. */
(function(G){
'use strict';
const styles=[
 ['D1','Trajectoires','La version actuelle, avec son menu latéral et ses cartes turquoise.','#087c72','#fff','#f3f6f7'],
 ['D2','Campus','Navigation horizontale, filtres regroupés et repères bleus.','#0055a4','#003775','#edf4fc'],
 ['D3','Revue','Une lecture verticale avec des titres en sérif et des graphiques pleine largeur.','#9e3f2a','#fbf7ee','#fbf7ee'],
 ['D4','Analyse','Des chiffres et graphiques resserrés pour comparer davantage de résultats.','#5145b8','#242344','#f2f2fa'],
 ['D5','Projection','Un bandeau sombre et de grands indicateurs pour la présentation en salle.','#12549d','#112843','#e9eff7']
];
function read(hash){
 const code=hash.split('-').find(v=>styles.some(([key])=>key===v));
 return code||'D1';
}
function preview([id,,,accent,nav,bg]){
 const top=id==='D2',compact=id==='D4',print=id==='D3',wide=id==='D5',x=top?9:48;
 const rect=(x,y,w,h,fill,r=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
 const row=(x,y,width,c)=>[.82,.54,.91,.72].map((r,i)=>rect(x,y+i*6,width*r,3,c)).join('');
 return `<svg aria-hidden="true" viewBox="0 0 220 121">${rect(0,0,220,121,bg)}
 ${top?rect(0,0,220,13,nav):rect(0,0,40,121,nav)}
 ${top?[9,52,94,136,178].map(n=>rect(n,5,28,3,'white')).join(''):rect(6,9,25,5,compact||wide?'#fff':accent)+row(6,28,29,compact||wide?'#adaedf':'#9aabba')}
 ${wide?rect(x,6,164,26,nav,4):''}
 ${rect(x+3,top?19:12,68,6,wide?'#fff':print?accent:'#223351')}
 ${rect(177,top?19:12,30,7,wide?'#70cdd7':accent)}
 ${[0,1,2,3].map(i=>{let w=(211-x)/4,a=x+i*w,y=top?34:27;return rect(a,y,w-3,compact?14:23,wide?nav:i===0&&!print?accent:'#fff')+rect(a+4,y+5,w*.54,4,wide||!i&&!print?'#fff':accent)}).join('')}
 ${rect(x,compact?46:60,print?160:87,37,'white')}${row(x+5,67,print?148:80,accent)}
 ${print?rect(x,99,160,1,accent):`<circle cx="176" cy="79" r="13" fill="none" stroke="#f1af62" stroke-width="6"/><circle cx="176" cy="79" r="13" fill="none" stroke="${accent}" stroke-width="6" stroke-dasharray="58 30"/>`}
 ${[0,1,2].map(n=>rect(x,101+n*5,158,2,compact?'#aaaad6':'#cbd6da')).join('')}</svg>`;
}
function picker(active,modal){
 modal('Choisir le design',`<p class="intro">Essayez une mise en page. Vos données, vos filtres et vos blocs sont conservés.</p>
 <div class="designs">${styles.map(s=>`<button type="button" class="design-option" data-act="design" data-value="${s[0]}" aria-pressed="${s[0]===active}">${preview(s)}<strong>${s[0].slice(1)} · ${s[1]}${s[0]===active?' ✓':''}</strong><small>${s[2]}</small></button>`).join('')}</div>`,true);
}
G.Designs={styles,read,picker};
})(globalThis);
