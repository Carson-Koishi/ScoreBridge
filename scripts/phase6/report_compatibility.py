"""Inventory original bytes and summarize an ACTUAL inspection run.
Does not write expected results or musical oracles. Run after Vitest with
SCOREBRIDGE_COMPAT_INSPECT=1; no network needed.
"""
from pathlib import Path
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter

ROOT=Path(__file__).resolve().parents[2]
FIX=ROOT/'tests/fixtures/compatibility'
def read(name): return json.loads((FIX/name).read_text(encoding='utf-8'))
def unique(values): return list(dict.fromkeys(values))
sources=read('scorewriter-sources.json')+read('suite-sources.json')
cases=read('cases.json'); oracles=read('oracles.json')
observations=json.loads((ROOT/'qa-results/phase6/observations.json').read_text(encoding='utf-8'))
actual={o['id']:o for o in observations}
inventory=[]; summary=[]

for entry in sources:
    p=FIX/entry['file']; data=p.read_bytes(); archive_entries=[]
    if p.suffix=='.mxl':
        with zipfile.ZipFile(p) as z:
            archive_entries=z.namelist()
            container=ET.fromstring(z.read('META-INF/container.xml'))
            target=next(n.attrib['full-path'] for n in container.iter() if n.tag.split('}')[-1]=='rootfile')
            data=z.read(target)
    root=ET.fromstring(data)
    parts=[]
    for part in root.findall('part'):
        voices=unique(n.findtext('voice','1') for n in part.findall('.//note'))
        staff_ids=unique(n.findtext('staff','1') for n in part.findall('.//note'))
        declared=max([1]+[int(n.text) for n in part.findall('.//staves')])
        parts.append(dict(id=part.attrib.get('id'),voices=voices,observedStaves=staff_ids,declaredStaves=declared,measures=len(part.findall('measure'))))
    keys=unique('/'.join([k.findtext('fifths','nontraditional'),k.findtext('mode','unknown')]) for k in root.findall('.//attributes/key'))
    meters=[]
    for t in root.findall('.//attributes/time'):
        pairs=list(zip(t.findall('beats'),t.findall('beat-type')))
        meters.append(' + '.join(f'{b.text}/{d.text}' for b,d in pairs) or 'senza-misura')
    flags={tag:len(root.findall('.//'+tag)) for tag in ['note','rest','dot','backup','forward','chord','tie','tied','grace','time-modification','transpose','lyric','key','articulations']}
    flags['implicitMeasures']=sum(m.attrib.get('implicit')=='yes' for m in root.findall('.//measure'))
    record=dict(id=entry['id'],file=entry['file'],software=root.findall('.//software') and [n.text for n in root.findall('.//software')] or ['unknown'],
        declaredMusicXmlVersion=root.attrib.get('version','unknown'),format='MXL' if p.suffix=='.mxl' else 'XML',parts=parts,keys=keys,times=unique(meters),structures=flags,archiveEntries=archive_entries)
    inventory.append(record)
    o=actual[entry['id']]; parsed=o.get('parsed'); conversions=[]
    for c in o.get('conversions',[]):
        conversions.append(dict(selection=c['selection'],scoreStatus=c['score']['status'],scoreDiagnostics=c['score'].get('diagnostics',[]),
            manualCStatus=c['manualC']['status'],manualCDiagnostics=c['manualC'].get('diagnostics',[])))
    summary.append(dict(id=entry['id'],sha256=entry['sha256'],parseStatus=parsed['status'] if parsed else None,
        parseDiagnostics=parsed.get('diagnostics',[]) if parsed else [],importFailure=o.get('imported'),conversions=conversions))

