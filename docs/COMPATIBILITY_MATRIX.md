# Phase 6 MusicXML 兼容性矩阵

> 2026-11-10 Phase 7：产品新增限定连音组支持，但本页真实来源样本数量不增加；新连音用例是人工构造的自动化测试，详见 [Phase 7](PHASE7_TUPLETS.md)，不得视为厂商真实连音兼容性证据。

日期：2026-11-09。下表来自固定输入文件与本轮实际 Parser/Conversion 执行，不是软件品牌的普遍兼容承诺。

> 本页前半保留第一批32份历史口径；最新累计37份与完整旋律补充见页末第二批矩阵及 [第二批报告](PHASE6_ROUND2_REPORT.md)。

## 样本口径与来源

- **24 份真实制谱软件导出测试谱**：MuseScore、Dorico、Sibelius、Finale 各 6 份。是外部作者设计并在实际软件中导出的测试谱，不是本项目伪造的导出；也不是 24 首完整实际作品。
- **6 份外部社区回归样例**：5 份来源软件未知，1 份明确为 Kate 手写 XML 的原始 MXL。不得归入四种制谱软件导出计数。
- **2 份本地人工 MXL 包装对照**：正常/CRC 损坏各 1 份；XML 源于 MuseScore，但 ZIP 由本项目构造，不算真实 MuseScore MXL。总文件 32；外部样本 30；真实软件导出 24。
- 制谱软件资料：[Rettinghaus / Querfurth / Bogdahn, 2023, MusicXML export comparison files](https://doi.org/10.5281/zenodo.8305206)，CC BY 4.0。归档原文许可、署名及 PDF；XML 未修改。
- 社区资料：[W3C MusicXML test suite](https://github.com/w3c-cg/musicxmlTestSuite/tree/77c19f7e819154c70ca1a1992e80dcda8ff82fea)，MIT，固定 commit。社区维护者可能修改过 XML，因此不反推最初制谱软件。
- 软件版本取 XML 内 software 声明，不保证亲自运行过该版本；版本名称与文件名冲突原样记录。例如 MuseScore KeySignature 文件名 4.1，内部版本 4.1.0。

完整字段与校验值：[来源清单](../tests/fixtures/compatibility/scorewriter-sources.json)、[社区来源](../tests/fixtures/compatibility/suite-sources.json)、[原始结构清单](../tests/fixtures/compatibility/inventory.json)、[实际诊断](../tests/fixtures/compatibility/observed-results.json)。

## 原始结构矩阵

P/S/V 是 Part 数 / 最大声明 Staff 数 / 全谱去重 Voice ID 数。未写 voice/staff 的默认 1 不表示源文件显式写了这些字段。完整拍号、调号序列见结构清单。

| ID | 软件声明 | MusicXML | 文件 | P/S/V | 调号（fifths/mode） | 拍号 | 主要结构 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [musescore-colour](../tests/fixtures/compatibility/originals/musescore-colour.musicxml) | MuseScore 4.1.1 | 4.0 | XML | 1/1/1 | 0/unknown | 4/4 | note:14, rest:12, dot:1 |
| [musescore-fermata](../tests/fixtures/compatibility/originals/musescore-fermata.musicxml) | MuseScore 4.1.1 | 4.0 | XML | 1/1/1 | 0/unknown | 4/4 | note:29, rest:15 |
| [musescore-keysignature](../tests/fixtures/compatibility/originals/musescore-keysignature.musicxml) | MuseScore 4.1.0 | 4.0 | XML | 1/1/1 | 1/unknown, 2/unknown, 3/unknown … 共 16 种（详见 JSON） | 4/4 | note:16, rest:16 |
| [musescore-restpositions](../tests/fixtures/compatibility/originals/musescore-restpositions.musicxml) | MuseScore 4.1.1 | 4.0 | XML | 1/1/1 | 0/unknown | 4/4, 4/2 | note:30, rest:30, dot:14 |
| [musescore-timesignatures](../tests/fixtures/compatibility/originals/musescore-timesignatures.musicxml) | MuseScore 4.1.1 | 4.0 | XML | 1/1/1 | 0/unknown | 2/4, 3/4, 4/4 … 共 19 种（详见 JSON） | note:23, rest:23 |
| [musescore-articulation](../tests/fixtures/compatibility/originals/musescore-articulation.musicxml) | MuseScore 4.1.1 | 4.0 | XML | 1/1/1 | 0/unknown | 4/4 | note:72, tied:2 |
| [dorico-colour](../tests/fixtures/compatibility/originals/dorico-colour.xml) | Dorico 4.3.30.1132 | 3.1 | XML | 1/1/1 | 0/major | 4/4 | note:13, rest:11, dot:1 |
| [dorico-fermata](../tests/fixtures/compatibility/originals/dorico-fermata.xml) | Dorico 4.3.30.1132 | 3.1 | XML | 1/1/1 | 0/major | 4/4 | note:32, rest:16 |
| [dorico-keysignature](../tests/fixtures/compatibility/originals/dorico-keysignature.xml) | Dorico 4.3.30.1132 | 3.1 | XML | 1/1/1 | 1/major, 2/major, 3/major … 共 15 种（详见 JSON） | 4/4 | note:23, rest:23 |
| [dorico-restpositions](../tests/fixtures/compatibility/originals/dorico-restpositions.xml) | Dorico 4.3.30.1132 | 3.1 | XML | 1/1/1 | 0/major | 4/4, 4/2 | note:30, rest:30, dot:14 |
| [dorico-timesignatures](../tests/fixtures/compatibility/originals/dorico-timesignatures.xml) | Dorico 4.3.20.1130 | 3.1 | XML | 1/1/1 | 0/major | 4/4, 4/8, 4/16 … 共 22 种（详见 JSON） | note:31, rest:31 |
| [dorico-articulation](../tests/fixtures/compatibility/originals/dorico-articulation.xml) | Dorico 4.3.20.1130 | 3.1 | XML | 1/1/1 | 0/major | 5/4, 4/4 | note:48 |
| [sibelius-colour](../tests/fixtures/compatibility/originals/sibelius-colour.musicxml) | Sibelius 22.12.0; Direct export, not from Dolet | 3.0 | XML | 1/1/1 | 0/major | 4/4 | note:14, rest:12, dot:1 |
| [sibelius-fermata](../tests/fixtures/compatibility/originals/sibelius-fermata.musicxml) | Sibelius 22.12.0; Direct export, not from Dolet | 3.0 | XML | 1/1/1 | 0/major | 4/4 | note:18, rest:10 |
| [sibelius-keysignature](../tests/fixtures/compatibility/originals/sibelius-keysignature.musicxml) | Sibelius 22.12.0; Direct export, not from Dolet | 3.0 | XML | 1/1/1 | 1/major, 2/major, 3/major … 共 14 种（详见 JSON） | 4/4 | note:14, rest:14 |
| [sibelius-restpositions](../tests/fixtures/compatibility/originals/sibelius-restpositions.musicxml) | Sibelius 22.12.0; Direct export, not from Dolet | 3.0 | XML | 1/1/1 | 0/major | 4/4, 4/2 | note:30, rest:30, dot:14 |
| [sibelius-timesignatures](../tests/fixtures/compatibility/originals/sibelius-timesignatures.musicxml) | Sibelius 22.12.0; Direct export, not from Dolet | 3.0 | XML | 1/1/1 | 0/major | 2/4, 2/2, 3/2 … 共 15 种（详见 JSON） | note:17, rest:17 |
| [sibelius-articulation](../tests/fixtures/compatibility/originals/sibelius-articulation.musicxml) | Sibelius 22.12.0; Direct export, not from Dolet | 3.0 | XML | 1/1/1 | 0/major | 4/4 | note:43, rest:2 |
| [finale-colour](../tests/fixtures/compatibility/originals/finale-colour.musicxml) | Finale v25 for Mac | 3.1 | XML | 1/1/1 | 0/major | 4/4 | note:8 |
| [finale-fermata](../tests/fixtures/compatibility/originals/finale-fermata.musicxml) | Finale v25 for Mac | 3.1 | XML | 1/1/1 | 0/major | 4/4 | note:2 |
| [finale-keysignature](../tests/fixtures/compatibility/originals/finale-keysignature.musicxml) | Finale v25 for Mac | 3.1 | XML | 1/1/1 | 1/major, 2/major, 3/major … 共 14 种（详见 JSON） | 4/4 | note:15, rest:15 |
| [finale-restpositions](../tests/fixtures/compatibility/originals/finale-restpositions.musicxml) | Finale v25 for Mac | 3.1 | XML | 1/1/1 | 0/major | 4/4, 4/2 | note:30, rest:30, dot:14 |
| [finale-timesignatures](../tests/fixtures/compatibility/originals/finale-timesignatures.musicxml) | Finale v25 for Mac | 3.1 | XML | 1/1/1 | 0/major | 4/4, 100/4, 1/32 … 共 7 种（详见 JSON） | note:8, rest:8 |
| [finale-articulation](../tests/fixtures/compatibility/originals/finale-articulation.musicxml) | Finale v25 for Mac | 3.1 | XML | 1/1/1 | 0/major | 4/4 | note:19, rest:1 |
| [03d-Rhythm-DottedDurations-Factors](../tests/fixtures/compatibility/originals/03d-Rhythm-DottedDurations-Factors.musicxml) | unknown | 4.0 | XML | 1/1/1 | 缺失 | 1/8, 2/8, 3/4 … 共 9 种（详见 JSON） | note:19, rest:8, dot:3 |
| [13e-KeySignatures-MidMeasure-Change](../tests/fixtures/compatibility/originals/13e-KeySignatures-MidMeasure-Change.musicxml) | unknown | unknown | XML | 1/1/1 | 2/unknown, -2/unknown, 0/unknown, 7/unknown | 4/4 | note:4 |
| [33b-Spanners-Tie](../tests/fixtures/compatibility/originals/33b-Spanners-Tie.musicxml) | unknown | 4.0 | XML | 1/1/1 | 0/unknown | 4/4 | note:2, tie:2, tied:2 |
| [42a-MultiVoice-TwoVoicesOnStaff-Lyrics](../tests/fixtures/compatibility/originals/42a-MultiVoice-TwoVoicesOnStaff-Lyrics.musicxml) | unknown | 4.0 | XML | 1/1/2 | 0/major | 4/4 | note:15, rest:3, dot:2, backup:2 |
| [46d-PickupMeasure-ImplicitMeasures](../tests/fixtures/compatibility/originals/46d-PickupMeasure-ImplicitMeasures.musicxml) | unknown | 4.0 | XML | 1/1/1 | 0/major | 4/4 | note:9, rest:1, implicitMeasures:2 |
| [90a-Compressed-MusicXML](../tests/fixtures/compatibility/originals/90a-Compressed-MusicXML.mxl) | Hand-crafted MusicXML file (Kate on KDE) | 2.0 | MXL | 1/1/1 | 3/major | 2/2 | note:4 |

## 解析、转换与独立核对

默认场景使用原谱调性。needs-decision 是正确保留歧义，不算失败也不算自动转换成功；手动场景明确固定全曲 C 大调。全部场景参考主音八度为 4、自然小调基准、按小节变音显示。音符层正确不表示颜色、力度、奏法、连奏线等排印已保留。

| ID / voice | Parser | 原谱调性转换 | 手动 C 场景 | 核对与分类 | 诊断/结论 |
| --- | --- | --- | --- | --- | --- |
| musescore-colour / 1 | ok | needs-decision | ok | 需用户选择；指定参数后核对一致；原始 PDF + XML 全事件核对 | UNKNOWN_TONALITY；未声明 mode；测试显式指定 C 大调，产品不自动猜测。 |
| musescore-fermata / 1 | ok | needs-decision | ok | 需用户选择；指定参数后核对一致；PDF/XML 存在差异，XML 独立核对 | UNKNOWN_TONALITY；未声明 mode；测试显式指定 C 大调，产品不自动猜测。 |
| musescore-keysignature / 1 | unsupported | 未执行 | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_KEY；包含非传统/微分音调号，完整文件拒绝；不截取前半部伪称通过。 |
| musescore-restpositions / 1 | ok | needs-decision | unsupported | 需用户选择；选择后仍超出范围 | UNKNOWN_TONALITY；先缺调式；显式选择 C 大调后仍因 128 分休止超出范围拒绝。 |
| musescore-timesignatures / 1 | ok | needs-decision | ok | 需用户选择；指定参数后核对一致；PDF/XML 存在差异，XML 独立核对 | UNKNOWN_TONALITY；未声明 mode；测试显式指定 C 大调，产品不自动猜测。 |
| musescore-articulation / 1 | unsupported | 未执行 | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_TIE；包含 let-ring 图形延音，不是已支持的普通 start/stop 延音。 |
| dorico-colour / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| dorico-fermata / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| dorico-keysignature / 1 | unsupported | 未执行 | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_KEY；包含非传统/微分音调号，完整文件拒绝；不截取前半部伪称通过。 |
| dorico-restpositions / 1 | ok | unsupported | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_NOTATED_DURATION；含 128 分休止，超出 whole–64th 范围。 |
| dorico-timesignatures / 1 | ok | unsupported | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_MEASURE_LENGTH；末小节 5/12 名义 5/3 拍但实际 5/2 拍；不重写来源时值。 |
| dorico-articulation / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| sibelius-colour / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| sibelius-fermata / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| sibelius-keysignature / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| sibelius-restpositions / 1 | ok | unsupported | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_NOTATED_DURATION；含 128 分休止，超出 whole–64th 范围。 |
| sibelius-timesignatures / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| sibelius-articulation / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| finale-colour / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| finale-fermata / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| finale-keysignature / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| finale-restpositions / 1 | ok | unsupported | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_NOTATED_DURATION；含 128 分休止，超出 whole–64th 范围。 |
| finale-timesignatures / 1 | unsupported | 未执行 | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_BEATS；第 6 小节 3.5/8；不取整，不声明文件损坏。 |
| finale-articulation / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原始 PDF + XML 全事件核对 | ok；已核对所选 P1/voice 1 的音符/休止语义；未保留排印记号另有 warning。 |
| 03d-Rhythm-DottedDurations-Factors / 1 | ok | unsupported | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_MEASURE_LENGTH；来源说明明确含欠拍普通小节；仅保留原始时间轴，不补齐。 |
| 13e-KeySignatures-MidMeasure-Change / 1 | ok | needs-decision | ok | 需用户选择；指定参数后核对一致；仅独立 XML 核对，无独立谱面 | UNKNOWN_TONALITY；四次调号均无 mode；人工指定全曲 C 大调只验证固定解释及时间/调号保存。 |
| 33b-Spanners-Tie / 1 | ok | needs-decision | ok | 需用户选择；指定参数后核对一致；仅独立 XML 核对，无独立谱面 | UNKNOWN_TONALITY；缺 mode；显式 C 大调后核对两个 F4 全音符及跨小节 tie。 |
| 42a-MultiVoice-TwoVoicesOnStaff-Lyrics / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；仅独立 XML 核对，无独立谱面 | ok；两声部独立核对；voice 1 最后整小节休止省略 type。 |
| 42a-MultiVoice-TwoVoicesOnStaff-Lyrics / 2 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；仅独立 XML 核对，无独立谱面 | ok；voice 2 第 3 小节无事件，不能拼入 voice 1 的休止。 |
| 46d-PickupMeasure-ImplicitMeasures / 1 | ok | unsupported | 不作为验收场景 | 不支持且明确诊断 | UNSUPPORTED_MEASURE_LENGTH；真实弱起被正确解析，但后续未标 implicit 的不完整小节不在转换范围。 |
| 90a-Compressed-MusicXML / 1 | ok | ok | 不作为验收场景 | 支持且音符层核对一致；原 MXL 内 PDF + XML 核对 | ok；社区人工原始 MXL，内含 PDF；A 大调四个 C#4 四分音符。 |

## 人工衍生文件（不增加真实来源计数）

| 文件 | 预期与实测 | 来源/修改 |
| --- | --- | --- |
| musescore-colour-repacked.mxl | 正常读取；XML 模型与原文件完全相同 | 本地 ZIP 包装，中文入口路径 |
| musescore-colour-bad-crc.mxl | INVALID_MXL；拒绝后正常文件可恢复 | 在前一包修改一个 pitch 字节并保留旧 CRC；独立 JSZip 校验也失败 |

## 尚未覆盖

- 四种软件原生导出的 MXL 包装差异：目前没有取得。原始 MXL 仅社区 90a，另有人工包装对照。
- 真实完整作品、真实小调旋律、真实弱起完整曲、真实双附点旋律、多 Part/多 Staff 软件导出：本批语料不足。
- 普通延音和多 Voice 的新回归来自社区样例，不宣称四种软件分别验证过。
- ±7 调号在软件导出中主要以全休止小节验证，不能据此宣称各调实际旋律均验证。
- 20 个显式选声部/参数场景、19 份源文件建立完整固定语义预期；其中 15 份软件导出，3 份 XML-only 社区样例和 1 份带 PDF 的社区 MXL。
- 完整独立谱面与 XML 对照：14 份（13 份软件导出 + 1 份社区 MXL）；另 2 份软件导出 PDF 不完全匹配，3 份社区仅 XML 手工转录。

详见 [真实样本报告](REAL_WORLD_TEST_REPORT.md)、[问题与处置](COMPATIBILITY_ISSUES.md)。


## 第二批补充：完整旋律（2026-11-09）

**累计37份文件：35外部、2人工；真实软件来源29份，其中Finale 11，其他三种各6。** 上面的32份和未覆盖描述是第一批历史记录。本批补齐4份完整旋律、显式minor参数、完整弱起/延音，以及1份外部Finale来源MXL。逐份SHA-256/授权见[第二批清单](../tests/fixtures/compatibility/round2/sources.json)，核对见[第二批报告](PHASE6_ROUND2_REPORT.md)。

| 文件 | 软件声明 | MusicXML / 格式 | P/S/V | 调号/拍号 | 主要结构 | 范围及Parser/Conversion实测 |
| --- | --- | --- | --- | --- | --- | --- |
| Echigo-Jishi | Finale v27.0 for Mac；官方可能上游手工编辑 | 4.0 / MXL | 1/1/1 | 0 major / 2/4 | 47节169事件，升F、休止、附点、16/32分 | 支持，ok / ok；原PDF+XML全事件一致 |
| ZMS02-Takai-Yama | Finale 2005 for Windows + Dolet Light 2005 | DTD 1.0，root无version / XML | 1/1/1 | 0 minor / 2/4 | 17节46事件，低八度、单附点、休止 | 支持源文件A自然小调参数，ok / ok；全事件一致 |
| NGS04-Sakura-Koto | 同上 | DTD 1.0，root无version / XML | 1/1/1 | -1 minor / 4/4 | 14节51事件，Bb、二分音值、八度 | 支持源文件D自然小调参数，ok / ok；全事件一致 |
| JPM009-Suiryo-Bushi | 同上 | DTD 1.0，root无version / XML | 1/1/1 | 0 major / 2/4 | 40节105事件，1拍implicit弱起，6条跨节tie | 支持，ok / ok；全事件一致 |
| JPM093-Dodoitsu | 同上 | DTD 1.0，root无version / XML | 1/1/1 | 0 major / 4/4 | 25节127事件，弱起，同voice和弦，末节欠拍 | 超出单旋律范围，ok / unsupported；UNSUPPORTED_POLYPHONY，另保留MEASURE_LENGTH_MISMATCH |

所有新增文件由Tom Potter明确捐赠为公版，保留原作者PDF/XML署名；没有修改下载字节。四份支持文件另有IGNORED_NOTATION提示：全事件音符转换正确不代表力度、歌词、slur等排印全部保留。民族曲调调式不由本程序重判。

累计固定语义预期23份文件、24场景、705事件；完整原谱与XML核对18份，另2份PDF/XML差异、3份XML-only。默认场景19 ok、6 needs-decision、11 unsupported；不把拒绝记作成功转换。四种软件各自未经编辑的原生MXL、多Part/Staff、双附点和中途转调等余项仍未完全覆盖。
