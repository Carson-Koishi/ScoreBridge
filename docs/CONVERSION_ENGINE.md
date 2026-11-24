# ScoreBridge Conversion Engine

> Phase 7 更新：time-modification 与 tuplet 起止现已保存；转换支持明确边界、同小节等时值无附点 3:2 / 6:4 连音。含连音小节暂禁止时值/附点编辑。详见 [Phase 7](PHASE7_TUPLETS.md)；本更新覆盖下文早期版本的一律拒绝描述。
实现日期：2026-11-06。本阶段实现纯 TypeScript 的 `ScoreDocument → JianpuDocument`，没有新增依赖。输入来自已完成的 Parser，输出为 JSON 可序列化的独立简谱语义数据。引擎无 React、DOM、Zustand、OSMD、网络或 AI 调用。

本文件记录 Conversion Engine 阶段。2026-11-07 编辑器增量已将 Parser/转换、基础 SVG 与 OSMD 对照接入首页，见 [EDITOR.md](EDITOR.md)；播放和导出尚未实现。引擎新增可选第三参数 `{ allowIncompleteMeasures: true }`，仅供显示有拍数警告的编辑工作副本；普通两参数调用仍严格校验小节长度。

## 调用与决策边界

```ts
import { convertScore } from '@/core/conversion/convertScore'
import type { ConversionOptions } from '@/core/model/jianpuDocument'

// 示例显式选择，不是产品默认值。
const options: ConversionOptions = {
  selection: { partId: 'P1', voiceId: '1' },
  tonality: { source: 'score' },
  referenceTonicOctave: 4,
  minorBasis: 'natural-minor',
  accidentalPolicy: 'measure',
}
const result = convertScore(scoreDocument, options)
if (result.status === 'ok') {
  const jianpuDocument = result.value
  // 交给后续排版层，不在组件内重新计算音级。
  console.log(jianpuDocument)
}
```

输入合同是 Parser 产生的有效 `ScoreDocument`，不是任意未经验证的 JSON。返回 `ok / invalid / unsupported / needs-decision`；后三者只有诊断，没有部分简谱数据。调用方必须同时保留并展示导入、Parser 与转换的诊断，不能用转换成功覆盖 Parser 对反复、歌词等未保留信息的警告。

Q1–Q4 的产品默认值尚未获得确认，因此以上参数均必填：

- `minorBasis: natural-minor`：A 小调的 A B C D E F G 为 1–7；G♯ 为升 7。
- `minorBasis: major-intervals`：同一组音为 1 2 ♭3 4 5 ♭6 ♭7；G♯ 为无变音的 7。
- `referenceTonicOctave`：参考主音的 MusicXML 八度，整数 0–9。例如 G4 为无点 1，则 C5 为无点 4，F♯4 为低一点 7。
- `accidentalPolicy: measure | explicit`：见下节，不自动选择。
- 手动解释用 `tonality: { source: 'manual', tonic: { step: 'G', alter: 0 }, mode: 'major' }`。这项 API 只改变表示，不修改输入音高；主音 alter 支持 -1/0/1。真正移调没有实现。

## 模块边界

| 文件 | 职责 |
| --- | --- |
| `core/model/jianpuDocument.ts` | 简谱事件、小节、节奏、延音连接、显式配置和返回类型 |
| `core/conversion/convertScore.ts` | 选择 part/voice、子集校验、组合规则、返回完整结果 |
| `core/conversion/tonality.ts` | 调号 → 主音拼写；显式参数校验；未知调式诊断 |
| `core/conversion/pitch.ts` | 字母级数、八度点、相对基准的半音偏移 |
| `core/conversion/accidentals.ts` | 变音符号状态；每次转换独立创建 |
| `core/conversion/rhythm.ts` | 精确书写时值校验及节奏部件 |
| `core/conversion/ties.ts` | 延音端点、实际音高与时间连续性校验、事件 ID 连接 |
| `core/conversion/diagnostics.ts` | 可定位的转换失败；与 Parser 的异常类型分离 |
| `core/musicxml/parseTies.ts` | 本轮必要的 Parser 增量：分别保存声音与谱面延音端点 |

## 已实现的音乐规则

### 音高、调性与八度

- 大调/小调均为 `1=主音`；传统 fifths -7…7 的 30 种调性保留主音拼写，包括 C♭/C♯ 大调和 A♭/A♯ 小调。
- 按事件的有效 staff 调号取主音，支持 Parser 已解析的小节内/小节间调号变化。每个目标事件保存自身 tonality，不能只用第一小节调性作为全谱标签。手动模式明确对全曲采用固定解释。
- 缺少 key/mode 或非 major/minor 返回 `UNKNOWN_TONALITY / needs-decision`；不会分析首尾音猜调性。
- 音级按 C…B 字母距离的正模计算；八度按字母距离除以 7 向下取整。C♯ 与 D♭ 不合并，B♯/C♭ 不按 MIDI 键位重新拼写。
- `pitch.alter` 是实际音高依据，不能从调号或原谱 accidental 补加一次。源整数 alter 及目标 alteration 支持 -2…2，超过范围或微分音明确 unsupported。
- 小调不自动切换和声/旋律小调；实际变音通过 alteration 表示。谱号的八度标记不再次叠加到 pitch.octave。

