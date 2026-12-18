"""Assembler la démonstration autonome à partir des ressources publiques du site."""
from pathlib import Path
import base64,re
import argparse
from zipfile import ZipFile, ZIP_DEFLATED

root=Path(__file__).resolve().parents[1]/"dist"
parser=argparse.ArgumentParser(description="Assembler les HTML de présentation hors connexion.")
parser.add_argument("destination",type=Path)
parser.add_argument("--pages",action="store_true",help="Actualiser également les quatre pages web dans dist.")
args=parser.parse_args()
args.destination.mkdir(parents=True,exist_ok=True)
if args.destination.resolve()==root:
 raise SystemExit("Choisissez une destination distincte du dossier dist.")

def uri(path,mime):
 return "data:"+mime+";base64,"+base64.b64encode((root/path).read_bytes()).decode()
def css(m):
 t=(root/m[1]).read_text()
 return '<style>'+re.sub('url\\((fonts/[^)]+)\\)',lambda r:'url('+uri(r[1],'font/woff')+')',t)+'</style>'
def js(m):
 s=(root/m[1]).read_text().replace('href="Choix_tableaux_de_bord.pdf" download','href="'+uri('Choix_tableaux_de_bord.pdf','application/pdf')+'" download="Choix_tableaux_de_bord.pdf"')
 assert '</script' not in s.lower()
 return '<script>\n'+s+'\n</script>'
template=(root/'index.html').read_text()
s=template
s=re.sub('<link rel="stylesheet" href="([^"]+)">',css,s)
pattern='<script defer src="([^"]+)"></script>'
scripts='\n'.join(js(m) for m in re.finditer(pattern,s))
s=re.sub(pattern,'',s)
licenses='\n'.join(p.read_text() for p in (root/'vendor/lucide-LICENSE.txt',root/'vendor/pdf-licences.txt',root/'vendor/sax-LICENSE.md',root/'fonts/OFL.txt'))
s=s.replace('</body>',scripts+'\n<script type="text/plain" id="licences">'+licenses+'</script></body>')
def page(html,key,name,color):
 if key=='D5':
  return html
 return (html.replace('data-design="D5"',f'data-design="{key}"',1)
        .replace('%2312549d','%23'+color,1)
        .replace('<title>Trajectoires · Polytech Lyon</title>',f'<title>Maquette {key[1]} · {name}</title>',1))

entries=re.findall(r"(D[1-5]):\{name:'([^']+)',file:'([^']+)',color:'#([a-f0-9]+)'",(root/'js/designs.js').read_text())
assert len(entries)==5 and {e[0] for e in entries}==set(['D1','D2','D3','D4','D5'])
with ZipFile(args.destination/'Presentation_Trajectoires.zip','w',compression=ZIP_DEFLATED) as archive:
 for key,name,filename,color in entries:
  if args.pages and key!='D5':
   (root/filename).write_text(page(template,key,name,color),encoding='utf-8')
  path=args.destination/('00_Site_Trajectoires.html' if key=='D5' else filename)
  path.write_text(page(s,key,name,color),encoding='utf-8')
  archive.write(path,path.name)
  print(path.name)
