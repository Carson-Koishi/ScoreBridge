import { resolve } from 'node:path'
import { expect,test } from '@playwright/test'

const fixture=(name:string)=>resolve('tests/fixtures/compatibility/originals',name)
for(const [family,extension,firstDegree,firstOctave] of [
  ['musescore','musicxml','1','1'],['dorico','xml','1','1'],
  ['sibelius','musicxml','1','1'],['finale','musicxml','1','0'],
]) test(`unmodified ${family} export renders source and independently checked opening notes`,async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/')
  await page.getByLabel('乐谱文件',{exact:true}).setInputFiles(fixture(`${family}-colour.${extension}`))
  await expect(page.getByTestId('original-score').locator('svg').first()).toBeVisible()
  await page.getByRole('button',{name:'启用简谱编辑'}).click()
  if(family==='musescore') {
    await expect(page.getByText('缺少已知的大调/小调信息，请显式选择主音和调式。',{exact:false})).toBeVisible()
    await expect(page.locator('[data-event-id]')).toHaveCount(0)
    await page.getByLabel('调性来源').selectOption('manual')
    await page.getByRole('button',{name:'应用调性设置'}).click()
  }
  const first=page.locator('[data-event-id="P1:m0:e0"]')
  await expect(first).toHaveAttribute('data-degree',firstDegree)
  await expect(first).toHaveAttribute('data-octave',firstOctave)
  if(family!=='finale') await expect(page.locator('[data-event-id="P1:m1:e0"] [data-glyph="accidental"]')).toHaveText('♯')
  expect(errors).toEqual([])
})

test('Sibelius complete rests are retained with an explicit interpretation warning',async({page})=>{
  await page.goto('/')
  await page.getByLabel('乐谱文件',{exact:true}).setInputFiles(fixture('sibelius-timesignatures.musicxml'))
  await page.getByRole('button',{name:'启用简谱编辑'}).click()
  await expect(page.getByRole('list',{name:'乐谱诊断'})).toContainText('源文件未标明整小节休止')
  await expect(page.locator('[data-event-id]')).toHaveCount(17)
  await expect(page.locator('[data-event-id="P1:m0:e0"]')).toHaveAttribute('data-duration','2')
  await expect(page.locator('[data-event-id="P1:m16:e0"]')).toHaveAttribute('data-duration','1/16')
})

test('Finale unsupported fractional meter is visible without a fabricated Jianpu score',async({page})=>{
  await page.goto('/')
  await page.getByLabel('乐谱文件',{exact:true}).setInputFiles(fixture('finale-timesignatures.musicxml'))
  await expect(page.getByRole('list',{name:'乐谱诊断'})).toContainText('暂不支持小数拍数')
  await expect(page.locator('[data-event-id]')).toHaveCount(0)
  await expect(page.getByRole('button',{name:'导出 PDF',exact:true})).toHaveCount(0)
})
