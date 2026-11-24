"""Deterministic synthetic derivatives and original-XML oracle; no OMR output input."""
from PIL import Image,ImageFilter
from pathlib import Path
import xml.etree.ElementTree as ET
import hashlib,json,random
root=Path(__file__).resolve().parents[2]; out=root/'tests/fixtures/omr'; records=[]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for index,name in enumerate(['c-major','g-major','basic-rhythm']):
 source=root/'tests/fixtures/musicxml'/f'{name}.musicxml'; tree=ET.parse(source); expected=[]; measures=[]; divisions=1
 for part in tree.findall('part'):
  for measure in part.findall('measure'):
   d=measure.findtext('attributes/divisions'); divisions=int(d) if d else divisions
   measures.append({'number':measure.attrib['number'],'keyFifths':measure.findtext('attributes/key/fifths'),'beats':measure.findtext('attributes/time/beats'),'beatType':measure.findtext('attributes/time/beat-type')})
   for note in measure.findall('note'):
    pitch=note.find('pitch'); midi=None if pitch is None else 12*(int(pitch.findtext('octave'))+1)+dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)[pitch.findtext('step')]+int(pitch.findtext('alter','0'))
    expected.append({'pitch':midi,'spelling':'rest' if pitch is None else pitch.findtext('step')+('#' if pitch.findtext('alter')=='1' else 'b' if pitch.findtext('alter')=='-1' else '')+pitch.findtext('octave'),'durationQ':int(note.findtext('duration'))/divisions,'measure':measure.attrib['number'],'part':part.attrib['id'],'voice':note.findtext('voice','1')})
 (out/f'{name}-expected.json').write_text(json.dumps({'events':expected,'measures':measures,'provenance':'Extracted directly from original XML before recognition; not recognition output'},indent=2))
 im=Image.open(out/f'{name}-clean.png').convert('RGB'); w,h=im.size; seed=81000+index; rng=random.Random(seed)
 scan=im.convert('L').filter(ImageFilter.GaussianBlur(.65)); px=scan.load()
 for y in range(h):
  for x in range(w):px[x,y]=max(0,min(255,int(px[x,y]*.88+14+rng.gauss(0,3))))
 scan.save(out/f'{name}-synthetic-scan.jpg',quality=78,subsampling=0)
 # Pillow perspective maps output pixels to input; mild keystone plus illumination gradient.
 coeff=(1.0,.035,-35,.008,1.0,-15,.000025,-.000015)
 photo=im.transform((w,h),Image.Transform.PERSPECTIVE,coeff,Image.Resampling.BICUBIC,fillcolor=(220,215,205)).filter(ImageFilter.GaussianBlur(.4)); pixels=photo.load()
 for y in range(h):
  for x in range(w):
   gain=.80+.18*x/max(1,w-1); pixels[x,y]=tuple(int(c*gain) for c in pixels[x,y])
 photo.save(out/f'{name}-synthetic-photo.jpg',quality=88,subsampling=0)
 for variant,filename,trans in [('clean',f'{name}-clean.png',{'renderer':'OpenSheetMusicDisplay 2.2.1 SVG via installed Edge; viewport 1600x1000; scale 2; container width1450 padding50'}),('synthetic-scan',f'{name}-synthetic-scan.jpg',{'seed':seed,'blur':.65,'grayGain':.88,'grayOffset':14,'gaussianNoiseSigma':3,'jpegQuality':78}),('synthetic-photo',f'{name}-synthetic-photo.jpg',{'seed':seed,'perspectiveOutputToInput':coeff,'blur':.4,'leftToRightGain':[.80,.98],'jpegQuality':88})]:
  p=out/filename; records.append({'id':name+'-'+variant,'piece':name,'synthetic':True,'inputType':variant,'path':str(p.relative_to(root)).replace('\\','/'),'sha256':sha(p),'dimensions':Image.open(p).size,'pages':1,'page':1,'source':str(source.relative_to(root)).replace('\\','/'),'sourceURL':None,'sourceOrigin':'Original project Phase0 fixture; tests/fixtures/musicxml/README.md','license':'MIT (root LICENSE); no CC0 assertion','sourceSha256':sha(source),'expected':f'tests/fixtures/omr/{name}-expected.json','part':'P1','voice':'1','transformation':trans})
manifest={'schema':1,'independentPieces':3,'imageSamples':9,'allSynthetic':True,'realScans':0,'realPhotos':0,'limitations':'Derivatives are not independent compositions. No acquired scan or camera photo; cannot establish real-world robustness. Original fixture license MIT, not tuplets CC0. No external score/image URL because sources are local originals.','samples':records,'pdfs':[]}
for name,pieces in [('c-major-image-only.pdf',['c-major']),('selection-2-pages.pdf',['c-major','g-major'])]:
 p=out/name;manifest['pdfs'].append({'path':str(p.relative_to(root)).replace('\\','/'),'sha256':sha(p),'pages':len(pieces),'synthetic':True,'imageOnly':True,'pagePieces':pieces,'license':'MIT; embedded images rendered from original project fixtures'})
(out/'manifest.json').write_text(json.dumps(manifest,indent=2));print('Wrote nine SYNTHETIC images, two image-only PDFs, three independent XML oracles and manifest')
