# MusicXML Parser：模型、时间轴与实施合同

> Phase 7 更新：time-modification 与 tuplet 起止现已保存；转换支持明确边界、同小节等时值无附点 3:2 / 6:4 连音。含连音小节暂禁止时值/附点编辑。详见 [Phase 7](PHASE7_TUPLETS.md)；本更新覆盖下文早期版本的一律拒绝描述。
2026-11-06。本轮实现独立 Parser，不新增音乐转换、谱面渲染或 voice 选择界面；不新增依赖。用户本轮要求覆盖原 Phase 0 的“拒绝 backup/forward/chord 和多 voice”限制。

同日 Conversion Engine 增量：纯转换现已实现，见 [CONVERSION_ENGINE.md](CONVERSION_ENGINE.md)。Parser 新增 `parseTies.ts`，分别保留声音 `ties` 与谱面 `notationTies` 的 start/stop；普通 slur 等仍给忽略警告。休止上的延音为 invalid；条件 `time-only`、`let-ring` 和图形 `continue` 明确 unsupported。此文其余“本轮”及末尾 126 项结果指之前 Parser 阶段，当前全套结果以 TEST_CASES.md 的转换增量记录为准。

## 模块和公开入口

- `core/model/scoreDocument.ts`：可序列化、与 UI 无关的 ScoreDocument → parts → measures → events。
- `core/model/rational.ts`：四分音符为 1 的精确有理数，用于所有时间计算。
- `core/musicxml/parseScore.ts`：`parseMusicXml(document, { maxEvents? })`，返回成功模型或具名诊断；不从 OSMD 取数据。
- `core/musicxml/parseAttributes.ts`：调号、拍号、谱号、divisions、staves 与继承。
- `core/musicxml/parseNote.ts`、`parseMeasure.ts`：音符、休止、原始 duration/type/dot、声部和小节时间轴。
- `core/model/selectVoice.ts`：`selectVoice(score, { partId, voiceId })`，只过滤已定位的事件，保留空小节、空隙和和弦成员。

## 时间轴合同

每个 part 的小节独立处理；小节游标从 0 开始。普通 note/rest 推进 duration/divisions；backup 回退、forward 前进；chord 的 onset 与本和弦首个非 chord 音符相同，不推进游标。和弦成员保留独立音高和时值；不选最高音、不合并成单音。跨 staff 的同 voice 和弦也保留。

小节事件按 onset 排序，同起点保持源顺序；source 中保留直接 MusicXML 子元素索引（不含空白文本和扩展命名空间元素）及音符序号，不能用小节印刷号作为唯一身份。小节实际时长是所有已访问位置和事件结束的最大值，不是声部时值之和，也不是最终游标。forward 是显式空隙/游标操作，不伪造休止符。

voice 选择必须指定 partId；voice 编号仅在所属 part 内有意义。筛选发生在整份谱面定位以后，不能跳过未选 voice 的 note、backup 或 forward。缺少 voice/staff 按既有设计正规化为 `"1"`/`1`；缺少调号/拍号/谱号保留为空，不猜调性。

`SelectedVoice.measures` 保留原小节的 attributes、attributeChanges、durationQ 和 cursorMoves。cursorMoves 是源 part 的游标操作记录，用于追溯，**不能在筛选后的事件上再次执行**。选定 voice 若包含和弦或重叠事件，返回 `VOICE_NOT_MONOPHONIC` 警告，保留全部音符，不暗中降为单音。

## 属性合同与第一版限制

