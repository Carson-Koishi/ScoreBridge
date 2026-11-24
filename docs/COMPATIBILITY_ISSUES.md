# Phase 6 兼容性问题与处置

日期：2026-11-09。判定基于固定源文件，不是软件品牌缺陷推测。原始文件、固定答案、实际结果分开保存。没有降低断言、删除失败回归或重写核心架构。

## 已修复

### C6-01：Sibelius 完整小节休止被当作普通音值不一致拒绝

- 证据：`sibelius-timesignatures.musicxml`，Sibelius 22.12.0 原生导出，CC BY 4.0。随档 PDF 的17个小节各有一个整小节休止，例如2/4的2拍、3/8的3/2拍、1/64的1/16拍。
- 根因：源 XML 用 `type=whole` 表示整小节休止图形，duration保留正确小节长度，但未写 `rest@measure=yes`。Parser仅识别显式标志，Conversion随后把它当普通四拍全休止而拒绝。社区42a声部1的末节还存在省略type的同类情况。
- 最小修改：只改 `src/core/musicxml/parseMeasure.ts` 的小节解析后归一化。必须同时满足：非implicit、起点0、所选voice在该小节仅一个事件、无附点、未显式设置measure、type缺失或whole图形与普通4拍不符、已知有效staff拍号、原始duration恰好等于拍号长度和实际小节跨度。
- 不修改duration、onset、type、divisions；仅将模型的measureRest设为true，并产生带源定位的 `INFERRED_MEASURE_REST` warning。未发明休止或给欠拍小节补时值。显式measure=no、不完整小节、没有拍号、普通错type、多事件voice都不适用。
- 前后：该Sibelius原始文件从unsupported变为ok；17个真实时值逐项与独立读谱结果一致。42a的两个voice均可各自转换，第二声部空小节仍为空，不挪用第一声部休止。
- 规范与兼容解释边界：[MusicXML rest](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/rest/) 的measure属性是可选的。本项目的保守归一化是基于上述真实导出及完整时间证据的兼容规则，不宣称规范强制所有省略属性的休止都如此解释。
- 回归：`realWorldFixes.test.ts`、固定oracle、双voice隔离及真实UI warning。修复前失败日志 `qa-results/phase6/red.log` 保留，修复后相关128项通过，全量结果见最终报告。

### C6-02：Finale 小数拍数被误报为文件无效

- 证据：`finale-timesignatures.musicxml`，Finale v25 for Mac，第6节 `<beats>3.5</beats><beat-type>8</beat-type>`；原PDF同样标为3.5/8。
- 根因：Parser把beats一律送入integer校验，导致返回invalid/INVALID_ATTRIBUTE。MusicXML的[beats内容类型为string](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/beats/)，不能把当前模型只支持整数拍数等同于文件损坏。
- 最小修改：`src/core/musicxml/parseAttributes.ts` 在整数解析前识别正十进制拍数，返回unsupported/UNSUPPORTED_BEATS，含小节定位。不增加小数拍号模型，不取整、不篡改时值。
- 回归：原始Finale文件测试先红后绿；浏览器显示明确中文原因且没有伪造简谱或导出按钮。既有非法整数/空拍号等校验保留。

## 来源文件/参考资料的差异（不修改原始输入）

| ID | 证据 | 处置 |
| --- | --- | --- |
| C6-03 | MuseScore Fermata XML有29小节，随档PDF只显示28；最后增加一全休止小节 | XML新增内容独立核算，标为参考不完全匹配；不能计入完整原始谱面验证 |
| C6-04 | MuseScore TimeSignatures XML有PDF未出现的1024/64小节；两份均有末尾2048/4 | XML增量独立核算64拍；标为参考不完全匹配，不删小节来匹配PDF |
| C6-05 | Dorico TimeSignatures末节5/12，duration/divisions=10/4；按拍号应为5/3 | 完整文件UNSUPPORTED_MEASURE_LENGTH，保留源时间轴。此为来源内部语义不一致，不推断是Dorico所有版本的缺陷 |

