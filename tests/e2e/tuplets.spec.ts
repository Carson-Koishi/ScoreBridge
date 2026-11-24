import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import JSZip from 'jszip'

test('tuplets preserve timing, pitch editing, brackets and multi-page exports', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/')
  await page.getByLabel('乐谱文件', { exact: true }).setInputFiles(resolve('tests/fixtures/musicxml/tuplets.musicxml'))
  await expect(page.getByTestId('original-score').locator('svg').first()).toBeVisible()
  await page.getByRole('button', { name: '启用简谱编辑',exact: true }).click()
  await expect(page.locator('[data-event-id]')).toHaveCount(21)
  await expect(page.locator('[data-glyph="tuplet-number"]')).toHaveText(['3','3','6','6'])
  const first = page.locator('[data-event-id="P1:m0:e0"]')
  await expect(first).toHaveAttribute('data-duration','1/3')
  await expect(page.locator('[data-event-id="P1:m1:e0"]')).toHaveAttribute('data-duration','1/6')
  await first.click()
  await expect(page.getByRole('combobox', { name: '音符时值',exact: true })).toBeDisabled()
  await expect(page.getByRole('combobox', { name: '附点',exact: true })).toBeDisabled()
  await page.getByRole('combobox', { name: '音名',exact: true }).selectOption('G')
  await expect(first).toHaveAttribute('data-degree','5')
  await page.getByRole('button', { name: '撤销',exact: true }).click()
  await expect(first).toHaveAttribute('data-degree','1')
  await page.getByRole('button', { name: '重做',exact: true }).click()
  await expect(first).toHaveAttribute('data-duration','1/3')
  await page.getByRole('button', { name: '撤销',exact: true }).click()
  // Repeat the original two bars to exercise the production print/export path.
  const source = readFileSync(resolve('tests/fixtures/musicxml/tuplets.musicxml'),'utf8')
  const measures = source.match(/<measure[\s\S]*?<\/measure>/g)!
  const long = source.replace(/<measure[\s\S]*<\/measure>/,Array.from({ length: 6 },(_,i) => measures[i%2].replace(/number="\d+"/,`number="${i+1}"`)).join(''))
  await page.getByLabel('乐谱文件', { exact: true }).setInputFiles({ name: 'tuplets-long.musicxml',mimeType: 'application/xml',buffer: Buffer.from(long) })
  await page.getByRole('button', { name: '启用简谱编辑',exact: true }).click()
  await page.getByRole('button', { name: '分页预览',exact: true }).click()
  const pageCount = await page.getByTestId('print-page').count()
  expect(pageCount).toBeGreaterThan(1)
  await expect(page.locator('[data-event-id]')).toHaveCount(63)
  const ids = await page.locator('[data-tuplet-id]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-tuplet-id')))
  expect(new Set(ids).size).toBe(12)
  for (const width of [320,768,1440]) {
    await page.setViewportSize({ width,height: 1000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await page.screenshot({ path: testInfo.outputPath('tuplets-preview.png'),fullPage: true })
  const pdfReady = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出 PDF',exact: true }).click()
  const pdfPath = testInfo.outputPath('tuplets.pdf')
  await (await pdfReady).saveAs(pdfPath)
  expect((await PDFDocument.load(readFileSync(pdfPath))).getPageCount()).toBe(pageCount)
  const pngReady = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出 PNG',exact: true }).click()
  const zipPath = testInfo.outputPath('tuplets.zip')
  await (await pngReady).saveAs(zipPath)
  const zip = await JSZip.loadAsync(readFileSync(zipPath))
  expect(Object.keys(zip.files)).toHaveLength(pageCount)
  for (const entry of Object.values(zip.files)) {
    const png = await entry.async('nodebuffer')
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([1588,2246])
  }
  expect(errors).toEqual([])
})

test('ungrouped tuplets show a diagnosis instead of a misleading conversion', async ({ page }) => {
  const source = readFileSync(resolve('tests/fixtures/musicxml/tuplets.musicxml'),'utf8').replaceAll(/<tuplet\b[^>]*\/>/g,'')
  await page.goto('/')
  await page.getByLabel('乐谱文件', { exact: true }).setInputFiles({ name: 'missing-tuplet-boundaries.xml',mimeType: 'application/xml',buffer: Buffer.from(source) })
  await page.getByRole('button', { name: '启用简谱编辑',exact: true }).click()
  await expect(page.getByText(/连音组需要匹配的起止标记/)).toBeVisible()
  await expect(page.locator('[data-event-id]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '导出 PDF',exact: true })).toHaveCount(0)
})
