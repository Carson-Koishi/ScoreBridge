"""Expand the fixed review transcript, NOT ScoreBridge output or parsed XML.

Notes/meters below were read from the supplied scorewriter PDFs and source XML.
Only formatting and exact fraction addition are automated. The finite pitch lookup
is a handwritten C-major answer key, not a second general conversion engine.
See REVIEW_NOTES.md for PDF/XML differences and the limits of this review.
"""
from fractions import Fraction
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[2] / 'tests/fixtures/compatibility'
# degree, chromatic alteration, octave dots for the explicit C4 reference policy.
PITCHES = {'C4':[1,0,0], 'D4':[2,0,0], 'E4':[3,0,0], 'F4':[4,0,0],
           'G4':[5,0,0], 'A4':[6,0,0], 'B4':[7,0,0], 'C5':[1,0,1],
           'C#5':[1,1,1], 'D5':[2,0,1], 'E5':[3,0,1], 'B3':[7,0,-1], 'G3':[5,0,-1]}
WRITTEN = {'4':('whole',0), '2':('half',0), '1':('quarter',0), '1/2':('eighth',0),
           '1/4':('16th',0), '1/8':('32nd',0), '1/16':('64th',0), '3/2':('quarter',1)}
CASES = []


def event(pitch, duration, written='auto', jp=None):
    duration = str(duration)
    typ,dots = WRITTEN[duration] if written == 'auto' else (written,0)
    return dict(pitch=pitch, duration=duration, type=typ, dots=dots,
                jianpu=(jp if jp is not None else PITCHES[pitch]) if pitch != 'R' else None,
                accidental='sharp' if pitch == 'C#5' else None)


def bar(events, time='4/4', fifths=0, mode='major', tonic='C', implicit=False):
    cursor = Fraction(0)
    for e in events:
        e['onset'] = str(cursor)
        cursor += Fraction(e['duration'])
    return dict(events=events, time=time, key=[fifths,mode], tonic=tonic, implicit=implicit)


def add(ident, bars, manual=False, voice='1', evidence='pdf-and-xml', ties=None, note=''):
    CASES.append(dict(id=ident, voice=voice, tonality='manual-C-major' if manual else 'score',
                      evidence=evidence, note=note, measures=bars, ties=ties or []))


for software in ['musescore','dorico','sibelius']:
    mode = 'unknown' if software == 'musescore' else 'major'
    lengths = ['1/8','1/8','1/4','1/2','1','2'] if software == 'dorico' else ['1/16','1/16','1/8','1/4','1/2','1','2']
    add(software+'-colour', [bar([event('C5',4)],mode=mode),
        bar([event('C#5',1),event('R',1),event('R',2)],mode=mode),
        bar([event('R',q) for q in lengths],mode=mode),
        bar([event('R','3/2'),event('R','1/2'),event('R',2)],mode=mode)],manual=software=='musescore')
add('finale-colour',[bar([event(p,1) for p in ['C4','D4','E4','F4']]),bar([event(p,1) for p in ['G4','A4','B4','C5']])])

# Whole-note C5 groups alternate with complete-bar rest groups. Fermatas do not
# alter the symbolic quarter durations; performance timing is outside the app.
for software,groups in [('musescore',[7,7,7,8]),('dorico',[8,8,8,8]),('sibelius',[5,6,3,4]),('finale',[2])]:
    mode='unknown' if software=='musescore' else 'major'
    bars=[]
    for group,count in enumerate(groups):
        for _ in range(count):
            pitch='C5' if group % 2 == 0 else 'R'
            typ=None if software=='musescore' and pitch=='R' else 'whole'
            bars.append(bar([event(pitch,4,typ)],mode=mode))
    add(software+'-fermata',bars,manual=software=='musescore',
        evidence='pdf-plus-xml-difference' if software=='musescore' else 'pdf-and-xml',
        note='MuseScore XML has a final 29th empty bar not visible in the supplied 28-bar PDF.' if software=='musescore' else '')

