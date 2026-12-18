/* Rôle 5. PDF A4 vectoriel, texte sélectionnable, pagination et en-têtes répétés. */
(function(G){
'use strict';
async function toPDF(data){
 const {PDFDocument,StandardFonts,rgb}=G.PDFLib;
 const doc=await PDFDocument.create(),reg=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const W=595.28,H=841.89,L=36,wide=W-L*2,bottom=H-62;
 doc.setTitle(data.title+' - '+data.f.year);doc.setAuthor('Trajectoires • Polytech Lyon');doc.setLanguage('fr-FR');
 const color=s=>rgb(...s.replace('#','').match(/../g).map(z=>parseInt(z,16)/255));
 const ink='#112f40',muted='#465f70',accent=data.tone,white='#ffffff',tint='#f0f5f7',line='#d6e0e5';
 const supported=new Set(reg.getCharacterSet());
 function safe(s){
   return Array.from(String(s).replace(/[\s\u202f]/g,' ').replace(/≥/g,'>=').replace(/≤/g,'<=')).map(c=>supported.has(c.codePointAt(0))?c:'?').join('');
 }
 let page,y;
 const width=(s,size,font=reg)=>font.widthOfTextAtSize(safe(s),size);
 const rect=(x,top,w,h,fill)=>page.drawRectangle({x,y:H-top-h,width:w,height:h,color:color(fill)});
 function text(s,x,top,size,font=reg,fill=ink,align='left'){
   const t=safe(s);page.drawText(t,{x:x-(align==='right'?width(t,size,font):0),y:H-top-size,font,size,color:color(fill)});
 }
 function lines(s,w,size,font=reg){
   const parts=[];let current='';
   for(let word of safe(s).split(/\s+/)){
     if(current&&width(current+' '+word,size,font)>w){parts.push(current);current=''}
     while(width(word,size,font)>w){let n=1;while(n<word.length&&width(word.slice(0,n+1),size,font)<=w)n++;parts.push(word.slice(0,n));word=word.slice(n)}
     current+=(current?' ':'')+word;
   }
   if(current||!parts.length)parts.push(current);return parts;
 }
 function next(){
   page=doc.addPage([W,H]);
   rect(0,0,W,5,accent);
   for(let i=0;i<3;i++)rect(L+6*i,34-4*i,4,7+4*i,accent);
   text('TRAJECTOIRES',L+25,27,11,bold,ink);
   text('POLYTECH LYON',L+132,28,9,bold,muted);
   text(data.demo?'DÉMONSTRATION  /  DONNÉES FICTIVES':'RÉSULTATS  /  IMPORT EXCEL',W-L,28,9,bold,accent,'right');
   text(data.title,L,53,23,bold);
   y=86;
   for(const s of lines(data.label,wide,10.3,bold)){text(s,L,y,10.3,bold,muted);y+=14}
   y+=13;rect(L,y-5,wide,.7,line);y+=4;
 }
 function note(n){
   const ls=lines(n,wide-24,9.3);
   if(y+ls.length*12+16>bottom)next();
   for(const l of ls){text(l,L+10,y,9.3,reg,muted);y+=12}y+=6;
 }
 function heading(t){text(t,L,y,13,bold);y+=22}
 next();
 if(data.metrics){
   const w=(wide+7)/data.metrics.length-7;
   data.metrics.forEach((v,i)=>{
    const x=L+(w+7)*i;
    rect(x,y,w,70,i?tint:accent);
    const c=i?ink:white;
    text(v.name,x+9,y+8,9,bold,c);
    text(data.unit==='count'?(v.d?v.n:'N/D'):Stats.percent(v.n,v.d),x+9,y+22,18,bold,c);
    text(v.d?v.n+' sur '+v.d:'Base indisponible',x+9,y+48,9,reg,c);
   });
   y+=89;
 }
 const footnotes=['Base = réponses utiles à chaque champ. N/D = donnée indisponible.',...data.notes];
 if(data.page!=='home'){
   const first=footnotes.shift();note(first);
   for(const t of footnotes)note(t);
   y+=10;
 }
 for(const b of data.blocks){
   const scale=wide/b.widths.reduce((a,x)=>a+x,0), widths=b.widths.map(x=>x*scale);
   const nameWidth=b.head.indexOf('Indicateur');
   const numeric=b.head.map((_,j)=>b.body.some(row=>typeof row[j]==='number')&&b.body.every(row=>row[j]==null||typeof row[j]==='number'));
   function layout(row,head){
     const font=head?bold:reg,size=head?9:9.4;
     const cells=row.map((v,j)=>lines(head?v:Rapports.display(row,j,b),widths[j]-11,size,font));
     return {cells,size,font,h:Math.max(...cells.map(c=>c.length))*12+11};
   }
   const head=layout(b.head,true),body=b.body.map(r=>layout(r,false));
   function draw(rec,i){
     const header=i===-1;
     rect(L,y,wide,rec.h,header?ink:i%2?tint:white);let x=L;
     rec.cells.forEach((c,j)=>{
       let right=numeric[j]&&j!==nameWidth;
       if(j===b.bar&&!header&&typeof b.body[i][j]==='number'){
         rect(x+4,y+3,(widths[j]-8)*b.body[i][j],rec.h-6,'#d7efe8');
       }
       c.forEach((s,lineNo)=>text(s,right?x+widths[j]-6:x+6,y+5+12*lineNo,rec.size,rec.font,header?white:ink,right?'right':'left'));
       x+=widths[j];
     });
     y+=rec.h;if(!header)rect(L,y-.5,wide,.5,line);
   }
   function start(continued=false){
     const ls=lines(b.title+(continued?' (suite)':''),wide,13,bold);
     for(const l of ls){text(l,L,y,13,bold);y+=16}y+=6;draw(head,-1);
   }
   const fullHeight=24+head.h+body.reduce((a,r)=>a+r.h,0);
   if((data.page==='onisep'&&b!==data.blocks[0]) ||
      (fullHeight<570&&y+fullHeight>bottom) ||
      y+30+head.h+body.slice(0,Math.min(3,body.length)).reduce((a,r)=>a+r.h,0)>bottom)next();
   start();
   body.forEach((rec,i)=>{
     if(y+rec.h>bottom){next();start(true)}
     draw(rec,i);
   });
   y+=21;
 }
 if(data.page==='home'){
   if(y+90>bottom)next();
   heading('Repères de lecture');for(const t of footnotes)note(t);
 }
 const pages=doc.getPages();
 pages.forEach((p,i)=>{
   page=p;rect(L,H-46,wide,.7,line);
   text('Polytech Lyon   /   '+(data.demo?'Données fictives':'Document de travail')+'   /   '+new Date().toLocaleDateString('fr-FR'),L,H-36,9,reg,muted);
   text((i+1)+'  /  '+pages.length,W-L,H-36,9,bold,accent,'right');
 });
 return doc.save();
}
G.Rapports.toPDF=toPDF;
})(globalThis);
