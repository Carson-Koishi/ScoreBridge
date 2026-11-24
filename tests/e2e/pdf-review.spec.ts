import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { PDFDocument } from 'pdf-lib'

test('select a PDF page locally and invalidate confirmation on page changes', async ({ page }, info) => {
  const requests: string[] = []
  page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:4178/')) requests.push(r.url()) })
  await page.goto('/')
  await page.getByRole('button', { name: '校对图片识谱结果' }).click()
  await page.getByLabel('原始谱图', { exact: true }).setInputFiles(resolve('tests/fixtures/omr/selection-2-pages.pdf'))
  await expect(page.getByLabel('PDF 页码')).toBeVisible()
  await expect(page.getByAltText('待校对的原始谱图')).toBeVisible()
  await page.getByLabel('识谱结果文件').setInputFiles(resolve('tests/fixtures/omr/c-major-homr-output.musicxml'))
  await expect(page.getByRole('checkbox')).toBeEnabled()
  await page.getByRole('checkbox').check()
  const firstPage = await page.getByAltText('待校对的原始谱图').screenshot()
  await page.getByLabel('PDF 页码').selectOption('2')
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(page.getByText('selection-2-pages-第2页.png', { exact: true })).toBeVisible()
  await expect(page.getByRole('checkbox')).toBeEnabled()
  expect((await page.getByAltText('待校对的原始谱图').screenshot()).equals(firstPage)).toBe(false)
  await page.screenshot({ path: info.outputPath('pdf-page-review.png'), fullPage: true })
  await page.getByLabel('原始谱图', { exact: true }).setInputFiles(resolve('tests/fixtures/omr/c-major-clean.png'))
  await expect(page.getByLabel('PDF 页码')).toHaveCount(0)
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  expect(requests).toEqual([])
})

test('PDF page count limit is enforced and allows recovery', async ({ page }) => {
  const pdf = await PDFDocument.create()
  for (let n = 0; n < 51; n++) pdf.addPage()
  await page.goto('/')
  await page.getByRole('button', { name: '校对图片识谱结果' }).click()
  await page.getByLabel('原始谱图', { exact: true }).setInputFiles({ name: 'too-many.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) })
  await expect(page.getByRole('alert')).toContainText('超过 50 页')
  await page.getByLabel('原始谱图', { exact: true }).setInputFiles(resolve('tests/fixtures/omr/c-major-image-only.pdf'))
  await expect(page.getByAltText('待校对的原始谱图')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('broken PDF fails without leaving an acceptable previous image', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '校对图片识谱结果' }).click()
  await page.getByLabel('原始谱图', { exact: true }).setInputFiles(resolve('tests/fixtures/omr/c-major-clean.png'))
  await page.getByLabel('原始谱图', { exact: true }).setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 broken') })
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('checkbox')).toBeDisabled()
  await expect(page.getByAltText('待校对的原始谱图')).toHaveCount(0)
})
