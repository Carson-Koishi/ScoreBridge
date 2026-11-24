import { test, expect } from '@playwright/test'
import { resolve } from 'node:path'
import { PDFDocument } from 'pdf-lib'
import { readFile } from 'node:fs/promises'

test('review a real offline OMR output, edit one note and export both formats', async ({ page, context }, info) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  await page.getByLabel('乐谱文件', { exact: true }).setInputFiles(resolve('tests/fixtures/omr/c-major-homr-output.musicxml'))
  await expect(page.getByTestId('original-score').locator('svg').first()).toBeVisible()
  await page.getByLabel('调性来源').selectOption('manual')
  await page.getByRole('button', { name: '启用简谱编辑' }).click()
  const notes = page.locator('[data-event-id]')
  await expect(notes).toHaveCount(8)
  await notes.first().click()
  await page.getByRole('combobox', {name:'音名',exact:true}).selectOption('E')
  await expect(notes.first()).toHaveAttribute('data-degree','3')
  await page.getByRole('button',{name:'撤销',exact:true}).click()
  await expect(notes.first()).toHaveAttribute('data-degree','1')
  await page.getByRole('button',{name:'分页预览',exact:true}).click()
  for (const format of ['PDF','PNG']) {
    const pending = page.waitForEvent('download')
    await page.getByRole('button',{name:'导出 '+format,exact:true}).click()
    const filename = info.outputPath('recognized.'+format.toLowerCase())
    await (await pending).saveAs(filename)
    const bytes = await readFile(filename)
    if (format === 'PDF') expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1)
    else expect(bytes.subarray(1,4).toString()).toBe('PNG')
  }
})
