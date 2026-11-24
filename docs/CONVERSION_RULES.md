# MusicXML → 简谱转换规则

状态：2026-11-07，纯 Conversion Engine 已实现本文音高公式及显式可选策略，接口/子集见 [CONVERSION_ENGINE.md](CONVERSION_ENGINE.md)。基础 SVG 和编辑器已实现，范围见 [EDITOR.md](EDITOR.md)。Q1–Q4 未被自动批准为产品默认；当前界面要求用户确认可见的参数后启用转换。长休止拆片及出版级排印仍未实现。

## 1. 不可破坏的事实

### R01：音高与记谱拼写

保存 `step`（C…B）、`alter`（半音变化）和 `octave`。中央 C 为 C4；当前转换支持整数 alter 及目标偏移 -2…2，包含重升/重降。音高的 `<alter>` 与谱面展示的 `<accidental>` 不同；不能拿后者代替前者。没有 alter 时按自然音处理，不从调号或前一个音符补加升降号。[MusicXML pitch](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/pitch/)、[官方音高教程](https://www.w3.org/2021/06/musicxml40/tutorial/midi-compatible-part/)、[accidental](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/accidental/)

例如 G 大调的 F♯ 必须在音符 pitch 中记录 `F, alter=1`，即使没有 accidental。G 大调中 `F, alter=0` 是 F 自然音。原谱可见的还原号不直接等于目标简谱一定需要还原号。

保留 C♯ 与 D♭ 的区别，不因为二者同音就统一成一种拼写。用以下数值辅助断言，不把 MIDI 数值当唯一模型：

`pitchNumber = 12 × (octave + 1) + naturalSemitone(step) + alter`

`naturalSemitone = {C:0, D:2, E:4, F:5, G:7, A:9, B:11}`。

### R02：时值与书写时值

以四分音符为 1，`durationQ = duration / divisions`，使用约分后的有理数，不用浮点误差容忍来掩盖时值错误。divisions 是每个四分音符的单位数，后续小节继承已有值。[divisions](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/divisions/)、[duration](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/duration/)

保留 `type`、`dot` 数量及原始 duration。当前支持 whole 至 64th、0–2 个附点，要求普通音符/休止的 type 与 duration/divisions 一致；不一致报 `UNSUPPORTED_NOTATED_DURATION`，不擅自重写。全小节休止可省略 type 或以 whole 图形表示实际小节长度，必须覆盖全小节。Phase 6 增加保守兼容：源文件省略 rest@measure 时，非弱起、该 voice 唯一休止、起点 0、无附点、已知 staff 拍号、duration 恰好覆盖名义与实际小节，且 type 缺失或为非普通四拍的 whole 图形，才识别为整小节休止并产生 INFERRED_MEASURE_REST 提示。显式 measure=no 不覆盖，原始时值不修改。这是当前子集的限制，并不意味着所有不一致的 MusicXML 都非法。grace 尚未支持；Phase 7 对 time-modification 增加限定支持，详见下方 R07，不套用普通音符的时值等式。

4/4 完整小节跨度应为 4；一般公式为 `beats × 4 / beatType`。显式 implicit 弱起保留实际时长，不填补；普通有拍号小节跨度不符则阻断转换。voice 选择后保留原时间位置和空隙，不将多个 voice 时值求和。休止占用时间，不能删除。

### R03：调号不是充分的调性推断

fifths 与 mode 分开保存。C 大调 = `(0, major)`，G 大调 = `(1, major)`，A 小调 = `(0, minor)`。仅知道 0 个升降号不能区分 C 大调与 A 小调；mode 在 MusicXML 中可省略，因此缺失时要求用户选择调式/主音，不默认大调或根据首尾音猜测。[key](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/key/)

缺少有效 key 时同样需要选择；中途未重写 attributes 表示继承，不表示调号被清空。当前按事件有效 staff 的 key 转换，支持 Parser 已保留的调性变化，每个目标事件带 tonality；不按首个调处理全曲。手动模式明确对全曲采用固定解释，不改变实际音高。

### R04：主音首调，保留实际音高

用户已确定：`1=当前主音`，大调和小调一致。不能把 A 小调悄悄改成 `6=A`。

数字级数由字母间的七声音阶距离确定，半音偏移独立保存。设 C…B 的字母索引为 0…6，`d = 7 × octave + letterIndex(step)`；给定基准主音的 `d0`，

- `degree = mod(d - d0, 7) + 1`，mod 必须返回非负数；
- `octaveShift = floor((d - d0) / 7)`；
- `alteration = actualPitch - expectedPitch(degree, octaveShift, tonic, policy)`。

不能仅用半音查表，否则 C♯/D♭ 会被混同；也不能用 `音符 octave - 主音 octave` 计算八度点，否则跨 B→C 时会错误分组。升降号不会改变字母级数；例如 B♯ 仍属 B 的字母位置。

大调音阶基准半音序列为 `[0,2,4,5,7,9,11]`。C 大调 C4…C5 的数字为 `1 2 3 4 5 6 7 1`；G 大调 G4…G5（含 F♯5）也为此序列。这些数字已确定，八度点的默认参考待 Q2 确认。

### R05：节奏显示语义

| type / dot | durationQ | 建议的基础简谱部件 |
| --- | --- | --- |
| whole | 4 | 数字 + 3 个增时线 |
| half | 2 | 数字 + 1 个增时线 |
| quarter | 1 | 数字 |
| eighth | 1/2 | 1 层减时线 |
| 16th | 1/4 | 2 层减时线 |
| quarter + 单附点 | 3/2 | 数字右侧附点 |

八度点在数字上下，附点在数字右侧，两者不能共用字段。休止的数字为 0。历史提案中的二分休止 `0 0`、全小节休止 `0 0 0 0` 尚未批准，当前模型不实施休止拆片，只保留一个源休止及精确时值。短休止保留减时线层数。连写减时线按拍分组及 6/8 分组属于后续布局验收。

基础音值增时线和附点分别存储，现已由 SVG 绘制；当前引擎已支持单/双附点、同小节/跨小节延音连接。延音连接、音值增时线和 slur 连奏线是三种不同信息；slur 尚未转换。具体延音连续性和变音作用范围规则见 CONVERSION_ENGINE.md。

### R06：诚实的降级

2026-11-06 更新：以下是后续简谱转换层的初始范围，不能再作为 Parser 的拒绝列表。当前 Parser 已支持多个 part/voice/staff、backup、forward、chord、key/clef 时间变化和微分音音高保存；详见 [MUSICXML_PARSER.md](MUSICXML_PARSER.md)。支持解析不等于已实现相应简谱转换。

当前显式选择 part + voice 后转换，保留跨 staff 属性和 backup/forward 已定位的时间；所选 voice 的 chord/重叠事件阻断。支持普通 tie/tied、事件调号和小节间拍号变化。transpose、unpitched、微分音、grace、范围外 time-modification、条件延音及图形延音特殊类型仍不支持。repeat/ending 不展开，调用方必须保留 Parser 的忽略诊断；不声称已还原演奏顺序。歌词、力度、连奏线与装饰记号尚未绘制。即使 OSMD 能显示，也不代表本引擎能转换。

## 2. 必须由用户确认的显示/交互约定

这些是实际歧义，不由 MusicXML 格式规范决定。当前没有把下列推荐写成已批准默认值；相关测试必须显式传 policy，不能靠隐含默认通过。

| ID | 问题与可选项 | 推荐提案（未批准） | 影响与封锁点 |
| --- | --- | --- | --- |
| Q1 | A 小调以 A 为 1：按自然小调基准记 `1 2 3 4 5 6 7`，还是按大调基准记 `1 2 ♭3 4 5 ♭6 ♭7`？ | 自然小调基准，谱头同时写 `1=A · 自然小调`；不采用 6=A | 决定 minor 的 expectedPitch、半音偏移及对外“标准简谱”说明；未确认不能完成小调渲染验收 |
| Q2 | 哪个主音八度没有高低音点？随旋律自动选，还是固定参考并可手动调整？ | 明确选择参考主音，初值为所选主音的 MusicXML octave=4，如 C4/G4/A4；界面显示并允许整八度调整 | 决定八度点；这是软件约定，非通用规范。未确认不能静默设置默认 |
| Q3 | 临时变音逐音显式标记，还是按小节内作用范围省略重复，并需要还原号？ | 优先小节内作用范围；键为 degree + octaveShift，小节线重置；回归当前基准时显示 ♮；不保留纯提醒性符号。同时审核 R05 的休止/减时线策略 | 需要状态机及取消/重复/跨小节回归测试；不能直接复制原谱 accidental |
| Q4 | 手动选择主音是否改变音符实际音高？ | 只更换简谱解释（主音、调式、基准八度），不转调；真正移调是将来另一项操作 | UI 文案、状态模型及不变性测试；未确认前只提供显式参数化测试，不固定交互默认 |

Q1 若选择自然小调基准，则音阶半音序列为 `[0,2,3,5,7,8,10]`；G♯ 在 A 小调是升 7。若选择大调基准，则自然 G 是降 7、G♯ 是未变的 7。这两套预期不可混用。和声/旋律小调自动识别不在 Phase 1；保存实际变音，不能凭名称改音。

Q3 若采用推荐的状态机：C 大调同小节 `F♯ F♯ F♮` 的语义偏移为 `+1,+1,0`，显示为 `♯4 4 ♮4`；次小节的 F 自然音显示 4。若采用逐音显式方案，显示为 `♯4 ♯4 4`，必须明确说明没有沿用前一音的升号。源音符的 alteration 始终独立保留，不受显示省略影响。

## 3. 样例的确定结果与条件结果

- C 大调：C4 D4 E4 F4 | G4 A4 B4 C5 → 级数 `1 2 3 4 | 5 6 7 1`，偏移全 0。
- G 大调：G4 A4 B4 C5 | D5 E5 F♯5 G5 → 相同级数，偏移全 0。F♯ 不应再显示为升 7。
- A 小调：A4 B4 C5 D5 | E5 F5 G5 A5 → 级数 `1 2 3 4 | 5 6 7 1` 已定；偏移按 Q1 分别为全 0 或 `0,0,-1,0,0,-1,-1,0`。
- C 大调变音：C♯4 D♭4 C4 F♯4 | F♯4 F4 B♭4 B4 → 级数 `1,2,1,4 | 4,4,7,7`，偏移 `+1,-1,0,+1 | +1,0,-1,0`。显示符号按 Q3；第二小节首 F♯ 必须重新标记。
- 基本节奏：四个完整 4/4 小节，包含全音符、二分音符/休止、四分/八分/十六分、附点四分。精确序列见 TEST_CASES 和 expected.json。

固定输入和人工语义预期可以立即检验。条件性的像素截图、变音符号省略、默认八度点必须在 Q1–Q4 确认后冻结，不能把选择一套规则的截图当作规则正确性的证据。


## 4. Phase 6 验证边界（2026-11-09）

- **已有真实软件导出证据**：MuseScore 4.1.x、Dorico 4.3.x、Sibelius 22.12、Finale v25 的本批限定测试谱；完整来源/版本和逐文件结论见 [兼容性矩阵](COMPATIBILITY_MATRIX.md)。不代表所有版本、所有作品。
- **已独立核对的支持子集**：固定参数场景下的单音、C大调音阶、C5→C#5、4/4及混合整小节休止、基础附点和短休止、音符八度与节奏、传统调号元数据。软件±7调号样例主要为休止，不能证明各调旋律均有真实来源验证。
- **部分支持/需选择**：缺mode须用户选主音/调式，手动解释固定全曲；没有自动补大调。Parser可保存多voice，但先解析整份文件，未选部分的解析层不支持结构仍可能阻断整份。
- **明确不支持**：128分及更短的普通音值、小数拍数（如3.5/8，UNSUPPORTED_BEATS）、非传统调号、let-ring、grace、time-modification、移调乐器等。三连音与双附点不是同一规则，不能混称“复杂节奏已支持”。
- **仅有人工/社区自动化覆盖或尚未真实验证**：完整小调作品、完整弱起曲、双附点旋律、旋律中转调、多Part/Staff厂商导出、各软件原生MXL。普通tie与多voice本批新增证据来自社区，不能冒充四种软件分别验收。
- 19份源文件有固定独立语义预期；其中14份完整原始谱面核对，2份PDF/XML不完全匹配，3份仅独立XML转录。详细口径见 [真实样本报告](REAL_WORLD_TEST_REPORT.md)。

本轮没有改变 Q1–Q4 的用户选择要求，也没有把谱面缺失的调式猜成大调。

## 5. Phase 6 第二批覆盖增量（2026-11-09）

本节更新上一节当时的证据缺口，不修改转换规则。已加入4份完整单旋律转录的原PDF+XML逐事件核对，共371事件：Echigo-Jishi、Takai-Yama、Sakura-Koto、Suiryo-Bushi。累计705事件固定预期一致。

- **新增真实证据**：Finale 2005/Dolet与v27来源文件，MusicXML 1.0 DTD（无root版本属性）及4.0；完整1拍弱起、6条跨小节tie、附点16分与32分、明确minor时的级数/八度/Bb基准音、同节重复临时升号省略。
- **调式边界**：Takai-Yama及Sakura-Koto的XML明确声明minor，分别按A/D自然小调参数测试。原始谱面证明音高与节奏，不能仅凭调号确定民族曲调的西方调式；本轮不改变source mode，也不宣称已经验证西方和声/旋律小调作品。
- **真实拒绝证据**：Dodoitsu同voice的C4/E4和弦保留相同起点，转换UNSUPPORTED_POLYPHONY；未将和弦顶音抽出冒充单旋律。末节欠拍仍诊断。
- **仍未充分覆盖**：其他三种软件完整作品、多Part/Staff真实旋律选择、双附点及中途转调完整曲、四种软件各自未经编辑的原生MXL、第二位人工审谱。

本阶段5份新增源文件不修改原始字节。4份支持文件完整独立核对；Dodoitsu只做结构/诊断回归，不计入全曲音符正确率。见[第二批报告](PHASE6_ROUND2_REPORT.md)及[转录勘误](../tests/fixtures/compatibility/round2/REVIEW_NOTES.md)。


## R07：Phase 7 连音组（2026-11-10）

- 依据 MusicXML [time-modification](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/time-modification/) 和 [tuplet](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/tuplet/) 分别保存实际比例与书写边界。
- 仅支持 3:2 / 6:4，quarter 至 64th、无附点、等时值、同小节/同 staff 的单旋律分组。成员可以是音符或普通休止符。每个成员都需 time-modification，首尾 tuplet start/stop 编号匹配，个数等于 actual-notes。
- `实际拍数 = 记谱基本拍数 × normal-notes / actual-notes`，与 duration/divisions 精确相等。八分三连音是 1/3 拍；十六分六连音是 1/6 拍。减时线仍表示原书写 type。
- normal-type 缺省或等于当前 type；normal-dot、混合时值、嵌套、跨小节、其他比例、只有比例没有边界等返回 UNSUPPORTED_TUPLET_GROUP，不猜测如何成组。即使是合法 MusicXML，也可能超出本阶段支持范围。
- JianpuDocument.tuplets 保存成员 eventIds 与比例，图形统一用上方括线及数字 3/6；打印分片续段标 `(3)` / `(6)`。保留节奏语义，不复刻源文件隐藏数字、括线方向或定位样式。
- 含连音小节仅允许音高/八度编辑；时值及附点控件禁用，纯编辑接口同样返回 UNSUPPORTED_TUPLET_EDIT。
- 此规则覆盖上方历史 Phase 6 的“一律不支持 time-modification”描述。自动化样例为人工构造，不能据此声称任何制谱软件已完成连音兼容验证。
