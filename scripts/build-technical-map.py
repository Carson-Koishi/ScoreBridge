from pathlib import Path
import json
import re
import html
import xml.etree.ElementTree as ET

BASE = Path(__file__).resolve().parents[1]
STEM = 'ScoreBridge-整体技术思维导图-2026-11-14'
source = BASE / 'docs' / (STEM + '.md')
root = {'text': 'ScoreBridge｜五线谱 → 简谱', 'children': []}
section = None
stack = []
for line in source.read_text(encoding='utf-8').splitlines():
    if line.startswith('## '):
        title = line[3:]
        if not re.match(r'\d\d', title):
            section = None
            continue
        section = {'text': title, 'children': []}
        root['children'].append(section)
        stack = [(0, section)]
    elif section and re.match(r'^\s*- ', line):
        indent = len(line) - len(line.lstrip()) + 1
        node = {'text': line.strip()[2:], 'children': []}
        while stack[-1][0] >= indent:
            stack.pop()
        stack[-1][1]['children'].append(node)
        stack.append((indent, node))

counter = 0
def identify(node):
    global counter
    node['id'] = 'n' + str(counter)
    counter += 1
    for child in node['children']:
        identify(child)
identify(root)

def outline(node):
    kids = ''.join(outline(c) for c in node['children'])
    return '<li>' + html.escape(node['text']) + ('<ul>' + kids + '</ul>' if kids else '') + '</li>'

