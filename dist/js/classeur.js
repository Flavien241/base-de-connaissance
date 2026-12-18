/* Lecture OOXML en mémoire. La même API est utilisée par le site et le script Node. */
(function(G) {
'use strict';
const SAX = G.sax || require('../vendor/sax.js');
const enc=new TextEncoder(), dec=new TextDecoder();
const LIMIT=64*1024*1024;
const crcTable=Uint32Array.from({length:256},(_,c)=>{
  for(let k=0;k<8;k++) c=(c&1)?0xedb88320^(c>>>1):c>>>1;
  return c>>>0;
});
function crc(b){let c=-1;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^-1)>>>0}
function invalid(msg='Le classeur est incomplet ou illisible. Enregistrez-le au format .xlsx.'){throw Error(msg)}
// Seules les pièces XML nécessaires sont décompressées. Pas d’exécution des formules.
function archive(bytes){
  const u=new Uint8Array(bytes), v=new DataView(u.buffer,u.byteOffset,u.byteLength);
  const a=i=>v.getUint16(i,true), b=i=>v.getUint32(i,true);
  if(u.length>25*1024*1024) invalid('Classeur supérieur à 25 Mo. Séparez les campagnes.');
  let p=u.length-22;
  while(p>=0 && p>u.length-65560 && b(p)!==0x06054b50)p--;
  if(p<0||b(p)!==0x06054b50)invalid();
  const count=a(p+10), files=new Map();let start=b(p+16),budget=LIMIT;
  if(count>4000)invalid('Archive trop complexe.');
  for(let i=0;i<count;i++){
    if(b(start)!==0x02014b50)invalid();
    const n=a(start+28), name=dec.decode(u.subarray(start+46,start+46+n));
    files.set(name,{pos:b(start+42),method:a(start+10),len:b(start+20),size:b(start+24),checksum:b(start+16)});
    start+=46+n+a(start+30)+a(start+32);
  }
  return async(name,optional=false)=>{
    if(!files.has(name)){if(optional)return '';invalid('Classeur Excel .xlsx attendu, sans protection par mot de passe.')}
    const {pos,method,len,size,checksum}=files.get(name);
    if((budget-=size)<0)invalid('Trop de données décompressées. Séparez les feuilles.');
    if(b(pos)!==0x04034b50||a(pos+6)&1)invalid();
    const head=pos+30+a(pos+26)+a(pos+28);
    let data=u.subarray(head,head+len);
    if(method===8){
      if(!G.DecompressionStream)invalid('Utilisez une version récente de Chrome, Edge ou Firefox.');
      const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      data=new Uint8Array(size);let offset=0;
      for(;;){
        const {value,done}=await reader.read();if(done)break;
        if(offset+value.length>size){await reader.cancel();invalid()}
        data.set(value,offset);offset+=value.length;
      }
      if(offset!==size)invalid();
    }else if(method!==0)invalid();
    if(data.length!==size||crc(data)!==checksum)invalid();
    return dec.decode(data);
  };
}
function xml(str,open,text,close){
  if(/<!DOCTYPE|<!ENTITY/i.test(str))invalid('Déclaration XML non prise en charge.');
  const p=SAX.parser(true,{strictEntities:true}), local=name=>name.split(':').pop();
  p.onopentag=n=>open(local(n.name),n.attributes);
  p.ontext=p.oncdata=text||(()=>{});
  if(close)p.onclosetag=n=>close(local(n));
  p.onerror=()=>invalid('Structure XML du classeur incorrecte.');
  p.write(str).close();
}
function index(key){let i=0;for(const n of key.match(/^[A-Z]+/i)?.[0].toUpperCase()||'')i=i*26+n.charCodeAt(0)-64;return i-1}
function letter(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s}
async function read(bytes){
  const get=archive(bytes), sheets=[], refs=new Map(), shared=[];
  xml(await get('xl/workbook.xml'),(n,a)=>{if(n==='sheet')sheets.push([a.name,a['r:id']||a.id])});
  xml(await get('xl/_rels/workbook.xml.rels'),(n,a)=>{
    if(n==='Relationship' && !a.TargetMode && /\/worksheet$/.test(a.Type))
      refs.set(a.Id,a.Target.startsWith('/')?a.Target.slice(1):'xl/'+a.Target.replace(/^\.\//,''));
  });
  const str=await get('xl/sharedStrings.xml',true);
  let t=false, value='';
  if(str)xml(str,n=>{if(n==='si')value='';if(n==='t')t=true},s=>{if(t)value+=s},n=>{if(n==='t')t=false;if(n==='si')shared.push(value)});
  const out=[];
  for(const [name,id] of sheets){
    const target=refs.get(id);if(!target||!target.startsWith('xl/worksheets/'))continue;
    let row, col, type, inCell=false, on=false, body='',num=0;
    const rows=[];
    xml(await get(target),(n,a)=>{
      if(n==='row'){row=[];num=Number(a.r)||num+1;col=-1}
      if(n==='c' && row){inCell=true;col=a.r?index(a.r):col+1;type=a.t;body=''}
      if(inCell&&(n==='v'||n==='t'))on=true;
    },s=>{if(on)body+=s},n=>{
      if(n==='v'||n==='t')on=false;
      if(n==='c'&&inCell){
        if(col>=0&&col<1024&&body!==''&&type!=='e')row[col]=type==='s'?shared[+body]:body;
        inCell=false;
      }
      if(n==='row'&&row){if(row.length)rows.push({num,cells:row});row=null}
    });
    out.push({name,rows});
  }
  return out;
}
// Écriture ZIP sans compression, pour un fichier de résultats modifiable hors ligne.
function pack(files){
  const local=[], central=[];
  let offset=0, size=0;
  function block(length, shorts, longs){
    const ba=new Uint8Array(length), v=new DataView(ba.buffer);
    for(const [p,n] of Object.entries(shorts))v.setUint16(+p,n,true);
    for(const [p,n] of Object.entries(longs))v.setUint32(+p,n,true);
    return ba;
  }
  for(const [key,value] of Object.entries(files)){
    const name=enc.encode(key), data=enc.encode(value), hash=crc(data), n=name.length, m=data.length;
    local.push(block(30,{4:20,12:33,26:n},{0:0x04034b50,14:hash,18:m,22:m}), name, data);
    central.push(block(46,{4:20,6:20,14:33,28:n},{0:0x02014b50,16:hash,20:m,24:m,42:offset}),name);
    offset+=30+n+m;size+=46+n;
  }
  const count=central.length/2, result=new Uint8Array(offset+size+22);
  let pos=0;
  for(const part of [...local,...central,block(22,{8:count,10:count},{0:0x06054b50,12:size,16:offset})]){
    result.set(part,pos);pos+=part.length;
  }
  return result;
}
const escape=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function write(tabs){
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rels='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships';
 const style='application/vnd.openxmlformats-officedocument.spreadsheetml.',files={};
 const x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 files['[Content_Types].xml']=x+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+style+'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+style+'styles+xml"/>'+tabs.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="'+style+'worksheet+xml"/>').join('')+'</Types>';
 files['_rels/.rels']=x+'<Relationships xmlns="'+pkg+'"><Relationship Id="rId1" Type="'+rels+'/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 files['xl/workbook.xml']=x+'<workbook xmlns="'+ns+'" xmlns:r="'+rels+'"><sheets>'+tabs.map((s,i)=>'<sheet name="'+escape(s.name.slice(0,31))+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>';
 files['xl/_rels/workbook.xml.rels']=x+'<Relationships xmlns="'+pkg+'">'+tabs.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rels+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="style" Type="'+rels+'/styles" Target="styles.xml"/></Relationships>';
 const formats=[0,1,2,3].map(i=>'<xf numFmtId="'+(i===3?10:0)+'" fontId="'+(i===1?1:0)+'" fillId="'+(i===1?2:i===2?3:0)+'" borderId="0" xfId="0" applyAlignment="1" applyFill="1" applyFont="1" applyNumberFormat="1"><alignment wrapText="1" vertical="center"/></xf>').join('');
 files['xl/styles.xml']=x+'<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><color rgb="FF163849"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF006E65"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEAF6F4"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4">'+formats+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 tabs.forEach(({rows,widths=[],percent=[],format=true},i)=>{
   const cols=rows[0].map((_,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+(widths[j]||19)+'" customWidth="1"/>').join('');
   const data=rows.map((r,y)=>{
     const h=Math.min(250,Math.max(28,...r.map((v,j)=>17*Math.ceil(String(v??'').length/((widths[j]||19)*0.82))+8)));
     return '<row r="'+(y+1)+'" ht="'+h+'" customHeight="1">'+r.map((v,j)=>{
       if(v==null||v==='')return '';
       const isnum=typeof v==='number'&&Number.isFinite(v),s=y===0?1:percent.includes(j)&&isnum?3:y%2===0&&format?2:0;
       return '<c r="'+letter(j)+(y+1)+'" s="'+s+'" '+(isnum?'><v>'+v+'</v>':'t="inlineStr"><is><t xml:space="preserve">'+escape(v)+'</t></is>')+'</c>';
     }).join('')+'</row>';
   }).join('');
   files['xl/worksheets/sheet'+(i+1)+'.xml']=x+'<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+data+'</sheetData><autoFilter ref="A1:'+letter(rows[0].length-1)+rows.length+'"/></worksheet>';
 });
 return pack(files);
}
G.Classeur={read,write,letter};
})(globalThis);
