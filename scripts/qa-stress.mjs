// Reproducible local QA against the production build. No external score uploads.
import { chromium } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import JSZip from 'jszip'
import { readFileSync,mkdirSync,writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
const directory = 'qa-results'; mkdirSync(directory,{ recursive: true })
const server = spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4176','--strictPort'],{ windowsHide: true,stdio: 'pipe' })
let browser
try {
  await new Promise((resolve,reject) => { server.stdout.on('data',chunk => { if (String(chunk).includes('4176')) resolve() }); server.once('exit',() => reject(new Error('QA server stopped'))); server.once('error',reject) })
  browser = await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage({ viewport: { width: 1440,height: 1000 } })
  const errors = []; page.on('pageerror',e => errors.push(e.message))
  await page.goto('http://127.0.0.1:4176'); await page.waitForLoadState('networkidle')
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable')
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Performance.getMetrics')).metrics.find(x => x.name === 'JSHeapUsedSize').value }
  const source = readFileSync('tests/fixtures/musicxml/c-major.musicxml','utf8'), bars = source.match(/<measure[\s\S]*?<\/measure>/g)
  const big = source.replace(/<measure[\s\S]*<\/measure>/,Array.from({ length: 200 },(_,i) => bars[i%2].replace(/number="\d+"/,`number="${i+1}"`)).join(''))
  const input = page.getByLabel('乐谱文件',{ exact: true }), timings = {}, heaps = []
  async function upload(xml,name) { await input.setInputFiles({ name,mimeType: 'application/xml',buffer: Buffer.from(xml) }); await page.getByRole('button',{ name: '启用简谱编辑' }).click(); await page.getByTestId('original-score').locator('svg').first().waitFor(); await page.getByRole('button',{ name: '分页预览',exact: true }).click() }
  for(let i=0;i<3;i++) {
    const start=performance.now(); await upload(big,'200-bars.xml'); timings[`importAndRender${i+1}Ms`]=Math.round(performance.now()-start)
    assert.equal(await page.locator('[data-event-id]').count(),800)
    await page.getByRole('button',{ name: '移除文件' }).click(); heaps.push(await heap())
  }
  await upload(big,'200-bars.xml'); const pages=await page.getByTestId('print-page').count()
  assert.equal(pages,20)
  async function download(format,name) { const start=performance.now(), ready=page.waitForEvent('download',{ timeout: 120000 }); await page.getByRole('button',{ name: `导出 ${format}`,exact: true }).click(); await (await ready).saveAs(`${directory}/${name}`); timings[name+'Ms']=Math.round(performance.now()-start); return readFileSync(`${directory}/${name}`) }
  assert.equal((await PDFDocument.load(await download('PDF','stress-20-pages.pdf'))).getPageCount(),pages)
  const zip=await JSZip.loadAsync(await download('PNG','stress-20-pages.zip')); assert.equal(Object.keys(zip.files).length,pages)
  for(const file of Object.values(zip.files)) { const bytes=await file.async('nodebuffer'); assert.equal(bytes.readUInt32BE(16),1588); assert.equal(bytes.readUInt32BE(20),2246) }
  const note=(i) => `<note><pitch><step>C</step><octave>6</octave></pitch><duration>1</duration><type>64th</type>${i>0?'<tie type="stop"/>':''}${i<127?'<tie type="start"/>':''}</note>`
  const dense=source.replace(/<measure[\s\S]*<\/measure>/,[0,1].map(b=>`<measure number="${b+1}">${b===0?'<attributes><divisions>16</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time></attributes>':''}${Array.from({length:64},(_,i)=>note(b*64+i)).join('')}</measure>`).join(''))
  await upload(dense,'dense-ties.xml'); const densePages=await page.getByTestId('print-page').count(); assert(densePages>1)
  assert.equal(await page.locator('[data-event-id]').count(),128)
  assert.equal(new Set(await page.locator('[data-glyph="tie"]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-from')+'>'+n.getAttribute('data-to')))).size,127)
  await page.getByLabel('导出分辨率',{ exact:true }).selectOption('3')
  assert.equal((await PDFDocument.load(await download('PDF','dense-ties.pdf'))).getPageCount(),densePages)
  const denseZip=await JSZip.loadAsync(await download('PNG','dense-ties.zip')); assert.equal(Object.keys(denseZip.files).length,densePages)
  for(const file of Object.values(denseZip.files)) { const png=await file.async('nodebuffer'); assert.equal(png.readUInt32BE(16),2382); assert.equal(png.readUInt32BE(20),3369) }
  assert.deepEqual(errors,[])
  const result={bars:200,events:800,pages,densePages,denseEvents:128,ties:127,timings,heapBytesAfterRemoveAndGC:heaps,consoleErrors:errors}
  writeFileSync(`${directory}/stress.json`,JSON.stringify(result,null,2)); console.log(JSON.stringify(result,null,2))
} finally { await browser?.close(); server.kill() }