template = r'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ScoreBridge · 整体技术思维导图</title>
<style>
:root{font-family:"Segoe UI","Microsoft YaHei",sans-serif;color:#172a39;background:#eef3f5;font-synthesis:none}*{box-sizing:border-box}body{margin:0}header{padding:28px 34px 20px;background:#fff;border-bottom:1px solid #dce5e9}.eyebrow{font-size:12px;letter-spacing:2px;color:#487077;font-weight:700}h1{font-size:29px;margin:10px 0}header p{margin:8px 0;color:#516879;line-height:1.7;font-size:14px}.facts{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}.fact{padding:9px 14px;border-radius:9px;background:#edf5f5;font-size:13px}.fact strong{color:#155b60}.shell{display:grid;grid-template-columns:255px minmax(0,1fr);min-height:calc(100vh - 215px)}aside{background:#f8fafb;border-right:1px solid #dce5e9;padding:18px 14px}button,input{font:inherit}button{cursor:pointer}nav button{display:block;width:100%;text-align:left;background:transparent;border:0;border-radius:8px;padding:11px 12px;font-size:13px;color:#3d5363;margin:3px 0;line-height:1.5}nav button:hover{background:#e9f1f2}nav button.active{background:#dceeed;color:#155b60;font-weight:700}.legend{margin:24px 12px;font-size:12px;line-height:2.1;color:#546978}.legend b{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px}.aside-note{font-size:12px;color:#637785;margin:22px 12px;line-height:1.9}.workspace{padding:20px;min-width:0}.toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}.toolbar button,.toolbar a{background:#fff;border:1px solid #ccd9df;border-radius:7px;padding:8px 11px;color:#263f50;font-size:12px;text-decoration:none}.toolbar input[type=search]{flex:1;min-width:190px;border:1px solid #ccd9df;border-radius:7px;padding:9px 11px;background:#fff;font-size:13px}.toolbar input[type=range]{width:85px}.hint{font-size:12px;color:#597180;margin:10px 2px;line-height:1.7}.map-wrap{height:620px;overflow:auto;background:#fff;border:1px solid #dbe4e9;border-radius:12px}.map-wrap svg{display:block}.map-node{cursor:pointer}.map-node:focus rect{stroke:#163b54;stroke-width:3}.map-node:hover rect{filter:brightness(.97)}.detail{background:#fff;border:1px solid #dbe4e9;border-radius:12px;margin-top:14px;padding:18px 24px;line-height:1.9;font-size:13px}.detail h2{font-size:17px;margin:0 0 10px}.detail ul{padding-left:22px}.detail li{margin:5px 0}.footer{font-size:11px;line-height:1.9;color:#6c7c89;margin-top:14px}.print-only{display:none}.empty{padding:24px;color:#5d6f7b}.count{font-size:12px;color:#637785}.search-result{display:block;width:100%;background:#fff;border:0;border-bottom:1px solid #e3ebee;padding:15px;text-align:left;font-size:13px;color:#243f50}.search-result small{display:block;color:#6c7e89;margin-bottom:5px}@media(max-width:800px){header{padding:20px}h1{font-size:23px}.shell{grid-template-columns:1fr}aside{padding:8px;border-right:0}nav{display:flex;overflow:auto}nav button{min-width:145px;width:auto}.legend,.aside-note{display:none}.workspace{padding:12px}.map-wrap{height:550px}}@media print{header,.shell{display:none}.print-only{display:block;background:white;padding:10px}.print-only h1{font-size:22px}.print-only ul{padding-left:22px}.print-only li{font-size:10pt;line-height:1.6;break-inside:avoid}body{background:white}}
aside{min-width:0}.detail{overflow-wrap:anywhere}
</style></head><body>
<header><div class="eyebrow">SCOREBRIDGE / 项目全景 · 2026.11.14</div><h1>五线谱 → 简谱，整套系统一张图看懂</h1><p>现在能用：MusicXML 转简谱、编辑与导出。图片/PDF 已跑通部分本机实验，网页一键识谱仍待完成。</p><div class="facts"><div class="fact"><strong>你的电脑</strong>　Ultra 7 255HX · 约 16GB 内存 · RTX 5060 Laptop 8GB</div><div class="fact"><strong>已测路径</strong>　CPU 可跑短谱识别；尚无必须升级显卡的证据</div></div></header>
<div class="shell"><aside><nav id="nav" aria-label="导图分支"></nav><div class="legend"><div><b style="background:#2b8267"></b>已完成：现有网页功能</div><div><b style="background:#ba842e"></b>实验：脚本或局部跑通</div><div><b style="background:#687e98"></b>待完成 / 待验证</div><div><b style="background:#257a8b"></b>架构、条件与解释</div></div><div class="aside-note">点击左侧主题查看详细导图。<br>点击带 + / − 的节点展开或收起。<br>点击文字节点，在下方阅读完整说明。<br>导出 SVG 保存当前视图；打印可保存完整文字版 PDF。</div></aside>
<main class="workspace"><div class="toolbar"><button id="expand">展开本分支全部</button><button id="collapse">收起到概览</button><button id="save">导出当前 SVG</button><button id="print">打印完整大纲</button><label class="count">缩放 <input aria-label="导图缩放" type="range" min="50" max="140" value="100" id="zoom"></label><input type="search" placeholder="搜索：显卡、已完成、OMR…" aria-label="搜索全部导图" id="search"></div><div class="hint" id="hint"></div><div class="map-wrap" id="map" aria-label="可展开技术思维导图"></div><section class="detail" id="detail" aria-live="polite"></section><div class="footer">证据：项目六份 OMR 报告、package.json 与本机硬件读取。最近测试：2026-11-11（376 项通过）；本次整理未重跑全套测试。<br>合成拍照 ≠ 真实手机验收；事件音高吻合 ≠ 全谱结构正确；局部模型运行 ≠ 完整浏览器识谱。</div></main></div>
<section class="print-only"><h1>ScoreBridge · 完整技术思维导图大纲</h1><p>整理：2026-11-14 ｜ 最近测试：2026-11-11 ｜ 已完成、实验与待办分开标记</p><ul>__OUTLINE__</ul></section>
<script>
const data=__DATA__;
const nav=document.getElementById('nav'),map=document.getElementById('map'),detail=document.getElementById('detail'),hint=document.getElementById('hint');
const lookup=new Map(),parents=new Map();
function index(n,p){lookup.set(n.id,n);if(p)parents.set(n.id,p);n.children.forEach(c=>index(c,n));}index(data,null);
let selected=data,open=new Set([data.id]),scale=1;
const escapeHTML=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function status(t){if(/待完成|待验证|未跑通/.test(t))return['#f0f3f8','#687e98'];if(/实验|局部/.test(t))return['#fff5e4','#aa7729'];if(/已完成/.test(t))return['#eaf6ef','#2b8267'];return['#edf5f7','#257a8b'];}
function wrap(s,max=24){const result=[];let row='',length=0;for(const c of s){let size=c.charCodeAt(0)>255?1:.58;if(length+size>max){result.push(row);row='';length=0;}row+=c;length+=size;}if(row)result.push(row);return result;}
function list(n){return '<li>'+escapeHTML(n.text)+(n.children.length?'<ul>'+n.children.map(list).join('')+'</ul>':'')+'</li>';}
function showDetail(n){detail.innerHTML='<h2>'+escapeHTML(n.text)+'</h2>'+(n.children.length?'<ul>'+n.children.map(list).join('')+'</ul>':'<p>该节点为完整说明。可在左侧选择所属分支继续查看。</p>');}
function select(n){selected=n;open=new Set([n.id]);document.getElementById('search').value='';nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.id===n.id));showDetail(n);draw();map.scrollTo(0,0);}
function addNav(n,label){const b=document.createElement('button');b.textContent=label||n.text;b.dataset.id=n.id;b.onclick=()=>select(n);nav.appendChild(b);}addNav(data,'总览 · 九个主题');data.children.forEach(n=>addNav(n));
function draw(){
 const nodes=[],edges=[];let cursor=24,maxX=0;
 function place(n,depth){const lines=wrap(n.text),height=Math.max(58,lines.length*20+24),x=24+depth*330;let children=[];if(open.has(n.id))children=n.children.map(c=>place(c,depth+1));let y;if(children.length){y=(children[0].y+children[children.length-1].y)/2;}else{y=cursor+height/2;cursor+=height+18;}const p={n,x,y,height,lines};nodes.push(p);maxX=Math.max(maxX,x+278);children.forEach(c=>edges.push([p,c]));return p;}
 place(selected,0);const height=Math.max(560,cursor+24),width=maxX+40;
 const paths=edges.map(([a,b])=>`<path d="M ${a.x+278} ${a.y} C ${a.x+308} ${a.y}, ${b.x-30} ${b.y}, ${b.x} ${b.y}" fill="none" stroke="#cfdee3" stroke-width="1.8"/>`).join('');
 const marks=nodes.map(p=>{const [fill,stroke]=status(p.n.text),t=p.lines.map((s,i)=>`<tspan x="${p.x+14}" y="${p.y-(p.lines.length-1)*10+i*20+5}">${escapeHTML(s)}</tspan>`).join('');return `<g class="map-node" tabindex="0" role="button" aria-label="${escapeHTML(p.n.text)}" data-id="${p.n.id}"><title>${escapeHTML(p.n.text)}</title><rect x="${p.x}" y="${p.y-p.height/2}" width="278" height="${p.height}" rx="9" fill="${fill}" stroke="${stroke}" stroke-opacity=".4"/><text font-size="13" fill="#1d3847" font-family="Microsoft YaHei,Segoe UI,sans-serif">${t}</text>${p.n.children.length?`<circle cx="${p.x+278}" cy="${p.y}" r="10" fill="${stroke}"/><text x="${p.x+278}" y="${p.y+4}" text-anchor="middle" font-size="13" fill="#fff">${open.has(p.n.id)?'−':'+'}</text>`:''}</g>`;}).join('');
 map.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" width="${width*scale}" height="${height*scale}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHTML(selected.text)}"><rect width="100%" height="100%" fill="#fff"/>${paths}${marks}</svg>`;
 map.querySelectorAll('.map-node').forEach(el=>{const activate=()=>{const n=lookup.get(el.dataset.id);if(n.children.length){open.has(n.id)?open.delete(n.id):open.add(n.id);draw();}showDetail(n);};el.onclick=activate;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}};});
 hint.textContent=`${selected===data?'总览：选择左侧主题，逐层查看全部细节。':selected.text+'：节点可展开，下方为可直接复制的完整大纲。'} 当前显示 ${nodes.length} 个节点 / 全图 ${lookup.size} 个节点。`;
}
document.getElementById('expand').onclick=()=>{function all(n){open.add(n.id);n.children.forEach(all);}all(selected);draw();};
document.getElementById('collapse').onclick=()=>{open=new Set([selected.id]);draw();};
document.getElementById('zoom').oninput=e=>{scale=Number(e.target.value)/100;draw();};
document.getElementById('print').onclick=()=>window.print();
document.getElementById('save').onclick=()=>{const svg=map.querySelector('svg');if(!svg)return;const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='ScoreBridge-'+(selected===data?'总览':selected.text.slice(0,2))+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
document.getElementById('search').oninput=e=>{const q=e.target.value.trim().toLowerCase();if(!q){draw();return;}const hits=[...lookup.values()].filter(n=>n.text.toLowerCase().includes(q));map.innerHTML=hits.length?hits.map(n=>`<button class="search-result" data-id="${n.id}"><small>${escapeHTML(parents.get(n.id)?.text||'项目总览')}</small>${escapeHTML(n.text)}</button>`).join(''):'<p class="empty">没有找到该关键词。</p>';hint.textContent=`搜索全部内容：${hits.length} 条结果。点击结果阅读说明。`;map.querySelectorAll('button').forEach(b=>b.onclick=()=>{const n=lookup.get(b.dataset.id);let branch=n;while(parents.get(branch.id)&&parents.get(branch.id)!==data)branch=parents.get(branch.id);select(branch);let p=n;while(p){open.add(p.id);p=parents.get(p.id);}draw();showDetail(n);});};
select(data);
</script></body></html>'''
output = template.replace('__DATA__', json.dumps(root, ensure_ascii=False).replace('</', '<\\/')).replace('__OUTLINE__', outline(root))
(BASE / 'docs' / (STEM + '.html')).write_text(output, encoding='utf-8')
mindmap = ET.Element('map', version='1.0.1')
def mm(parent, node, depth=0):
    child = ET.SubElement(parent, 'node', TEXT=node['text'], ID=node['id'])
    if depth == 1:
        child.set('POSITION', 'right' if int(node['text'][:2]) < 6 else 'left')
        child.set('FOLDED', 'true')
    for sub in node['children']:
        mm(child, sub, depth + 1)
mm(mindmap, root)
ET.indent(mindmap)
ET.ElementTree(mindmap).write(BASE / 'docs' / (STEM + '.mm'), encoding='utf-8', xml_declaration=True)
print(json.dumps({'nodes': counter, 'branches': len(root['children']), 'outputs': [str(BASE/'docs'/(STEM+ext)) for ext in ['.html','.md','.mm']]}, ensure_ascii=False))
