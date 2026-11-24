import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { convertScore } from '@/core/conversion/convertScore'
import type { ConversionOptions } from '@/core/model/jianpuDocument'

const root=resolve('tests/fixtures/compatibility')
const json=<T,>(name:string):T => JSON.parse(readFileSync(resolve(root,name),'utf8'))
const sources=['scorewriter-sources.json','suite-sources.json'].flatMap(name=>json<{id:string;file:string}[]>(name))
const file=(path:string)=>new File([new Uint8Array(readFileSync(resolve(root,path)))],path.split('/').at(-1)!)
interface Case { id:string; voice:string; parse:string; score:string|null; manual:string|null; code:string|null; parseCode:string|null }

describe('external source classification and non-silent refusal',()=>{
  it.each(json<Case[]>('cases.json'))('$id voice $voice expected classification',async c=>{
    const source=sources.find(s=>s.id===c.id)!
    const imported=await readScoreFile(file(source.file))
    expect(imported.status).toBe('ok')
    if(imported.status!=='ok') throw new Error(imported.error.message)
    const parsed=parseMusicXml(imported.value.document)
    expect(parsed.status).toBe(c.parse)
    if(c.parseCode) expect(parsed.diagnostics).toContainEqual(expect.objectContaining({code:c.parseCode,severity:'error'}))
    if(parsed.status!=='ok') { expect(parsed).not.toHaveProperty('value'); return }
    const options:ConversionOptions={selection:{partId:'P1',voiceId:c.voice},tonality:{source:'score'},referenceTonicOctave:4,minorBasis:'natural-minor',accidentalPolicy:'measure'}
    const result=convertScore(parsed.value,options)
    expect(result.status).toBe(c.score)
    if(c.code) expect(result.diagnostics).toContainEqual(expect.objectContaining({code:c.code}))
    if(result.status!=='ok') expect(result).not.toHaveProperty('value')
    if(c.manual) {
      const manual=convertScore(parsed.value,{...options,tonality:{source:'manual',tonic:{step:'C',alter:0},mode:'major'}})
      expect(manual.status).toBe(c.manual)
      if(manual.status==='unsupported') expect(manual.diagnostics).toContainEqual(expect.objectContaining({code:'UNSUPPORTED_NOTATED_DURATION'}))
    }
    if(c.id.endsWith('-articulation')) expect(parsed.diagnostics).toContainEqual(expect.objectContaining({code:'IGNORED_NOTATION',message:expect.stringContaining('articulations')}))
  })
})

describe('explicitly artificial MXL controls based on a genuine XML export',()=>{
  it('preserves source hashes and the unchanged Unicode-path XML payload',async()=>{
    for(const e of json<{file:string;sha256:string}[]>('derived-sources.json'))
      expect(createHash('sha256').update(readFileSync(resolve(root,e.file))).digest('hex')).toBe(e.sha256)
    const zip=await JSZip.loadAsync(readFileSync(resolve(root,'derived/musescore-colour-repacked.mxl')),{checkCRC32:true})
    expect(await zip.file('Scores/曲谱.musicxml')!.async('uint8array')).toEqual(new Uint8Array(readFileSync(resolve(root,'originals/musescore-colour.musicxml'))))
    const [xml,mxl]=await Promise.all([readScoreFile(file('originals/musescore-colour.musicxml')),readScoreFile(file('derived/musescore-colour-repacked.mxl'))])
    expect(xml.status).toBe('ok'); expect(mxl.status).toBe('ok')
    if(xml.status==='ok' && mxl.status==='ok') expect(parseMusicXml(mxl.value.document)).toEqual(parseMusicXml(xml.value.document))
  })
  it('rejects actual stale-CRC archive bytes and recovers with the intact counterpart',async()=>{
    const broken='derived/musescore-colour-bad-crc.mxl'
    await expect(JSZip.loadAsync(readFileSync(resolve(root,broken)),{checkCRC32:true})).rejects.toThrow(/CRC32/)
    const result=await readScoreFile(file(broken))
    expect(result).toMatchObject({status:'error',error:{code:'INVALID_MXL'}})
    expect(result).not.toHaveProperty('value')
    expect((await readScoreFile(file('derived/musescore-colour-repacked.mxl'))).status).toBe('ok')
  })
})
