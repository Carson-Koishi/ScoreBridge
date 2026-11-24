import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { chromium, firefox, webkit } from 'playwright'
const lab='qa-results/phase8a/browser', probes=lab+'/probes'
const models=JSON.parse(fs.readFileSync(probes+'/manifest.json')).models
const files=new Map()
for(const [prefix,dir] of [['/ort/',lab+'/node_modules/onnxruntime-web/dist'],['/pdf/',lab+'/node_modules/pdfjs-dist/build'],['/data/',probes]]) {
 for(const f of fs.readdirSync(dir))files.set(prefix+f,path.join(dir,f))
}
for(const m of models)files.set('/model/'+m.id,m.modelPath)
files.set('/worker.mjs','scripts/phase8a/probe-worker.mjs')
files.set('/fixture.pdf','tests/fixtures/omr/selection-2-pages.pdf')
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'){res.writeHead(405).end();return}
 if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Local OMR component probe</title>');return}
 const file=files.get(req.url)
 if(!file){res.writeHead(404).end();return}
 res.setHeader('Content-Type',file.endsWith('.mjs')?'text/javascript':file.endsWith('.wasm')?'application/wasm':'application/octet-stream')
 res.setHeader('Content-Length',fs.statSync(file).size);fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port
const results=[]
try{
 for(const [name,type,options] of [['Edge',chromium,{channel:'msedge'}],['Chrome',chromium,{channel:'chrome'}],['Firefox',firefox,{}],['WebKit',webkit,{}]]){
 if(process.env.PROBE_BROWSER && name!==process.env.PROBE_BROWSER)continue
 let browser;const row={name,tests:[],outside:[]};results.push(row)
 try{
 browser=await type.launch({...options,headless:true,timeout:18000});row.version=browser.version()
 const page=await browser.newPage();await page.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();row.outside.push(r.request().url());return r.abort()});await page.goto(origin)
 try{
 const pdf=await page.evaluate(async()=>{
 const lib=await import('/pdf/pdf.mjs');lib.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.mjs'
 const task=lib.getDocument({data:new Uint8Array(await(await fetch('/fixture.pdf')).arrayBuffer()),isEvalSupported:false})
 const doc=await task.promise;let canvas=document.createElement('canvas')
 try {if(doc.numPages>12)throw Error('page limit');const p=await doc.getPage(2),v=p.getViewport({scale:2})
 if(v.width*v.height>8000000)throw Error('pixel limit')
 canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);await p.render({canvas,viewport:v}).promise
 return {pages:doc.numPages,width:canvas.width,height:canvas.height,base64:canvas.toDataURL('image/png').split(',')[1]}}
 finally{canvas.width=canvas.height=0;await task.destroy()}
 });fs.writeFileSync(lab+'/'+name+'-page2.png',Buffer.from(pdf.base64,'base64'));delete pdf.base64;row.pdf=pdf
 }catch(e){row.pdfError=String(e)}
 for(const m of (process.env.PROBE_MODEL?models.filter(m=>m.id===process.env.PROBE_MODEL):name==='Edge'?models:[models[0]]))for(const ep of (m===models[0]?['wasm','webgpu']:['wasm'])){
 const r=await page.evaluate(({m,ep})=>new Promise(resolve=>{
 const w=new Worker('/worker.mjs',{type:'module'});const finish=value=>{clearTimeout(timer);w.terminate();resolve(value)}
 const timer=setTimeout(()=>finish({error:'60000ms worker deadline'}),60000);w.onerror=e=>finish({error:e.message});w.onmessage=e=>finish(e.data);w.postMessage({m,ep})}),{m,ep})
 row.tests.push({model:m.id,ep,...r});console.log(name,m.id,ep,JSON.stringify(r).slice(0,240))
 }
 }catch(e){row.error=String(e)}finally{await browser?.close();fs.writeFileSync(lab+'/'+(process.env.PROBE_BROWSER||'results')+'-results.json',JSON.stringify(results,null,2))}
 }
}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
