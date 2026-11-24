import {describe,it,expect} from 'vitest'
import {alignEvents,extractEvents} from '../../scripts/phase8a/metrics'
const n=(pitch:number|null,durationQ=1)=>({pitch,durationQ,measure:'1',part:'P1',voice:'1'})
describe('independent OMR evaluator',()=>{
 it('detects insertion without shifting subsequent pitch comparisons',()=>{const r=alignEvents([n(60),n(62),n(64)],[n(60),n(70),n(62),n(64)]);expect(r.extra).toBe(1);expect(r.pitchErrors).toBe(0);expect(r.exactMatches).toBe(3)})
 it('detects missing event independently of substitutions',()=>{const r=alignEvents([n(60),n(62),n(64)],[n(60),n(64)]);expect(r.missing).toBe(1);expect(r.pitchErrors).toBe(0)})
 it('separates pitch duration and rest errors',()=>{const r=alignEvents([n(60),n(62),n(null)],[n(61),n(62,2),n(65)]);expect(r.pitchErrors).toBe(1);expect(r.durationErrors).toBe(1);expect(r.restErrors).toBe(1)})
 it('returns null ratios for empty reference and flags repeated-note ambiguity',()=>{expect(alignEvents([],[]).recall).toBeNull();expect(alignEvents([n(60),n(60)],[n(60)]).ambiguous).toBe(true)})
 it('extracts source duration inheritance and explicit accidentals without product parser',()=>{const r=extractEvents('<score-partwise><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes><note><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch><duration>2</duration></note></measure><measure number="2"><note><rest/><duration>4</duration></note></measure></part></score-partwise>');expect(r.map(x=>[x.pitch,x.durationQ,x.measure])).toEqual([[66,.5,'1'],[null,1,'2']])})
 it('rejects malformed XML and unsupported chords rather than inventing references',()=>{expect(()=>extractEvents('<bad>')).toThrow();expect(()=>extractEvents('<score-partwise><part id="P1"><measure><note><chord/><duration>1</duration></note></measure></part></score-partwise>')).toThrow()})
})
