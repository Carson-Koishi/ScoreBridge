"""Expand the fixed PDF/manual transcript, never XML or ScoreBridge output.

Tokens: pitch:type; q=quarter, e=eighth, s=16th, t=32nd, h=half;
one dot is an augmentation dot. Lookup tables below are finite reviewed answers,
not a second implementation of the general conversion engine.
"""
from fractions import Fraction
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[2]
SCORES = {
    'echigo-jishi': ('C', 'major', 0, '2/4', 1, '''
A4:e A4:e B4:e A4:e | B4:e A4:e B4:e C5:e | E5:e C5:e B4:e A4:e |
F4:q. R:e | F4:e A4:e B4:e A4:e | F4:q. E4:e |
F4:e A4:e F4:e E4:e | D4:e D4:e D4:e E4:e | F4:e E4:e B3:e D4:e |
E4:q. R:e | D4:e D4:q E4:e | F4:e F4:q E4:e |
A4:e A4:e B4:e A4:e | B4:q C5:e E5:e | F#5:e F#5:q E5:e |
C5:e C5:e C5:e E5:e | F#5:e F#5:q E5:e | C5:e E5:s C5:s B4:e A4:e |
B4:e C5:e E5:e A4:e | C5:e B4:e A4:e F4:e | E4:q. F4:e |
A4:e B4:e C5:q | E5:q C5:e B4:e | A4:q A4:e F4:e |
A4:q. B4:e | C5:e B4:e A4:e F4:e | E4:q. E4:e |
B4:e C5:e C5:e B4:e | C5:e E5:e C5:e B4:e | A4:e B4:e C5:e A4:e |
F4:e A4:s F4:s E4:e D4:e | E4:e F4:e A4:s A4:s A4:s A4:s |
B4:e B4:e C5:e C5:s C5:s | B4:e C5:s B4:s A4:e B4:s A4:s |
F4:e E4:e D4:e D4:e | R:e E4:e F4:e A4:e |
F4:e E4:e B3:e B3:s B3:s | B3:e D4:e E4:q | R:e C5:e E5:q |
C5:e B4:e A4:e B4:e | C5:e A4:e F4:q | E4:e D4:e E4:e A4:e |
F4:q. E4:e | F4:e F4:s F4:s E4:e D4:e |
D4:e E4:e R:e B4:s. A4:t | F4:q F4:q | E4:q R:q
'''),
    'takai-yama': ('A', 'minor', 0, '2/4', 1, '''
A4:q G4:q | A4:q G4:e E4:e | D4:q E4:e G4:e | A4:q A4:e C5:e |
A4:q. G4:e | A4:e G4:e E4:e G4:e | A4:q R:q |
A4:q G4:e G4:e | A4:q G4:e E4:e | D4:q E4:e G4:e |
A4:q C5:e A4:e | G4:q E4:e E4:e | D4:q E4:e E4:e |
D4:q C4:q | D4:q E4:e E4:e | D4:q C4:q | D4:q R:q
'''),
    'sakura-koto': ('D', 'minor', -1, '4/4', 1, '''
D5:q D5:q E5:h | D5:q D5:q E5:h | D5:q E5:q F5:q E5:q |
D5:q E5:e D5:e Bb4:h | A4:q F4:q A4:q Bb4:q | A4:q A4:e F4:e E4:h |
D5:q E5:q F5:q E5:q | D5:q E5:e D5:e Bb4:h |
A4:q F4:q A4:q Bb4:q | A4:q A4:e F4:e E4:h |
D5:q D5:q E5:h | D5:q D5:q E5:h | G4:q A4:q Bb4:h | E5:e D5:e Bb4:q A4:h
'''),
    'suiryo-bushi': ('C', 'major', 0, '2/4', 0, '''
E5:e E5:e | D5:q C5:q | D5:q D5:q | D5:q R:e C5:e |
D5:q C5:q | A4:q G4:q | A4:e C5:e D5:q | D5:q E5:e E5:e |
D5:q C5:q | D5:q D5:q | D5:q C5:e D5:e | E5:q D5:e C5:e |
A4:q D5:e C5:e | A4:q C5:e D5:e | G4:e G4:q E4:e | D4:q R:e C5:e |
E5:e E5:e D5:e C5:e | A4:e C5:e D5:q | D5:q R:e E4:e |
G4:q E4:e G4:e | A4:q E5:e C5:e | D5:e R:e C5:e D5:e |
E5:q D5:e C5:e | A4:q D5:e C5:e | A4:q C5:e D5:e |
G4:q G4:e E4:e | D4:q R:q | D4:q. F4:e | G4:h | A4:q. F4:e |
G4:q C5:e A4:e | C5:e D5:e E5:q | D5:e C5:e A4:q | R:e A4:q C5:e |
D5:h | D5:q E5:e C5:e | D5:q E5:e E5:e | D5:q C5:q | D5:q D5:q | D5:q R:q
'''),
}
# degree, alteration relative to the explicitly encoded tonality, octave shift
PITCHES = {
    'C': {'B3':[7,0,-1], 'C4':[1,0,0], 'D4':[2,0,0], 'E4':[3,0,0],
          'F4':[4,0,0], 'G4':[5,0,0], 'A4':[6,0,0], 'B4':[7,0,0],
          'C5':[1,0,1], 'D5':[2,0,1], 'E5':[3,0,1], 'F#5':[4,1,1]},
    'A': {'C4':[3,0,-1], 'D4':[4,0,-1], 'E4':[5,0,-1], 'G4':[7,0,-1],
          'A4':[1,0,0], 'C5':[3,0,0]},
    'D': {'E4':[2,0,0], 'F4':[3,0,0], 'G4':[4,0,0], 'A4':[5,0,0],
          'Bb4':[6,0,0], 'D5':[1,0,1], 'E5':[2,0,1], 'F5':[3,0,1]},
}
TYPES = {'q':('quarter',Fraction(1),0,0), 'e':('eighth',Fraction(1,2),1,0),
         's':('16th',Fraction(1,4),2,0), 't':('32nd',Fraction(1,8),3,0),
         'h':('half',Fraction(2),0,1)}