### 变音显示

`alteration` 永远保存真实半音偏移；`displayAccidental` 单独为 null/sharp/flat/natural/double-sharp/double-flat。

- `measure`：按目标音级 + octaveShift 维护状态；重复同变音省略，变为其他偏移显示对应符号，返回基准显示 natural。小节线、有效调性变化及原谱 key 声明重置状态。单旋律输出共用一个目标谱表，不按原始 staff 分割变音状态。
- `explicit`：每个非零偏移都标记，零偏移不标记，没有沿用前一音符的变音作用范围。
- 不复制源提醒性 accidental；例如 G 大调 F 自然音是目标降 7，随后 F♯ 才恢复目标基准。
- `measure` 中，同音级、八度和调性下的延音续音省略符号；跨小节的续音不建立新小节的新起奏变音状态。后续重新起奏的变音需要重新标记。异名/跨调性延音按目标表示重新计算符号。此项是可选 measure 策略的明确合同，不宣称所有简谱排印系统都采用同一约定。

### 节奏与休止

- 支持 whole、half、quarter、eighth、16th、32nd、64th，每种支持 0/1/2 个附点。时值用有理数精确检查，不使用浮点容差。
- whole/half 的基础增时线数为 3/1；短音符减时线数为 1–4。附点单独存 augmentationDots，不与 octaveShift 混用。增时线字段描述未附点的基础音值，最终附点位置属于排版规则。
- 普通音符和休止需要 type，且 type + dots 与 durationQ 一致；不一致、缺失 type、128th 及更短/更长音值、三附点返回 `UNSUPPORTED_NOTATED_DURATION`。
- 休止始终是一个 digit=0 的语义事件，保留时值，无音级/八度字段。不把二分休止伪造为两次源事件。长休止分成几个 0、如何按拍绘制，留待 SVG 排版阶段明确。
- 全小节休止必须从小节起点覆盖整小节；允许省略 type，或使用 whole 图形标记非 4/4 全小节休止，durationQ 仍为实际小节长度。不能把 3/4 的全小节休止改成 4 拍。[MusicXML rest](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/rest/)
- 保留弱起、空小节、voice 内时间空隙及拍号，不补休止、不压缩 onset；普通有拍号小节长度不符则 unsupported。语义转换不依赖 4/4，按拍连写减时线仍属于后续排版工作。

### 延音线

- Parser 分别保留 `ties`（声音）和 `notationTies`（谱面），不把连奏线 slur 当作延音线。[MusicXML tie](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/tie/)、[tied](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/tied/)
- 两者同时存在时端点集合必须一致；只有一种时使用该种。冲突返回 `CONFLICTING_TIES`，不自动决定忽略哪一侧。
- 支持小节内、跨小节、stop+start 连续延音链。同实际音高的异名音允许连接，两个音符仍分别保留源拼写。
- 端点必须同所选 voice、时间连续、同实际音高。孤立起点/终点、重复端点、不同音高、穿过休止/空隙均返回 `INVALID_TIE`。
- 输出 `ties: [{ fromEventId, toEventId }]`，不合并或改写音符时值，不生成曲线坐标。
- 条件反复 `time-only`、`let-ring`、图形 `continue` 暂不支持，Parser 明确诊断；反复/跳转导致的非线性延音也不在当前子集内。

## 输出与限制

`JianpuDocument` 包含 schemaVersion、标题、明确的 options、measures 与 ties。小节保留 id/number/index/implicit/durationQ/nominalDurationQ；事件保留源 ID/定位、staff、onsetQ、durationQ、tonality、time 和 rhythm；音符增加 degree、octaveShift、alteration、displayAccidental、sourcePitch。

只转换选定 part + voice；其他 voice 的时间已经由 Parser 正确定位。所选 voice 含 chord 或重叠事件即 `UNSUPPORTED_POLYPHONY`，不丢弃和弦成员。复调简谱、装饰音/移调乐器、自动移调、反复展开均未实现。Phase 7 支持限定的 3:2 / 6:4 连音组；嵌套、跨小节、混合时值或缺少起止标记仍不支持。未知核心数据不会由 AI 或示例结果补全。

## 验收与下一阶段

运行：

```shell
npm test -- tests/unit/conversion tests/integration/import/convertImportedScore.test.ts
npm test
npm run build
```

引擎单测在 Node 环境运行；导入/Parser 集成测试使用 jsdom。测试采用人工音级/符号/时值预期，不调用转换器生成自己的期望；包含五份既有真实 fixture 和三种包装格式。

验收：全部规则测试通过；输入及源事件时间不变；失败无部分结果；转换可脱离 React 运行；构建和原有测试通过。具体运行数字记录在 TEST_CASES.md，不能把数据转换验收当作谱面排版验收。

下一阶段建议：明确产品默认记谱参数与长休止排印方式，然后实现 JianpuDocument → SVG 场景及渲染，接入文件/声部/策略选择与诊断。验收需要核对实际字形、升降号/还原号、上下八度点、附点、跨小节延音弧和原谱对应关系，之后再接 OSMD 对照；本轮不提前实现这些界面。
