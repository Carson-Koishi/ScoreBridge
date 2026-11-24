"""Author fixed expected outcomes after independent structural review.
Never reads observations.json or imports the product under test.
"""
from pathlib import Path
import json
import zipfile
import hashlib

ROOT=Path(__file__).resolve().parents[2]/'tests/fixtures/compatibility'
rows=[]
def case(ident,parse='ok',score='ok',manual=None,code=None,parse_code=None,reason='',voice='1'):
    rows.append(dict(id=ident,voice=voice,parse=parse,score=score,manual=manual,code=code,parseCode=parse_code,reason=reason))

for family in ['musescore','dorico','sibelius','finale']:
    for topic in ['colour','fermata','keysignature','restpositions','timesignatures','articulation']:
        ident=family+'-'+topic
        if topic=='keysignature' and family in ['musescore','dorico']:
            case(ident,parse='unsupported',score=None,parse_code='UNSUPPORTED_KEY',reason='包含非传统/微分音调号，完整文件拒绝；不截取前半部伪称通过。')
        elif topic=='articulation' and family=='musescore':
            case(ident,parse='unsupported',score=None,parse_code='UNSUPPORTED_TIE',reason='包含 let-ring 图形延音，不是已支持的普通 start/stop 延音。')
        elif topic=='timesignatures' and family=='finale':
            case(ident,parse='unsupported',score=None,parse_code='UNSUPPORTED_BEATS',reason='第 6 小节 3.5/8；不取整，不声明文件损坏。')
        elif topic=='restpositions':
            if family=='musescore':
                case(ident,score='needs-decision',manual='unsupported',code='UNKNOWN_TONALITY',reason='先缺调式；显式选择 C 大调后仍因 128 分休止超出范围拒绝。')
            else: case(ident,score='unsupported',code='UNSUPPORTED_NOTATED_DURATION',reason='含 128 分休止，超出 whole–64th 范围。')
        elif topic=='timesignatures' and family=='dorico':
            case(ident,score='unsupported',code='UNSUPPORTED_MEASURE_LENGTH',reason='末小节 5/12 名义 5/3 拍但实际 5/2 拍；不重写来源时值。')
        elif family=='musescore':
            case(ident,score='needs-decision',manual='ok',code='UNKNOWN_TONALITY',reason='未声明 mode；测试显式指定 C 大调，产品不自动猜测。')
        else: case(ident,reason='已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。')
case('03d-Rhythm-DottedDurations-Factors',score='unsupported',code='UNSUPPORTED_MEASURE_LENGTH',reason='来源说明明确含欠拍普通小节；仅保留原始时间轴，不补齐。')
case('13e-KeySignatures-MidMeasure-Change',score='needs-decision',manual='ok',code='UNKNOWN_TONALITY',reason='四次调号均无 mode；人工指定全曲 C 大调只验证固定解释及时间/调号保存。')
case('33b-Spanners-Tie',score='needs-decision',manual='ok',code='UNKNOWN_TONALITY',reason='缺 mode；显式 C 大调后核对两个 F4 全音符及跨小节 tie。')
case('42a-MultiVoice-TwoVoicesOnStaff-Lyrics',reason='两声部独立核对；voice 1 最后整小节休止省略 type。')
case('42a-MultiVoice-TwoVoicesOnStaff-Lyrics',voice='2',reason='voice 2 第 3 小节无事件，不能拼入 voice 1 的休止。')
case('46d-PickupMeasure-ImplicitMeasures',score='unsupported',code='UNSUPPORTED_MEASURE_LENGTH',reason='真实弱起被正确解析，但后续未标 implicit 的不完整小节不在转换范围。')
case('90a-Compressed-MusicXML',reason='社区人工原始 MXL，内含 PDF；A 大调四个 C#4 四分音符。')

if __name__=='__main__':
    (ROOT/'cases.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    derived=ROOT/'derived'; derived.mkdir(exist_ok=True)
    raw=(ROOT/'originals/musescore-colour.musicxml').read_bytes()
    path='Scores/曲谱.musicxml'
    container=f'<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="{path}" media-type="application/vnd.recordare.musicxml+xml"/></rootfiles></container>'
    good=derived/'musescore-colour-repacked.mxl'
    with zipfile.ZipFile(good,'w',compression=zipfile.ZIP_STORED) as z:
        for name,data in [('META-INF/container.xml',container.encode()),(path,raw),('preview.txt',b'Artificial packaging control; original XML unchanged.')]:
            z.writestr(zipfile.ZipInfo(name,date_time=(2026,11,9,0,0,0)),data)
    b=bytearray(good.read_bytes()); old=b'<step>C</step>'; at=b.index(old)+6; b[at]=ord('D')
    bad=derived/'musescore-colour-bad-crc.mxl'; bad.write_bytes(b)
    manifest=[dict(id=p.stem,file='derived/'+p.name,kind='artificial-packaging-control',parent='musescore-colour',
                   license='CC-BY-4.0',source='https://doi.org/10.5281/zenodo.8305206',sha256=hashlib.sha256(p.read_bytes()).hexdigest(),
                   changes='ScoreBridge local ZIP wrapping with Unicode main path; not a MuseScore MXL export.'+(' First C pitch byte changed to D without updating CRC.' if p==bad else ' XML payload byte-identical.')) for p in [good,bad]]
    (ROOT/'derived-sources.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('Authored',len(rows),'selection outcomes and 2 labelled packaging controls.')
