import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {PDFDocument} from 'pdf-lib';
const root=process.cwd(), out=path.join(root,'tests/fixtures/omr'); await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{try{if(req.url==='/'){res.end('<html></html>');return;}const p=path.resolve(root,'.'+decodeURIComponent(req.url));if(!p.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':'application/xml');res.end(await readFile(p));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const base=`http://127.0.0.1:${server.address().port}`;
let browser;
try{browser=await chromium.launch({headless:true,channel:"msedge"});const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:2});await page.goto(base+'/');await page.setContent('<html><body style="margin:0;background:white"><div id="score" style="width:1450px;padding:50px;background:white"></div></body></html>');await page.addScriptTag({url:base+'/node_modules/opensheetmusicdisplay/build/opensheetmusicdisplay.min.js'});
for(const id of ['c-major','g-major','basic-rhythm']){await page.evaluate(async({base,id})=>{document.querySelector('#score').innerHTML='';const osmd=new opensheetmusicdisplay.OpenSheetMusicDisplay('score',{backend:'svg',autoResize:false,drawTitle:true,drawComposer:false,drawPartNames:false});await osmd.load(await(await fetch(base+'/tests/fixtures/musicxml/'+id+'.musicxml')).text());osmd.render();},{base,id});await page.locator('#score').screenshot({path:path.join(out,id+'-clean.png')});console.log('READY '+path.join(out,id+'-clean.png'));}
const pdf=await PDFDocument.create();for(const id of ['c-major','g-major']){const im=await pdf.embedPng(await readFile(path.join(out,id+'-clean.png')));const p=pdf.addPage([im.width/4,im.height/4]);p.drawImage(im,{x:0,y:0,width:p.getWidth(),height:p.getHeight()});}await writeFile(path.join(out,'selection-2-pages.pdf'),await pdf.save());const one=await PDFDocument.create();const [copied]=await one.copyPages(pdf,[0]);one.addPage(copied);await writeFile(path.join(out,'c-major-image-only.pdf'),await one.save());console.log('PDF READY');
}finally{await browser?.close();await new Promise(r=>server.close(r));}


