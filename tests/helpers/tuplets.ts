import { scoreXml } from './scoreXml'

// Original synthetic scores. Literal durations: divisions=12, eighth 3:2=4,
// sixteenth 6:4=2, eighth 6:4=4. Expected values are asserted separately.
export function tupletXml(actual = 3, normal = 2, type = 'eighth', duration = 4, groups = 1) {
  const unit = type === '16th' ? 3 : 6
  return scoreXml(`<measure number="1"><attributes><divisions>12</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>${normal * unit * groups / 12}</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>${Array.from({ length: groups }, () => Array.from({ length: actual }, (_, i) => `<note><pitch><step>${['C','D','E','F','G','A'][i % 6]}</step><octave>5</octave></pitch><duration>${duration}</duration><voice>1</voice><type>${type}</type><time-modification><actual-notes>${actual}</actual-notes><normal-notes>${normal}</normal-notes><normal-type>${type}</normal-type></time-modification>${i === 0 || i === actual - 1 ? `<notations><tuplet type="${i === 0 ? 'start' : 'stop'}" number="1"/></notations>` : ''}</note>`).join('')).join('')}</measure>`)
}
