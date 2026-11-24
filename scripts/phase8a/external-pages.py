from pathlib import Path
import json,hashlib
import pypdfium2 as pdf
from PIL import ImageOps
base=Path('tests/fixtures/compatibility/round2')
out=Path('qa-results/phase8a/external');out.mkdir(exist_ok=True)
rows=[]
for r in json.loads((base/'sources.json').read_text(encoding='utf8')):
 if r['id'] not in ['takai-yama','sakura-koto','suiryo-bushi']: continue
 f=base/'references'/(Path(r['file']).stem+'.pdf')
 doc=pdf.PdfDocument(f);page=doc[0];im=page.render(scale=2).to_pil().convert('RGB');dest=out/(r['id']+'.png');im.save(dest)
 rows.append({'id':r['id'],'source':r,'input':dest.as_posix(),'imageSha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'dimensions':im.size,'pdf':f.as_posix(),'pages':len(doc),'reference':(base/r['file']).as_posix(),'kind':'external engraved source PDF, locally rasterized; not physical scan or photo'})
 if r['id']=='takai-yama':ImageOps.grayscale(im).point(lambda x:255 if x>=160 else 0).save(out/'takai-yama-threshold160.png')
 page.close();doc.close()
(out/'manifest.json').write_text(json.dumps(rows,indent=2),encoding='utf8')
