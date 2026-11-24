"""Real released model/operator probes, NOT a complete browser OMR pipeline."""
from pathlib import Path
import collections, hashlib, json, time
import numpy as np
import onnx
import onnxruntime as ort
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]; LAB=ROOT/'qa-results/phase8a'; OUT=LAB/'browser/probes'
OUT.mkdir(parents=True,exist_ok=True); ort.disable_telemetry_events()
image=Image.open(ROOT/'tests/fixtures/omr/c-major-clean.png').convert('L')
sources=LAB/'sources'
paths={
 'homr-segnet':next((sources/'homr/homr/segmentation').glob('*.onnx')),
 'homr-encoder':next((sources/'homr/homr/transformer').glob('encoder*.onnx')),
 'homr-decoder':next((sources/'homr/homr/transformer').glob('decoder*.onnx')),
 'oemer-first':sources/'oemer/oemer/checkpoints/unet_big/model.onnx',
 'oemer-second':sources/'oemer/oemer/checkpoints/seg_net/model.onnx',
}
patch=np.array(image.crop((170,340,490,660)),dtype=np.float32)
staff=np.array(image.crop((170,360,1020,580)).resize((1280,256)),dtype=np.float32)
feeds={
 'homr-segnet':{'input':np.stack([patch]*3)[None]},
 'homr-encoder':{'input':((staff/255-.7931)/.1738)[None,None]},
 'oemer-first':{'input':np.repeat(np.array(image.crop((170,340,426,596)),dtype=np.uint8)[None,:,:,None],3,axis=3)},
 'oemer-second':{'input':np.repeat(np.array(image.crop((170,340,458,628)),dtype=np.uint8)[None,:,:,None],3,axis=3)},
}
records=[]
for name,path in paths.items():
 record={'id':name,'modelPath':path.relative_to(ROOT).as_posix(),'modelBytes':path.stat().st_size,'modelSha256':hashlib.sha256(path.read_bytes()).hexdigest(),'probeOnly':True}
 model=onnx.load(str(path))
 record['opsets']=[{'domain':o.domain,'version':o.version} for o in model.opset_import]
 record['operators']=dict(collections.Counter(n.domain+':'+n.op_type for n in model.graph.node))
 try: onnx.checker.check_model(model);record['onnxChecker']='ok'
 except Exception as e: record['onnxChecker']=str(e)
 if name=='homr-decoder':
  if 'encoder_output' not in locals():
   record['nativeError']='Encoder probe failed; decoder feed not fabricated';records.append(record);continue
  feeds[name]={k:np.array([[1 if k=='rhythms' else 0]],dtype=np.int64) for k in ['rhythms','pitchs','lifts','articulations','slurs']}
  feeds[name].update(context=encoder_output,cache_len=np.array([0],dtype=np.int64))
  feeds[name].update({f'cache_in{i}':np.empty((1,8,0,64),dtype=np.float32) for i in range(32)})
 record['inputs']=[]
 for key,array in feeds[name].items():
  filename=f'{name}-{key}.bin';array.tofile(OUT/filename)
  record['inputs'].append({'name':key,'dims':list(array.shape),'type':str(array.dtype),'file':filename})
 try:
  options=ort.SessionOptions();options.intra_op_num_threads=2
  t=time.monotonic();session=ort.InferenceSession(str(path),sess_options=options,providers=['CPUExecutionProvider'])
  record['nativeInitSeconds']=time.monotonic()-t
  t=time.monotonic();result=session.run(None,feeds[name]);record['nativeRunSeconds']=time.monotonic()-t
  record['outputs']=[]
  for output,array in zip(session.get_outputs(),result):
   # Compare all output elements, including caches, via static binary refs.
   filename=f'{name}-{output.name}.bin';array.tofile(OUT/filename)
   record['outputs'].append({'name':output.name,'dims':list(array.shape),'type':str(array.dtype),'file':filename})
  if name=='homr-encoder':encoder_output=result[0]
  del session
 except Exception as e: record['nativeError']=str(e)
 records.append(record);print(name,record.get('nativeError','native probe ok'),flush=True)
(OUT/'manifest.json').write_text(json.dumps({'scope':'Actual model inference on synthetic score pixels; encoder and decoder one-step only. No browser music-structure decoder or MusicXML pipeline.','ortVersion':ort.__version__,'models':records},indent=2),encoding='utf8')