tonics=['G','D','A','E','B','F#','C#','F','Bb','Eb','Ab','Db','Gb','Cb']
fifths=[1,2,3,4,5,6,7,-1,-2,-3,-4,-5,-6,-7]
for software in ['sibelius','finale']:
    keys=list(zip(fifths,tonics)) + ([(-7,'Cb')] if software=='finale' else [])
    add(software+'-keysignature',[bar([event('R',4,'whole' if software=='sibelius' else None)],fifths=k,tonic=t) for k,t in keys])

ms_meters=['2/4','3/4','4/4','5/4','6/4','3/8','4/8','5/8','6/8','7/8','9/8','12/8','4/4','2/2','2/2','3/2','4/2','2/2','9/8','3+2/8','4/128','1024/64','2048/4']
ms_lengths=['2','3','4','5','6','3/2','2','5/2','3','7/2','9/2','6','4','4','4','6','8','4','9/2','5/2','1/8','64','2048']
add('musescore-timesignatures',[bar([event('R',q,None)],time=t,mode='unknown') for t,q in zip(ms_meters,ms_lengths)],manual=True,
    evidence='pdf-plus-xml-difference',note='The XML additionally contains 1024/64 before the final 2048/4 bar; the supplied PDF omits it. XML duration is independently checked as 64 quarters.')
si_meters=['2/4','2/2','2/2','3/2','3/4','3/8','4/4','4/4','5/4','5/8','6/4','6/8','7/8','9/8','12/8','126/4','1/64']
si_lengths=['2','4','4','6','3','3/2','4','4','5','5/2','6','3','7/2','9/2','6','126','1/16']
add('sibelius-timesignatures',[bar([event('R',q,'whole')],time=t) for t,q in zip(si_meters,si_lengths)])

add('dorico-articulation',[bar([event('C5' if i<5 else 'F4',1) for _ in range(4 if i in [4,9] else 5)],time='4/4' if i in [4,9] else '5/4') for i in range(10)])
add('sibelius-articulation',[bar([event('C5',1) for _ in range(4)]) for _ in range(10)] + [bar([event('C5',1),event('R',1),event('R',2)])])
add('finale-articulation',[bar([event('C5',1) for _ in range(4)]),bar([event('C5',1) for _ in range(4)]),
    bar([event('C5',1)]+[event('F4',1) for _ in range(3)]),bar([event('F4',1) for _ in range(4)]),bar([event('F4',1),event('F4',1),event('R',2)])])

mid = [event('G4',1) for _ in range(4)]
for e,k in zip(mid,[2,-2,0,7]): e['key']=[k,'unknown']
add('13e-KeySignatures-MidMeasure-Change',[bar(mid,fifths=2,mode='unknown')],manual=True,evidence='independent-xml-transcription',
    note='All four sounding pitches are natural G4. Manual C is explicitly fixed for the whole score, not inferred modes for each key.')
add('33b-Spanners-Tie',[bar([event('F4',4)],mode='unknown'),bar([event('F4',4)],mode='unknown')],manual=True,
    evidence='independent-xml-transcription',ties=[[0,0,1,0]])
add('42a-MultiVoice-TwoVoicesOnStaff-Lyrics',[bar([event('E5',2),event('D5',1),event('B4',1)]),
    bar([event('R',1),event('D5',1),event('B3','3/2'),event('C5','1/2')]),bar([event('R',4,None)])],evidence='independent-xml-transcription')
add('42a-MultiVoice-TwoVoicesOnStaff-Lyrics',[bar([event('C5',2),event('B4',1),event('G4',1)]),
    bar([event('R',1),event('B4',1),event('G3','3/2'),event('A4','1/2')]),bar([])],voice='2',evidence='independent-xml-transcription',
    note='Voice 2 has no event in bar 3; preserve an empty selection, do not invent the voice-1 rest.')
add('90a-Compressed-MusicXML',[bar([event('C#4',1,jp=[3,0,-1]) for _ in range(4)],time='2/2',fifths=3,tonic='A')],
    evidence='embedded-pdf-and-xml',note='Community hand-crafted fixture, not a notation-software export.')

if __name__ == '__main__':
    (ROOT/'oracles.json').write_text(json.dumps(CASES,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(len(CASES),'reviewed selection scenarios;',len(set(c['id'] for c in CASES)),'source files')
