import { createHash } from 'node:crypto'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { convertScore } from '@/core/conversion/convertScore'
import type { Pitch } from '@/core/model/scoreDocument'
import type { Rational } from '@/core/model/rational'
import { options } from '../../helpers/conversion'

const root=resolve('tests/fixtures/compatibility/round2')
const json=<T,>(name:string):T=>JSON.parse(readFileSync(resolve(root,name),'utf8'))
interface Source { id:string; file:string; sha256:string; referencePdf:string; referenceSha256:string; rootVersion:string|null; payloadSha256?:string }
interface Event { pitch:string; onset:string; duration:string; type:string; dots:number; jianpu:number[]|null; accidental:string|null; underlines:number; extensions:number }
interface Oracle { id:string; part:string; voice:string; tonic:string; mode:string; keyFifths:number; time:string; ties:number[][];
  measures:{number:string; implicit:boolean; duration:string; events:Event[]}[] }
const sources=json<Source[]>('sources.json')
const oracles=json<Oracle[]>('oracles.json')
const q=(x:Rational)=>x.denominator===1 ? `${x.numerator}` : `${x.numerator}/${x.denominator}`
const pitch=(p:Pitch)=>`${p.step}${p.alter===1 ? '#' : p.alter===-1 ? 'b' : p.alter===0 ? '' : `(${p.alter})`}${p.octave}`
const file=(name:string)=>new File([new Uint8Array(readFileSync(resolve(root,name)))],name.split('/').at(-1)!)
async function parsed(id:string) {
  const source=sources.find(s=>s.id===id)!
  const imported=await readScoreFile(file(source.file))
  expect(imported.status).toBe('ok')
  if(imported.status!=='ok') throw new Error(imported.error.message)
  const result=parseMusicXml(imported.value.document)
  expect(result.status,JSON.stringify(result.diagnostics)).toBe('ok')
  if(result.status!=='ok') throw new Error('Failed to parse original source')
  return result
}

