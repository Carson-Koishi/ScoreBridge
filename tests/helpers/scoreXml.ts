import { parseMusicXml } from '@/core/musicxml/parseScore'

export const attributes = (extra = '') => `<attributes><divisions>4</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time>${extra}<clef><sign>G</sign><line>2</line></clef></attributes>`
export const note = (step = 'C', duration = 4, voice = '1', extra = '', staff = 1) => `<note>${extra}<pitch><step>${step}</step><octave>4</octave></pitch><duration>${duration}</duration><voice>${voice}</voice><type>quarter</type><staff>${staff}</staff></note>`
export const backup = (duration: number) => `<backup><duration>${duration}</duration></backup>`
export const forward = (duration: number, voice?: string) => `<forward><duration>${duration}</duration>${voice ? `<voice>${voice}</voice>` : ''}</forward>`
export const scoreXml = (measures: string, id = 'P1') => `<score-partwise version="4.0"><part-list><score-part id="${id}"><part-name>Melody</part-name></score-part></part-list><part id="${id}">${measures}</part></score-partwise>`
export const parseText = (xml: string) => parseMusicXml(new DOMParser().parseFromString(xml, 'application/xml'))
export function parsed(xml: string) {
  const result = parseText(xml)
  if (result.status !== 'ok') throw new Error(JSON.stringify(result.diagnostics))
  return result.value
}
export const q = (numerator: number, denominator = 1) => ({ numerator, denominator })
