import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect,test } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import JSZip from 'jszip'

test('offline real PNG and PDF downloads match A4 preview on all screen sizes', async ({ page,context }) => {
  await page.goto('/'); await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  await page.getByLabel('乐谱文件',{ exact: true }).setInputFiles(resolve('tests/fixtures/musicxml/accidentals.musicxml'))
  await page.getByRole('button',{ name: '启用简谱编辑' }).click()
  await page.getByRole('button',{ name: '分页预览',exact: true }).click()
  for (const width of [320,768,1440]) {
    await page.setViewportSize({ width,height: 950 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.getByTestId('print-page')).toHaveAttribute('viewBox','0 0 794 1123')
  }
  const pngReady = page.waitForEvent('download')
  await page.getByRole('button',{ name: '导出 PNG',exact: true }).click()
  const png = await pngReady; await png.saveAs('test-results/scorebridge-export.png')
  const bytes = readFileSync('test-results/scorebridge-export.png')
  expect(bytes.subarray(1,4).toString()).toBe('PNG')
  expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([1588,2246])
  const pdfReady = page.waitForEvent('download')
  await page.getByRole('button',{ name: '导出 PDF',exact: true }).click()
  await (await pdfReady).saveAs('test-results/scorebridge-export.pdf')
  const pdf = await PDFDocument.load(readFileSync('test-results/scorebridge-export.pdf'))
  expect(pdf.getPageCount()).toBe(1)
  expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.28,1)
})

test('multi-page downloads contain every page and rhythm errors block export until undo', async ({ page }) => {
  const source = readFileSync(resolve('tests/fixtures/musicxml/c-major.musicxml'),'utf8')
  const measures = source.match(/<measure[\s\S]*?<\/measure>/g)!
  const xml = source.replace(/<measure[\s\S]*<\/measure>/,Array.from({ length: 32 },(_,i) => measures[i % 2].replace(/number="\d+"/,`number="${i+1}"`)).join(''))
  await page.goto('/')
  await page.getByLabel('乐谱文件',{ exact: true }).setInputFiles({ name: '长乐谱.xml',mimeType: 'application/xml',buffer: Buffer.from(xml) })
  await page.getByRole('button',{ name: '启用简谱编辑' }).click()
  await page.getByRole('button',{ name: '分页预览',exact: true }).click()
  const count = await page.getByTestId('print-page').count(); expect(count).toBeGreaterThan(1)
  await expect(page.locator('[data-event-id]')).toHaveCount(128)
  const ready = page.waitForEvent('download')
  await page.getByRole('button',{ name: '导出 PNG',exact: true }).click()
  await (await ready).saveAs('test-results/multi-page.zip')
  const zip = await JSZip.loadAsync(readFileSync('test-results/multi-page.zip'))
  expect(Object.keys(zip.files)).toHaveLength(count)
  for (const entry of Object.values(zip.files)) {
    const png = await entry.async('nodebuffer'); expect(png.readUInt32BE(16)).toBe(1588)
  }
  const pdfReady = page.waitForEvent('download')
  await page.getByRole('button',{ name: '导出 PDF',exact: true }).click()
  await (await pdfReady).saveAs('test-results/multi-page.pdf')
  expect((await PDFDocument.load(readFileSync('test-results/multi-page.pdf'))).getPageCount()).toBe(count)
  await page.locator('[data-event-id]').first().click()
  await page.getByRole('combobox',{ name: '音符时值',exact: true }).selectOption('half')
  await expect(page.getByRole('button',{ name: '导出 PDF',exact: true })).toBeDisabled()
  await page.getByRole('button',{ name: '撤销',exact: true }).click()
  await expect(page.getByRole('button',{ name: '导出 PDF',exact: true })).toBeEnabled()
  await page.getByLabel('乐谱文件',{ exact: true }).setInputFiles({ name: 'broken.mxl',mimeType: 'application/zip',buffer: Buffer.from('broken') })
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button',{ name: '导出 PDF',exact: true })).toHaveCount(0)
})