(FIX/'inventory.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(FIX/'observed-results.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

lines=['# Phase 6 MusicXML 兼容性矩阵','',
    '日期：2026-11-09。下表来自固定输入文件与本轮实际 Parser/Conversion 执行，不是软件品牌的普遍兼容承诺。', '',
    '## 样本口径与来源','',
    '- **24 份真实制谱软件导出测试谱**：MuseScore、Dorico、Sibelius、Finale 各 6 份。是外部作者设计并在实际软件中导出的测试谱，不是本项目伪造的导出；也不是 24 首完整实际作品。',
    '- **6 份外部社区回归样例**：5 份来源软件未知，1 份明确为 Kate 手写 XML 的原始 MXL。不得归入四种制谱软件导出计数。',
    '- **2 份本地人工 MXL 包装对照**：正常/CRC 损坏各 1 份；XML 源于 MuseScore，但 ZIP 由本项目构造，不算真实 MuseScore MXL。总文件 32；外部样本 30；真实软件导出 24。',
    '- 制谱软件资料：[Rettinghaus / Querfurth / Bogdahn, 2023, MusicXML export comparison files](https://doi.org/10.5281/zenodo.8305206)，CC BY 4.0。归档原文许可、署名及 PDF；XML 未修改。',
    '- 社区资料：[W3C MusicXML test suite](https://github.com/w3c-cg/musicxmlTestSuite/tree/77c19f7e819154c70ca1a1992e80dcda8ff82fea)，MIT，固定 commit。社区维护者可能修改过 XML，因此不反推最初制谱软件。',
    '- 软件版本取 XML 内 software 声明，不保证亲自运行过该版本；版本名称与文件名冲突原样记录。例如 MuseScore KeySignature 文件名 4.1，内部版本 4.1.0。',
    '',
    '完整字段与校验值：[来源清单](../tests/fixtures/compatibility/scorewriter-sources.json)、[社区来源](../tests/fixtures/compatibility/suite-sources.json)、[原始结构清单](../tests/fixtures/compatibility/inventory.json)、[实际诊断](../tests/fixtures/compatibility/observed-results.json)。',
    '', '## 原始结构矩阵','',
    'P/S/V 是 Part 数 / 最大声明 Staff 数 / 全谱去重 Voice ID 数。未写 voice/staff 的默认 1 不表示源文件显式写了这些字段。完整拍号、调号序列见结构清单。', '',
    '| ID | 软件声明 | MusicXML | 文件 | P/S/V | 调号（fifths/mode） | 拍号 | 主要结构 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |']
for e,r in zip(sources,inventory):
    ps=r['parts']; psv=f"{len(ps)}/{max(p['declaredStaves'] for p in ps)}/{len(set(v for p in ps for v in p['voices']))}"
    compact=lambda values: ', '.join(values) if len(values)<=4 else ', '.join(values[:3])+f' … 共 {len(values)} 种（详见 JSON）'
    structures=', '.join(f'{k}:{v}' for k,v in r['structures'].items() if v and k not in ['key','articulations','lyric'])
    lines.append(f"| [{e['id']}](../tests/fixtures/compatibility/{e['file']}) | {'; '.join(r['software'])} | {r['declaredMusicXmlVersion']} | {r['format']} | {psv} | {compact(r['keys']) or '缺失'} | {compact(r['times']) or '缺失'} | {structures} |")
lines += ['', '## 解析、转换与独立核对','',
    '默认场景使用原谱调性。needs-decision 是正确保留歧义，不算失败也不算自动转换成功；手动场景明确固定全曲 C 大调。全部场景参考主音八度为 4、自然小调基准、按小节变音显示。音符层正确不表示颜色、力度、奏法、连奏线等排印已保留。', '',
    '| ID / voice | Parser | 原谱调性转换 | 手动 C 场景 | 核对与分类 | 诊断/结论 |',
    '| --- | --- | --- | --- | --- | --- |']
for c in cases:
    o=next(x for x in summary if x['id']==c['id']); cv=next((x for x in o['conversions'] if x['selection']['voiceId']==c['voice']),None)
    oracle=next((x for x in oracles if x['id']==c['id'] and x['voice']==c['voice']),None)
    evidence={'pdf-and-xml':'原始 PDF + XML 全事件核对','pdf-plus-xml-difference':'PDF/XML 存在差异，XML 独立核对','independent-xml-transcription':'仅独立 XML 核对，无独立谱面','embedded-pdf-and-xml':'原 MXL 内 PDF + XML 核对'}
    cls='支持且音符层核对一致' if oracle else '不支持且明确诊断'
    if cv and cv['scoreStatus']=='needs-decision': cls='需用户选择'+('；指定参数后核对一致' if oracle else '；选择后仍超出范围')
    if oracle: cls+='；'+evidence[oracle['evidence']]
    lines.append(f"| {c['id']} / {c['voice']} | {o['parseStatus']} | {cv['scoreStatus'] if cv else '未执行'} | {(cv['manualCStatus'] if cv else '未执行') if c['manual'] else '不作为验收场景'} | {cls} | {c['parseCode'] or c['code'] or 'ok'}；{c['reason']} |")
lines += ['', '## 人工衍生文件（不增加真实来源计数）','',
    '| 文件 | 预期与实测 | 来源/修改 |','| --- | --- | --- |',
    '| musescore-colour-repacked.mxl | 正常读取；XML 模型与原文件完全相同 | 本地 ZIP 包装，中文入口路径 |',
    '| musescore-colour-bad-crc.mxl | INVALID_MXL；拒绝后正常文件可恢复 | 在前一包修改一个 pitch 字节并保留旧 CRC；独立 JSZip 校验也失败 |',
    '', '## 尚未覆盖','',
    '- 四种软件原生导出的 MXL 包装差异：目前没有取得。原始 MXL 仅社区 90a，另有人工包装对照。',
    '- 真实完整作品、真实小调旋律、真实弱起完整曲、真实双附点旋律、多 Part/多 Staff 软件导出：本批语料不足。',
    '- 普通延音和多 Voice 的新回归来自社区样例，不宣称四种软件分别验证过。',
    '- ±7 调号在软件导出中主要以全休止小节验证，不能据此宣称各调实际旋律均验证。',
    '- 20 个显式选声部/参数场景、19 份源文件建立完整固定语义预期；其中 15 份软件导出，3 份 XML-only 社区样例和 1 份带 PDF 的社区 MXL。',
    '- 完整独立谱面与 XML 对照：14 份（13 份软件导出 + 1 份社区 MXL）；另 2 份软件导出 PDF 不完全匹配，3 份社区仅 XML 手工转录。',
    '', '详见 [真实样本报告](REAL_WORLD_TEST_REPORT.md)、[问题与处置](COMPATIBILITY_ISSUES.md)。','']
round2 = FIX/'round2/MATRIX_SECTION.md'
if round2.exists():
    lines.insert(4, '> 本页前半保留第一批32份历史口径；最新累计37份与完整旋律补充见页末第二批矩阵及 [第二批报告](PHASE6_ROUND2_REPORT.md)。\n')
    lines += ['', round2.read_text(encoding='utf-8')]
(ROOT/'docs/COMPATIBILITY_MATRIX.md').write_text('\n'.join(lines),encoding='utf-8')
print('Wrote actual-result matrix, source inventory, and observations (not test expectations).')
print('First-batch semantic oracles:',len(oracles),'scenarios;',len(set(x['id'] for x in oracles)),'files;',sum(len(m['events']) for o in oracles for m in o['measures']),'events')
print('Evidence:',dict(Counter(o['evidence'] for o in oracles)))
if round2.exists():
    additional = read('round2/oracles.json')
    combined = oracles + additional
    print('Combined semantic oracles:',len(combined),'scenarios;',len(set(x['id'] for x in combined)),'files;',sum(len(m['events']) for o in combined for m in o['measures']),'events')
