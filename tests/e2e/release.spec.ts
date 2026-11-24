import { readFileSync } from 'node:fs'
import { expect,test } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import JSZip from 'jszip'

const titles = ['W'.repeat(56),'很长的中文乐谱标题'.repeat(30),'ScoreBridge乐谱2026NoSpaces'.repeat(15)]
for (const [i,title] of titles.entries()) test(`complete measured metadata and responsive layout ${i}`,async ({ page }) => {
  const xml = readFileSync('tests/fixtures/musicxml/c-major.musicxml','utf8').replaceAll('C major scale',title).replaceAll('P1','P'+'a'.repeat(200))
  await page.goto('/')
  await page.getByLabel('乐谱文件',{ exact: true }).setInputFiles({ name: '长文件名'.repeat(30)+'.xml',mimeType: 'application/xml',buffer: Buffer.from(xml) })
  await page.getByRole('button',{ name: '启用简谱编辑' }).click()
  await page.getByRole('button',{ name: '分页预览',exact: true }).click()
  for (const width of [320,360,375,390,414,768,1024,1280,1440]) {
    await page.setViewportSize({ width,height: 950 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  const outside = await page.getByTestId('print-page').evaluateAll(pages => pages.flatMap(svg => {
    const paper = svg.getBoundingClientRect()
    return [...svg.querySelectorAll('text')].filter(text => {
      const box = text.getBoundingClientRect()
      return box.left < paper.left-1 || box.right > paper.right+1 || box.top < paper.top-1 || box.bottom > paper.bottom+1
    }).map(text => text.textContent)
  }))
  expect(outside).toEqual([])
  const displayed = await page.locator('[data-header="title"]').allTextContents()
  expect(displayed.join('')).toBe(title)
  const ready = page.waitForEvent('download')
  await page.getByRole('button',{ name: '导出 PDF',exact: true }).click()
  await (await ready).saveAs(`test-results/long-title-${i}.pdf`)
  expect((await PDFDocument.load(readFileSync(`test-results/long-title-${i}.pdf`))).getPageCount()).toBe(await page.getByTestId('print-page').count())
  await page.getByLabel('导出分辨率',{ exact: true }).selectOption('3')
  const pngReady = page.waitForEvent('download')
  await page.getByRole('button',{ name: '导出 PNG',exact: true }).click()
  await (await pngReady).saveAs(`test-results/long-title-${i}.png`)
  const png = readFileSync(`test-results/long-title-${i}.png`)
  expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([2382,3369])
})

test('CRC-corrupted MXL is rejected by real import; normal counterpart recovers',async ({ page }) => {
  const zip = new JSZip()
  zip.file('META-INF/container.xml','<container><rootfiles><rootfile full-path="score.xml"/></rootfiles></container>',{ createFolders: false })
  zip.file('score.xml',readFileSync('tests/fixtures/musicxml/c-major.musicxml'))
  const good = await zip.generateAsync({ type: 'nodebuffer',compression: 'STORE' }), bad = Buffer.from(good)
  bad[bad.indexOf('<step>C</step>')+6] = 68
  await expect(JSZip.loadAsync(bad,{ checkCRC32: true })).rejects.toThrow(/CRC32/)
  await page.goto('/')
  const input = page.getByLabel('乐谱文件',{ exact: true })
  await input.setInputFiles({ name: 'crc.mxl',mimeType: 'application/zip',buffer: bad })
  await expect(page.getByRole('alert')).toContainText('CRC32')
  await expect(page.getByTestId('original-score')).toHaveCount(0)
  await input.setInputFiles({ name: 'good.mxl',mimeType: 'application/zip',buffer: good })
  await page.getByRole('button',{ name: '启用简谱编辑' }).click()
  await expect(page.locator('[data-event-id]').first()).toHaveAttribute('data-degree','1')
})

test('actual PNG changes after editing and is restored exactly by undo',async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('乐谱文件',{ exact: true }).setInputFiles('tests/fixtures/musicxml/c-major.musicxml')
  await page.getByRole('button',{ name: '启用简谱编辑' }).click()
  const download = async (name: string) => {
    const ready = page.waitForEvent('download'); await page.getByRole('button',{ name: '导出 PNG',exact: true }).click()
    await (await ready).saveAs(`test-results/${name}.png`); return readFileSync(`test-results/${name}.png`)
  }
  const before = await download('before-edit')
  await page.locator('[data-event-id]').first().click()
  await page.getByRole('combobox',{ name: '音名',exact: true }).selectOption('E')
  const after = await download('after-edit'); expect(after.equals(before)).toBe(false)
  await page.getByRole('button',{ name: '撤销',exact: true }).click()
  expect((await download('undo-edit')).equals(before)).toBe(true)
})

test('unsupported tuplet has an explicit diagnostic and no fabricated conversion',async ({ page }) => {
  const xml = readFileSync('tests/fixtures/musicxml/c-major.musicxml','utf8').replace('<type>quarter</type>','<type>quarter</type><time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>')
  await page.goto('/')
  await page.getByLabel('乐谱文件',{ exact: true }).setInputFiles({ name: 'tuplet.xml',mimeType: 'application/xml',buffer: Buffer.from(xml) })
  // The parser now preserves ratios; incomplete groups are rejected on conversion.
  await page.getByRole('button',{ name: '启用简谱编辑',exact: true }).click()
  await expect(page.getByLabel('乐谱诊断')).toContainText('连音组需要匹配的起止标记')
  await expect(page.locator('[data-event-id]')).toHaveCount(0)
  await expect(page.getByRole('button',{ name: '导出 PDF',exact: true })).toHaveCount(0)
})

test.describe('touch input',() => {
  test.use({ hasTouch: true,viewport: { width: 375,height: 812 } })
  test('selects a note by touch and keeps controls inside the viewport',async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('乐谱文件',{ exact: true }).setInputFiles('tests/fixtures/musicxml/c-major.musicxml')
    await page.getByRole('button',{ name: '启用简谱编辑' }).tap()
    await page.locator('[data-event-id]').first().tap()
    await expect(page.getByRole('combobox',{ name: '音名',exact: true })).toHaveValue('C')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
})