oracles=[]
for ident,(tonic,mode,fifths,time,start,transcript) in SCORES.items():
    measures=[]
    for i,bar in enumerate(transcript.strip().split('|')):
        events=[];onset=Fraction(0)
        for j,token in enumerate(bar.split()):
            pitch,kind=token.split(':');dots=kind.count('.')
            base,duration,underlines,extensions=TYPES[kind.rstrip('.')]
            duration*=Fraction(3,2) if dots else 1
            events.append({'pitch':pitch,'onset':str(onset),'duration':str(duration),'type':base,'dots':dots,
                           'jianpu':None if pitch=='R' else PITCHES[tonic][pitch],
                           'accidental':'sharp' if ident=='echigo-jishi' and i in [14,16] and j==0 else None,
                           'underlines':underlines,'extensions':0 if pitch=='R' else extensions})
            onset+=duration
        expected_length=Fraction(1) if start==0 and i==0 else Fraction(4 if time=='4/4' else 2)
        assert onset==expected_length,(ident,i,onset)
        measures.append({'number':str(start+i),'implicit':start==0 and i==0,'duration':str(onset),'events':events})
    oracles.append({'id':ident,'part':'P1','voice':'1','tonic':tonic,'mode':mode,'keyFifths':fifths,
                    'time':time,'evidence':'original-pdf-and-direct-xml','measures':measures,
                    # PDF lower system: m34 half D5 ties to m35 quarter D5.
                    # Initial transcription missed this sixth tie; see round2 REVIEW_NOTES.
                    'ties':[[2,1,3,0],[6,2,7,0],[9,1,10,0],[17,2,18,0],[34,0,35,0],[38,1,39,0]] if ident=='suiryo-bushi' else []})
target=ROOT/'tests/fixtures/compatibility/round2/oracles.json'
target.write_text(json.dumps(oracles,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Fixed transcripts:',len(oracles),'files;',sum(len(m['events']) for o in oracles for m in o['measures']),'events')