## 正确拒绝/需要用户选择，并非已修复的转换成功

- `UNKNOWN_TONALITY`：多份MuseScore及社区文件缺mode。调号不是调式的充分证据。显式固定C大调场景另测，不暗自补mode。
- `UNSUPPORTED_KEY`：MuseScore/Dorico调号样本包含非传统、微分音或八度限定调号。完整文件明确拒绝，未裁切成“通过样本”。
- `UNSUPPORTED_NOTATED_DURATION`：四种RestPositions均含128分休止；当前范围为whole–64th。原谱未损坏，但不在声明范围。
- `UNSUPPORTED_TIE`：MuseScore Articulation含let-ring；不当作普通tie。
- `UNSUPPORTED_MEASURE_LENGTH`：03d、46d社区样例含未标implicit的不完整普通小节。46d初始弱起正确保留，但不能把后续欠拍忽略后称整曲支持。
- 非音符排印如奏法、力度、连奏线等仍以 `IGNORED_NOTATION` 提示。简谱音符层通过不表示还原这些信息或演奏顺序。
- Parser仍先解析整份文件；其他未选声部若有grace、transpose等解析层不支持结构，可能阻断整份文件。只有已成功建立ScoreDocument后的voice选择才隔离转换。没有擅自重写架构实现局部解析。

## 未解决/尚未验证

1. 本批文件没有充分的真实完整作品；真实小调、完整弱起曲、双附点旋律、复杂转调旋律、不同软件原生MXL尚未充分验证。
2. 24个软件样本均为1 Part / 1 Staff / 1 Voice；多voice来自社区42a，多Part/Staff仍主要是既有人工单元测试覆盖。
3. 2份PDF与XML内容不同，3份社区文件缺独立谱面；不能把XML转录升级为独立谱面逐音核对。
4. 没有第二位人工审谱者复核，来源覆盖有限，不给出“所有真实文件100%准确”结论。
5. 既有OSMD大chunk警告、真实移动设备/打印等Phase5限制不在本阶段扩展处理。

本轮在固定oracle覆盖的334个事件中，修复后未发现音高、时值、八度或延音连接不一致。这个结论仅针对本批已列出的参数场景，不能推广到未核对作品。

## 第二批续验（2026-11-09）

上述334事件和未覆盖列表是第一批历史结论。第二批新增371事件核对，累计705；已补入完整弱起、实际跨节tie、显式minor与完整旋律，并获得一个Finale来源的官方MXL。核心代码没有新修改。

- **C6-06，正确拒绝**：Dodoitsu第9、20、21节有同voice和弦，末节24未标implicit且只有3拍。Parser保留和弦起点并给欠拍warning，转换明确UNSUPPORTED_POLYPHONY。全曲不在当前单旋律支持范围，不删去和弦成员。
- **E6-R2-01，测试转录勘误**：首次固定答案遗漏Suiryo-Bushi第34→35节D5 tie。原始PDF放大图及原XML两种tie标记均证实应为6条；有依据补齐预期，保留旧预期和失败日志，不算产品Bug修复。
- **E6-R2-02，测试定位勘误**：新增Dodoitsu浏览器测试exact文本未含UI的级别/小节定位前后缀。实际页面诊断正确；改为限定诊断listitem，同时断言完整原因、无法转换与第9节定位，无简谱/导出断言保留。
- **调式不擅自推断**：两份日本旋律minor测试只验证XML明确mode下的转换，不凭末音或民族旋律风格重判主音，不代表西方和声/旋律小调已充分验证。
- **MXL出处边界**：官方Echigo-Jishi原包未由本项目重打包，但来源页说明导出后可能手工编辑；各软件未经编辑的原生包差异仍缺证据。

完整处置和最新测试见[第二批报告](PHASE6_ROUND2_REPORT.md)，逐音与勘误证据见[第二批核对记录](../tests/fixtures/compatibility/round2/REVIEW_NOTES.md)。
