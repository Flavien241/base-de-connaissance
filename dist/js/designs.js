/* Le fichier HTML détermine la présentation. Les anciens fragments ne changent que les blocs. */
(function(G){
'use strict';
const pages=Object.freeze({
 D1:{name:'Trajectoires',file:'Maquette_1_Trajectoires.html',color:'#087c72'},
 D2:{name:'Campus',file:'Maquette_2_Campus.html',color:'#0055a4'},
 D3:{name:'Revue',file:'Maquette_3_Revue.html',color:'#9e3f2a'},
 D4:{name:'Analyse',file:'Maquette_4_Analyse.html',color:'#5145b8'},
 D5:{name:'Projection',file:'index.html',color:'#12549d'}
});
const read=doc=>{
 const id=doc.documentElement.dataset.design;
 return Object.hasOwn(pages,id)?id:'D5';
};
const label=id=>id==='D5'?'Site principal · Projection':'Maquette '+id.slice(1)+' · '+pages[id].name;
G.Designs={pages,read,label};
})(globalThis);
