self.onmessage=async({data:{m,ep}})=>{
 let session
 try{
 const ort=await import(ep==='wasm'?'/ort/ort.wasm.min.mjs':'/ort/ort.webgpu.min.mjs')
 ort.env.wasm.wasmPaths=location.origin+'/ort/';ort.env.wasm.numThreads=1
 let gpu=null
 if(ep==='webgpu'){const adapter=await navigator.gpu?.requestAdapter();if(!adapter)throw Error('No WebGPU adapter in worker');gpu=adapter.info?.description||'adapter available'}
 const feeds={};const types={uint8:Uint8Array,float32:Float32Array,int64:BigInt64Array}
 for(const i of m.inputs){const b=await(await fetch('/data/'+i.file)).arrayBuffer();feeds[i.name]=new ort.Tensor(i.type,new types[i.type](b),i.dims)}
 const t=performance.now();const buffer=await(await fetch('/model/'+m.id)).arrayBuffer();const loaded=performance.now()
 session=await ort.InferenceSession.create(buffer,{executionProviders:[ep]});const ready=performance.now()
 const outputs=await session.run(feeds);const end=performance.now()
 let maxError=0,values=0,nonfinite=0
 for(const o of m.outputs||[]){const ref=new types[o.type](await(await fetch('/data/'+o.file)).arrayBuffer()),actual=outputs[o.name].data
 if(ref.length!==actual.length)throw Error('output length mismatch')
 for(let i=0;i<ref.length;i++){const delta=Math.abs(Number(actual[i])-Number(ref[i]));if(!Number.isFinite(delta))nonfinite++;else maxError=Math.max(maxError,delta);values++}}
 await session.release();session=null
 postMessage({bytes:buffer.byteLength,downloadMs:loaded-t,initMs:ready-loaded,inferMs:end-ready,nativeReferenceValues:values,maxAbsoluteError:maxError,nonfinite,gpu})
 }catch(e){postMessage({error:String(e)})}
}