- 先记录属性变化所在 onset，再按音乐时间解析各事件的上下文；某 voice 在后面通过 backup 返回较早时间时，不会继承未来的 key/clef。
- key/time 可按 staff 指定，未指定 number 表示所有 staff。clef 按 number（默认 1）保存，包括 sign、line、clef-octave-change；谱号不再二次改变已写在 pitch 中的 octave。
- 支持传统 fifths/mode、普通/复合/加法拍号、无拍号，及小节间属性继承。缺少 mode 保留 unknown。非传统调号明确 unsupported。
- 第一版不支持小节内部 divisions 或 time 的实质改变，或在已读取音符后回到零点才改变 divisions；返回 unsupported，不用一个错误单位解释穿越变化点的 backup/forward。小节边界的 divisions/time 改变支持。
- key/clef 可在小节内变化；相同位置的同一属性出现冲突时返回错误，不凭 XML 顺序猜测哪项生效。
- 同一位置的全谱表与 staff 独立声明合并成同一属性变化，独立声明优先；更晚的全谱表声明会替换之前的 staff 覆盖。
- nominalDurationQ 取各已声明 staff 的有效拍号长度最大值，被完全覆盖的全局拍号不参与计算；有任一 staff 拍号未知或无拍号时为 null。durationQ 仍是实际时间跨度，二者不会互相覆盖。
- duration 是时间轴的依据，type/dot 是书写信息，分别保存；可选 type 缺失时保留 null。未处理的演奏/排印记号会提供诊断。
- 对 grace、unpitched、移调等范围外结构明确 unsupported；time-modification 与 tuplet 现已保留到模型，由转换器验证分组；不返回静默丢音的成功结果。和弦缺少主音符、声部不一致、时值超出主音符、backup 回到负时间等为 invalid。
- 完整小节与拍号长度不一致给诊断；弱起保留 implicit，不强制补齐。不推断各 part 间的全局绝对时间，不展开反复。

## 实施和验收顺序

1. 先写有理数、五份原 fixture、双 voice、forward 空隙、三音和弦、跨谱表、属性继承与错误输入测试，观察失败。
2. 实现模型/Parser/voice 筛选，让时间轴断言通过；独立检查选 voice 后所有 onset 不变。
3. 测试 `.musicxml`、`.xml`、`.mxl` 导入模块的 Document 均能进入 Parser；不改变首页目前的文件导入行为。
4. 运行全部 Vitest、类型检查、构建；在实现记录中报告覆盖和明确限制。

## 规范依据

时间单位与结构使用 MusicXML 4.0 的定义；Parser 不是全量 XSD 验证器。关键依据：[backup](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/backup/)、[forward](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/forward/)、[chord](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/chord/)、[attributes 的谱面时间顺序](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/attributes/)、[time](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/time/)、[clef](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/clef/)。

## 调用示例

以下接口已实现。首页目前仍只做文件导入；本轮提供可单独调用、单元测试的 Parser，没有增加解析结果或 voice 选择 UI。

```ts
import { readScoreFile } from '@/adapters/import/readScoreFile'
import { parseMusicXml } from '@/core/musicxml/parseScore'
import { selectVoice } from '@/core/model/selectVoice'

async function readVoice(file: File, partId: string, voiceId: string) {
  const imported = await readScoreFile(file)
  if (imported.status !== 'ok') return imported

  const parsed = parseMusicXml(imported.value.document)
  if (parsed.status !== 'ok') return parsed

  const selected = selectVoice(parsed.value, { partId, voiceId })
  return { parsed, selected }
}
```

调用方需要同时展示 Parser 的 diagnostics 与筛选结果的 diagnostics。`invalid` / `unsupported` 结果不包含部分 ScoreDocument；错误尽可能携带 partId、小节索引、印刷小节号和源节点位置。模型只含 JSON 可序列化的数据，有理数对外使用安全整数 numerator/denominator，计算内部用 BigInt 防止中间运算精度丢失。

运行 `npm test -- tests/unit/model tests/unit/musicxml tests/integration/import/parseImportedScore.test.ts` 可复现本轮 Parser 测试。它们包括五份原始 fixture、精确时值、多声部反复切换、和弦起点/短成员、forward 空隙、弱起、属性时序、同音异名、缺失字段和不支持结构。没有音乐转换、自动调性判断或播放顺序展开测试，因为这些功能尚未实现。

2026-11-06 最终验证：新增 73 项测试；全套 `npm test` 为 11 个测试文件、126 项通过。`npm run build`（包含 `tsc -b` 类型检查）通过。没有增加生产或测试依赖，首页仍使用原导入流程；本轮没有重复运行已验收的浏览器流程。
