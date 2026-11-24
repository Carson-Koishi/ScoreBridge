import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const base=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=resolve(base,'docs/ScoreBridge-整体技术思维导图-2026-11-14.html');
const raw=readFileSync(source,'utf8');
const data=JSON.parse(raw.match(/const data=(.*);\r?\nconst nav=/)[1]);
const out=resolve(base,'output/pdf');
const tmp=resolve(base,'tmp/pdfs');
mkdirSync(out,{recursive:true});mkdirSync(tmp,{recursive:true});
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function group(n){return `<article class="group"><h3>${esc(n.text)}</h3><ul>${n.children.map(c=>`<li>${esc(c.text)}${c.children.length?'<ul>'+c.children.map(x=>`<li>${esc(x.text)}</li>`).join('')+'</ul>':''}</li>`).join('')}</ul></article>`;}
function footer(i){return `<footer><span>ScoreBridge · 内容整理 2026-11-14 · PDF 导出 2026-11-15</span><span>${String(i).padStart(2,'0')} / 10</span></footer>`;}
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:1200}});
 await page.goto(pathToFileURL(source).href);
 const svg=await page.locator('#map svg').evaluate(n=>n.outerHTML);
 const sections=data.children.map((branch,i)=>{
   const columns=[[],[]];const weights=[0,0];
   // Keep reading order: split into two contiguous, approximately balanced columns.
   const items=branch.children;
   const scores=items.map(n=>n.text.length+60+n.children.reduce((s,c)=>s+c.text.length+24,0));
   let split=1,best=Infinity;
   for(let k=1;k<items.length;k++){
     const a=scores.slice(0,k).reduce((s,x)=>s+x,0),b=scores.slice(k).reduce((s,x)=>s+x,0);
     if(Math.abs(a-b)<best){best=Math.abs(a-b);split=k;}
   }
   return `<section class="sheet detail-sheet"><div class="kicker">SCOREBRIDGE / ${String(i+1).padStart(2,'0')} / 分支详解</div><h2>${esc(branch.text.slice(5))}</h2><div class="subtitle">从左列到右列阅读 · 保留原导图的完整层级与内容</div><div class="columns"><div>${items.slice(0,split).map(group).join('')}</div><div>${items.slice(split).map(group).join('')}</div></div>${footer(i+2)}</section>`;
 }).join('');
 const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>ScoreBridge 完整技术思维导图</title><style>
 @page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;color:#233c49;font-family:'Microsoft YaHei','Segoe UI',sans-serif;font-size:13px} .sheet{width:210mm;height:297mm;padding:13mm 13mm 16mm;position:relative;break-after:page;background:#fff}.sheet:last-child{break-after:auto}.kicker{font-size:10px;letter-spacing:1.8px;color:#37777d;font-weight:700}h1{font-size:29px;line-height:1.4;margin:12px 0}h2{font-size:24px;margin:12px 0 6px}p{line-height:1.8}.subtitle{font-size:11px;color:#617580;margin-bottom:18px}.columns{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}.group{margin:0 0 13px;padding:11px 12px;background:#f5f8f9;border-radius:7px;border-top:3px solid #6c9d9e;break-inside:avoid}.group h3{font-size:13px;line-height:1.65;margin:0 0 7px;color:#125c61}.group ul{margin:0;padding-left:14px;border-left:1px solid #cfdddf;list-style:none}.group li{font-size:11.8px;line-height:1.75;margin:0 0 6px;position:relative;overflow-wrap:anywhere}.group li:before{content:'';position:absolute;left:-14px;top:10px;width:9px;border-top:1px solid #cfdddf}footer{position:absolute;bottom:9mm;left:13mm;right:13mm;border-top:1px solid #d9e3e5;padding-top:7px;display:flex;justify-content:space-between;font-size:9px;color:#667a84}.lead{font-size:13px;margin:8px 0 12px}.legend{font-size:11px;border-radius:6px;background:#edf4f4;padding:10px 12px;line-height:1.8}.cover-map{height:181mm;margin:10px 0;display:flex;justify-content:center}.cover-map svg{height:100%;width:auto;max-width:100%}.note{font-size:11px;line-height:1.8;color:#546a76}.cover .note{margin-top:4px}
 </style></head><body><section class="sheet cover"><div class="kicker">SCOREBRIDGE / PROJECT MAP / 完整技术框架</div><h1>五线谱 → 简谱<br>一眼看懂，逐层读全</h1><p class="lead">MusicXML 转简谱已经能用；图片/PDF 已完成部分本机实验，<br>网页一键识谱尚未交付。</p><div class="legend">已完成 = 现有网页功能　｜　实验 = 脚本或局部跑通<br>待完成 / 待验证 = 尚未交付或证据不足　｜　9 个主题 · 218 个节点</div><div class="cover-map">${svg}</div><div class="note">下一页起是九个分支的完整展开版。硬件于 2026-11-14 读取；测试记录来自 2026-11-11，本次转 PDF 未重跑产品测试。</div>${footer(1)}</section>${sections}</body></html>`;
 const htmlPath=resolve(tmp,'technical-map-print.html');writeFileSync(htmlPath,html,'utf8');
 await page.goto(pathToFileURL(htmlPath).href);
 await page.evaluate(()=>document.fonts.ready);
 // Fit every branch to a single legible A4 page, never crop overflowing text.
 const metrics=await page.evaluate(()=>[...document.querySelectorAll('.sheet')].map((sheet,i)=>{
   const content=sheet.querySelector('.columns')||sheet.querySelector('.note');
   const foot=sheet.querySelector('footer');
   let size=11.8;
   while(content.getBoundingClientRect().bottom>foot.getBoundingClientRect().top-10&&size>10.2&&i>0){
     size-=.2;sheet.querySelectorAll('.group li').forEach(n=>{n.style.fontSize=size+'px';n.style.marginBottom='4px';});
     sheet.querySelectorAll('.group').forEach(n=>{n.style.marginBottom='10px';});
   }
   return {page:i+1,fontSize:size,overflow:content.getBoundingClientRect().bottom>foot.getBoundingClientRect().top-6};
 }));
 if(metrics.some(m=>m.overflow))throw Error('Page overflow: '+JSON.stringify(metrics));
 const pdf=resolve(out,'ScoreBridge-完整技术思维导图.pdf');
 await page.pdf({path:pdf,format:'A4',printBackground:true,preferCSSPageSize:true,tagged:true});
 writeFileSync(resolve(tmp,'pdf-layout-check.json'),JSON.stringify(metrics,null,2));
 console.log(JSON.stringify({pdf,metrics}));
}finally{await browser.close();}
