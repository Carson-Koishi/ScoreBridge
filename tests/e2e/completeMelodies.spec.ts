import { resolve } from 'node:path'
import { expect,test } from '@playwright/test'

const root=resolve('tests/fixtures/compatibility/round2/originals')
for(const [file,count,degree,octave] of [
  ['Echigo-Jishi.mxl',169,'6','0'],
  ['ZMS02-Takai-Yama.xml',46,'1','0'],
  ['NGS04-Sakura-Koto.xml',51,'1','1'],
  ['JPM009-Suiryo-Bushi.xml',105,'3','1'],
] as const) test(`complete source ${file}: all events reach SVG and paginated preview`,async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/')
  await page.getByLabel('乐谱文件',{exact:true}).setInputFiles(resolve(root,file))
  await expect(page.getByTestId('original-score').locator('svg').first()).toBeVisible()
  await page.getByRole('button',{name:'启用简谱编辑'}).click()
  await expect(page.locator('[data-event-id]')).toHaveCount(count)
  await expect(page.locator('[data-event-id="P1:m0:e0"]')).toHaveAttribute('data-degree',degree)
  await expect(page.locator('[data-event-id="P1:m0:e0"]')).toHaveAttribute('data-octave',octave)
  await page.getByRole('button',{name:'分页预览',exact:true}).click()
  await expect(page.locator('[data-event-id]')).toHaveCount(count)
  await expect(page.getByRole('button',{name:'导出 PDF',exact:true})).toBeEnabled()
  if(file==='Echigo-Jishi.mxl') {
    expect(await page.getByTestId('print-page').count()).toBeGreaterThan(1)
    await expect(page.locator('[data-event-id="P1:m14:e0"] [data-glyph="accidental"]')).toHaveText('♯')
    await expect(page.locator('[data-event-id="P1:m14:e1"] [data-glyph="accidental"]')).toHaveCount(0)
  }
  expect(errors).toEqual([])
})

test('real Dodoitsu chords show a refusal instead of silently dropping chord members',async({page})=>{
  await page.goto('/')
  await page.getByLabel('乐谱文件',{exact:true}).setInputFiles(resolve(root,'JPM093-Dodoitsu.xml'))
  await expect(page.getByTestId('original-score').locator('svg').first()).toBeVisible()
  await page.getByRole('button',{name:'启用简谱编辑'}).click()
  const diagnostic=page.getByRole('list',{name:'乐谱诊断'}).getByRole('listitem').filter({hasText:'所选 voice 含和弦或重叠事件，当前仅转换单音旋律。'})
  await expect(diagnostic).toBeVisible()
  await expect(diagnostic).toContainText('无法转换')
  await expect(diagnostic).toContainText('P1 / 小节 9')
  await expect(page.locator('[data-event-id]')).toHaveCount(0)
  await expect(page.getByRole('button',{name:'导出 PDF',exact:true})).toHaveCount(0)
})
