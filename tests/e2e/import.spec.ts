import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

const fixture = (name = 'c-major.musicxml') => resolve('tests/fixtures/musicxml', name)

test('home and keyboard file selection use real local input', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('从一份乐谱开始')
  await page.screenshot({ path: 'test-results/home-desktop.png', fullPage: true })
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: '选择乐谱文件' }).focus()
  await page.keyboard.press('Enter')
  await (await chooser).setFiles(fixture())
  await expect(page.getByText('文件已读取', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'c-major.musicxml' })).toBeVisible()
  await expect(page.getByRole('region',{ name: '已导入的文件' }).getByText('C major scale')).toBeVisible()
  await expect(page.getByRole('button',{ name: '启用简谱编辑' })).toBeVisible()
  expect(errors).toEqual([])
})

test('MXL locates the packaged score and can be removed and selected again', async ({ page }) => {
  await page.goto('/')
  const input = page.getByLabel('乐谱文件', { exact: true })
  await input.setInputFiles(fixture('c-major.mxl'))
  await expect(page.getByText('scores/c-major.musicxml', { exact: false })).toBeVisible()
  await page.screenshot({ path: 'test-results/imported-desktop.png', fullPage: true })
  await page.getByRole('button', { name: '移除文件' }).click()
  await expect(page.getByRole('region', { name: '已导入的文件' })).toHaveCount(0)
  await input.setInputFiles(fixture('c-major.mxl'))
  await expect(page.getByText('文件已读取', { exact: true })).toBeVisible()
})

test('failed input replaces old success and a valid file recovers', async ({ page }) => {
  await page.goto('/')
  const input = page.getByLabel('乐谱文件', { exact: true })
  await input.setInputFiles(fixture())
  await expect(page.getByText('文件已读取', { exact: true })).toBeVisible()
  await input.setInputFiles({ name: 'broken.xml', mimeType: 'application/xml', buffer: Buffer.from('<score-partwise>') })
  await expect(page.getByRole('alert')).toContainText('XML 内容不完整')
  await expect(page.getByRole('heading', { name: 'c-major.musicxml' })).toHaveCount(0)
  await input.setInputFiles(fixture('g-major.musicxml'))
  await expect(page.getByRole('heading', { name: 'g-major.musicxml' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('native drag and drop imports XML and rejects a multiple-file drop', async ({ page }) => {
  await page.goto('/')
  const data = await page.evaluateHandle((xml) => {
    const transfer = new DataTransfer()
    transfer.items.add(new File([xml], 'dropped.xml', { type: 'application/xml' }))
    return transfer
  }, readFileSync(fixture(), 'utf8'))
  const dropZone = page.getByRole('region', { name: '拖放乐谱文件' })
  await dropZone.dispatchEvent('dragenter', { dataTransfer: data })
  await expect(page.getByText('松开鼠标，读取乐谱')).toBeVisible()
  await dropZone.dispatchEvent('drop', { dataTransfer: data })
  await expect(page.getByRole('heading', { name: 'dropped.xml' })).toBeVisible()
  await data.dispose()
  const multiple = await page.evaluateHandle(() => {
    const transfer = new DataTransfer()
    transfer.items.add(new File(['x'], 'one.xml'))
    transfer.items.add(new File(['x'], 'two.xml'))
    return transfer
  })
  await dropZone.dispatchEvent('drop', { dataTransfer: multiple })
  await expect(page.getByRole('alert')).toContainText('一次只能打开一份乐谱')
  await multiple.dispose()
})

test('intake works offline and never requests XML resources or uploads', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const requests: string[] = []
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`))
  await context.setOffline(true)
  const xml = readFileSync(fixture(), 'utf8').replace('<part-list>', '<credit><credit-image source="https://example.invalid/picture.png"/></credit><part-list>')
  await page.getByLabel('乐谱文件', { exact: true }).setInputFiles({ name: 'offline.xml', mimeType: 'application/xml', buffer: Buffer.from(xml) })
  await expect(page.getByText('文件已读取', { exact: true })).toBeVisible()
  await expect(page.getByText(/已忽略谱面中的外部资源引用/)).toBeVisible()
  await page.getByLabel('乐谱文件', { exact: true }).setInputFiles(fixture('c-major.mxl'))
  await expect(page.getByRole('heading', { name: 'c-major.mxl' })).toBeVisible()
  expect(requests).toEqual([])
})

test('320px mobile workspace keeps controls and long filenames within the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('/')
  await expect(page.getByRole('button', { name: '选择乐谱文件' })).toBeInViewport()
  await page.screenshot({ path: 'test-results/home-mobile.png', fullPage: true })
  await page.getByLabel('乐谱文件', { exact: true }).setInputFiles({
    name: `${'很长的乐谱文件名'.repeat(12)}.xml`, mimeType: 'application/xml', buffer: readFileSync(fixture()),
  })
  await expect(page.getByText('文件已读取', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: '移除文件' }).click()
  await expect(page.getByText('尚未选择文件')).toBeVisible()
})