describe('complete public-domain melodies: independently reviewed source PDFs',()=>{
  it.each(sources)('$id: original score and reference PDF hashes remain pinned',source=>{
    expect(createHash('sha256').update(readFileSync(resolve(root,source.file))).digest('hex')).toBe(source.sha256)
    expect(createHash('sha256').update(readFileSync(resolve(root,source.referencePdf))).digest('hex')).toBe(source.referenceSha256)
  })

  it.each(oracles)('$id: every event matches the fixed independent musical transcript',async oracle=>{
    const source=sources.find(s=>s.id===oracle.id)!
    const input=await parsed(oracle.id)
    expect(input.value.musicXmlVersion).toBe(source.rootVersion)
    expect(input.value.parts).toHaveLength(1)
    const part=input.value.parts[0]
    expect(part.id).toBe(oracle.part)
    expect(part.voiceIds).toEqual([oracle.voice])
    expect(part.measures.map(m=>({number:m.number,implicit:m.implicit,duration:q(m.durationQ),events:m.events.map(e=>({
      pitch:e.kind==='note' ? pitch(e.pitch) : 'R',onset:q(e.onsetQ),duration:q(e.durationQ),type:e.written.type,dots:e.written.dots,
    }))}))).toEqual(oracle.measures.map(m=>({...m,events:m.events.map(e=>({pitch:e.pitch,onset:e.onset,duration:e.duration,type:e.type,dots:e.dots}))})))
    const output=convertScore(input.value,options)
    expect(output.status,JSON.stringify(output.diagnostics)).toBe('ok')
    if(output.status!=='ok') throw new Error('Conversion failed')
    expect(output.value.measures.map(m=>m.events.map(e=>({
      pitch:e.kind==='note' ? pitch(e.sourcePitch) : 'R',onset:q(e.onsetQ),duration:q(e.durationQ),
      type:e.rhythm.baseType,dots:e.rhythm.augmentationDots,underlines:e.rhythm.underlines,extensions:e.rhythm.extensionCount,
      jianpu:e.kind==='note' ? [e.degree,e.alteration,e.octaveShift] : null,accidental:e.kind==='note' ? e.displayAccidental : null,
    })))).toEqual(oracle.measures.map(m=>m.events))
    for(const m of part.measures) for(const e of m.events) {
      expect(e.staff).toBe(1)
      expect(e.voiceId).toBe('1')
      const key=e.attributes.keys['1'] ?? e.attributes.keys['*']
      expect(key).toMatchObject({fifths:oracle.keyFifths,mode:oracle.mode})
      const meter=e.attributes.times['1'] ?? e.attributes.times['*']
      const [beats,beatType]=oracle.time.split('/').map(Number)
      expect(meter).toMatchObject({kind:'metered',groups:[{beats:[beats],beatType}]})
    }
    for(const m of output.value.measures) for(const e of m.events) {
      expect(e.tonality).toEqual({tonic:{step:oracle.tonic,alter:0},mode:oracle.mode})
    }
    expect(output.value.ties).toEqual(oracle.ties.map(([a,b,c,d])=>({
      fromEventId:output.value.measures[a].events[b].eventId,toEventId:output.value.measures[c].events[d].eventId,
    })))
    if(process.env.SCOREBRIDGE_COMPAT_INSPECT==='1') {
      mkdirSync('qa-results/phase6-round2',{recursive:true})
      writeFileSync(`qa-results/phase6-round2/${oracle.id}-result.json`,JSON.stringify({
        id:oracle.id,parse:input.status,conversion:output.status,diagnostics:input.diagnostics,
        measures:output.value.measures.length,events:output.value.measures.reduce((n,m)=>n+m.events.length,0),ties:output.value.ties.length,
      },null,2))
    }
  })

  it('imports the externally published Finale-origin MXL without changing its XML payload',async()=>{
    const source=sources.find(s=>s.id==='echigo-jishi')!
    const zip=await JSZip.loadAsync(readFileSync(resolve(root,source.file)),{checkCRC32:true})
    expect(Object.keys(zip.files).sort()).toEqual(['Echigo-Jishi.musicxml','META-INF/','META-INF/container.xml','mimetype'].sort())
    const payload=await zip.file('Echigo-Jishi.musicxml')!.async('uint8array')
    expect(createHash('sha256').update(payload).digest('hex')).toBe(source.payloadSha256)
    const plain=await readScoreFile(new File([new Uint8Array(payload)],'Echigo-Jishi.musicxml'))
    expect(plain.status).toBe('ok')
    if(plain.status!=='ok') throw new Error('Plain payload failed')
    expect(parseMusicXml(plain.value.document)).toEqual(await parsed('echigo-jishi'))
  })

  it('retains the real pickup and six cross-bar ties without inventing missing beats',async()=>{
    const input=await parsed('suiryo-bushi')
    expect(input.value.parts[0].measures[0]).toMatchObject({number:'0',implicit:true,durationQ:{numerator:1,denominator:1},nominalDurationQ:{numerator:2,denominator:1}})
    expect(input.value.parts[0].measures.slice(1).every(m=>!m.implicit && q(m.durationQ)==='2')).toBe(true)
    const result=convertScore(input.value,options)
    expect(result.status).toBe('ok')
    if(result.status==='ok') expect(result.value.ties).toHaveLength(6)
  })

  it('rejects Dodoitsu real same-voice chords without selecting a chord tone or patching the final bar',async()=>{
    const input=await parsed('dodoitsu')
    const measures=input.value.parts[0].measures
    expect(measures[0]).toMatchObject({number:'0',implicit:true,durationQ:{numerator:1,denominator:1}})
    const chord=measures.find(m=>m.number==='9')!.events.slice(0,2)
    expect(chord.map(e=>q(e.onsetQ))).toEqual(['0','0'])
    expect(chord[1]).toMatchObject({kind:'note',chordOf:chord[0].id})
    expect(measures.at(-1)).toMatchObject({number:'24',implicit:false,durationQ:{numerator:3,denominator:1}})
    const result=convertScore(input.value,options)
    expect(result).toMatchObject({status:'unsupported',diagnostics:[expect.objectContaining({code:'UNSUPPORTED_POLYPHONY'})]})
    expect(result).not.toHaveProperty('value')
    if(process.env.SCOREBRIDGE_COMPAT_INSPECT==='1') {
      mkdirSync('qa-results/phase6-round2',{recursive:true})
      writeFileSync('qa-results/phase6-round2/dodoitsu-result.json',JSON.stringify({id:'dodoitsu',parse:input.status,
        conversion:result.status,diagnostics:[...input.diagnostics,...result.diagnostics],measures:measures.length,
        events:measures.reduce((n,m)=>n+m.events.length,0)},null,2))
    }
  })
})
