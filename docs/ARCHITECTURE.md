# ScoreBridge 架构与最小 Demo 实现方案

> 2026-11-08 候选版状态：长元数据测量/换行、窄屏、MXL CRC 已修复；最终验收与边界以 [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) 为准。下文保留阶段历史记录。


> 2026-11-07 最新状态：双谱编辑、A4 分页预览、PDF/PNG 本地导出已实现。导出合同见 [EXPORT.md](EXPORT.md)。下文早期阶段记录保留历史背景，以此状态和导出合同为准。

2026-11-07 增量：基础双谱编辑器已落地。`ScoreDocument → core/editing → 工作副本 → conversion → JianpuDocument → layout → SVG`，Zustand 管理工作副本/参数/选中项及 100 步历史；OSMD 适配器单独消费原始检查后的 Document。当前实现以 [EDITOR.md](EDITOR.md) 为准，下文原始阶段状态保留为历史。

状态：保留 Phase 0 的整体设计。2026-11-06 已实现导入工作台、独立 MusicXML Parser、ScoreDocument 和 Conversion Engine/JianpuDocument；当前接口分别见 [MUSICXML_PARSER.md](MUSICXML_PARSER.md)、[CONVERSION_ENGINE.md](CONVERSION_ENGINE.md) 和 [PHASE1_IMPORT.md](PHASE1_IMPORT.md)。下面原始计划中的 JianpuScore 已落地为 JianpuDocument；排版、OSMD 仍未实现。最新要求覆盖原设计对多 voice、延音与调性变化的初始限制。产品范围以 [PRD.md](PRD.md) 为准。

## 1. 方案选择

| 方案 | 优点 | 代价与结论 |
| --- | --- | --- |
| 自有 Parser → 中间模型 → 转换 → 排版；OSMD 单独显示原谱 | 音乐规则可独立测试，保留源定位，后续编辑和导出同源 | 需要自行维护受限 MusicXML 子集；**采用，符合用户架构要求** |
| 直接把 OSMD 内部对象当数据模型 | 初期可能减少解析工作 | 依赖第三方内部结构，编辑、规则测试及版本升级耦合；不采用 |
| 依赖后端转换或先转 MIDI 再恢复简谱 | 可复用部分成熟服务 | 不满足浏览器本地优先，MIDI 也不能完整保留同音异名等记谱信息；不采用 |

先做一个 Vite 应用内的清晰模块目录，不建 monorepo、插件平台或后端。只有出现多个消费者和明确维护需求后再拆独立 npm 包。

## 2. 当前文件与计划目录

Phase 0 历史交付：

```text
README.md
docs/
  PRD.md
  ARCHITECTURE.md
  CONVERSION_RULES.md
  TEST_CASES.md
tests/fixtures/musicxml/
  README.md
  expected.json
  c-major.musicxml
  c-major.xml
  c-major.mxl
  g-major.musicxml
  a-minor.musicxml
  accidentals.musicxml
  basic-rhythm.musicxml
scripts/
  check_phase0_fixtures.py
```

整个 Phase 1 及后续按需创建的目标目录（不表示全部已有）：

```text
src/
  app/App.tsx                       # 组合页面、依赖装配
  core/
    model/{score,rational,diagnostic}.ts
    musicxml/{parseScore,parseNote,parseAttributes,validateSubset}.ts
    conversion/{resolveTonality,convertScore,pitch,rhythm,accidentals}.ts
    layout/{layoutScore,layoutMeasure,types}.ts
  adapters/
    import/{readScoreFile,readMxl,parseXmlDocument}.ts
    osmd/OriginalScoreView.tsx
  features/
    import/ImportPanel.tsx
    preview/{PreviewPage,TonalityControls,DiagnosticList}.tsx
  renderers/svg/{JianpuScore,NoteGlyph,RestGlyph,MeasureGlyph}.tsx
tests/
  unit/{model,musicxml,conversion,layout}/
  integration/import/
  e2e/preview.spec.ts
```

编辑阶段才增加 `core/editing/`、`features/editor/`、`state/scoreStore.ts`；导出阶段才增加 `adapters/export/`。本次按用户新要求已提前使用 Zustand 的 `state/importStore.ts` 管理文件会话。文件拆分以职责为准，不预建空目录或只有占位函数的文件。

## 3. 数据流与模块边界

```mermaid
flowchart LR
  F[本地 File] --> I[导入适配器：限额与 MXL 解包]
  I --> X[受检查的 XML / Document]
  X --> P[独立 MusicXML Parser]
  P --> S[统一 Score 模型]
  S --> C[纯简谱转换引擎]
  O[显式主音/调式/显示策略] --> C
  C --> J[简谱语义模型]
  J --> L[纯排版引擎]
  L --> G[SVG 场景]
  G --> V[React SVG 组件]
  X --> OS[OSMD 原始五线谱]
  G -.后续.-> E[PNG / PDF 导出]
```

| 模块 | 输入 → 输出 | 职责 | 禁止承担 |
| --- | --- | --- | --- |
| import adapter | File → XML 文本、Document、导入信息或诊断 | 扩展名/内容核对、编码、ZIP 入口、安全限制 | 音高转换、UI 状态 |
| MusicXML Parser | Document → Score 或诊断 | 读取属性继承、拼写、时值、源位置；严格检查支持子集 | 依赖 OSMD 模型、决定默认小调数字、生成 SVG |
| model | 纯数据与有理数工具 | 身份、音高、时间、调号/拍号上下文、不变量 | React、DOM、ZIP、全局可变状态 |
| conversion | Score + ConversionOptions → JianpuScore 或诊断 | 调性解析、级数、八度、语义变音、显示变音、节奏部件 | DOM 测量、网络、组件、布局坐标 |
| layout | JianpuScore + LayoutOptions + GlyphMetrics → SvgScene | 小节宽度、分行、碰撞留白、坐标、包围盒 | 推断音高或修改时值 |
| React SVG renderer | SvgScene → SVG 元素 | 用受控元素绘制，交互和可访问标记 | 重新计算级数、直接插入用户 XML/HTML |
| OSMD adapter | checked XML → 原谱显示 | 创建/加载/渲染/清理、尺寸变化与错误隔离 | 充当编辑器或转换权威数据源 |
| app / features | 用户操作 → 管线调用 | 加载状态、诊断、参数、过期请求丢弃 | 隐式修复错误数据 |
| editing / export（后续） | 模型命令 / SvgScene → 新 Score / 文件 | 编辑校验、撤销；共用排版输出 | 修改原始文件、截图 OSMD 代替简谱导出 |

`core/conversion`、`core/model`、`core/layout` 不导入 React、Zustand、OSMD、JSZip、window 或 document。Parser 可接收标准 DOM Document，但不主动创建浏览器窗口；XML 字符串转 Document 是适配器职责。Parser 单测使用测试环境 DOM；其他核心单测在 Node 环境执行。

依赖方向为适配器/UI → core，core 不反向引用适配器；转换只读 Score，排版只读 JianpuScore。导入第三方库只通过相应适配器，禁止组件跨层读取 OSMD 内部属性来补模型。

## 4. 原始核心数据契约与当前模型入口

本节为 Phase 0 设计背景；当前音乐模型以 [scoreDocument.ts](../src/core/model/scoreDocument.ts) 为准，已扩展多个 part/voice、分 staff 属性映射、属性变化时间轴、游标操作和 chordOf 关系。`parseMusicXml` 返回 `ScoreResult<ScoreDocument>`；`selectVoice` 在完整定位以后筛选，不改变起始时间。转换模型已实现为 [jianpuDocument.ts](../src/core/model/jianpuDocument.ts)；下述草案与实际接口冲突时，以该类型及 CONVERSION_ENGINE.md 为准。

### 4.1 统一音乐模型

| 类型 | 必需信息与不变量 |
| --- | --- |
| Rational | `numerator: integer, denominator: positive integer`，最大公约数约分；计算后检查安全整数范围 |
| SourceRef | `partId, measureIndex, measureNumber, eventIndex`；索引是身份依据，印刷小节号可重复或不是整数 |
| Pitch | `step, alter, octave`；保留拼写，pitchNumber 由工具计算，避免两份音高互相矛盾 |
| KeySignature | `fifths, mode: major/minor/unknown`；缺少 key 时显式为 null，不伪装成 C 大调 |
| Meter | `beats, beatType`；Phase 1 仅接受 4/4 |
| WrittenDuration | `type, dots`；源 `divisions`、`duration` 与转成的 Rational 都保留 |
| NoteEvent / RestEvent | 区分类型的联合；共有稳定 id、source、onsetQ、durationQ、written、voiceId、staffId；只有 Note 有 Pitch 和可选源 accidental |
| Measure | 稳定 id、源序号、小节号、有效 key/meter、按开始时间排序的事件；弱起标记显式保存，Phase 1 拒绝 |
| Part / Score | 保留 parts 及身份，Phase 1 验证后只允许 1 个 part；Score 有 schemaVersion、标题与 measures，不包含 OSMD 对象 |

当前 Parser 缺少 voice/staff 时分别正规化为 `"1"`/`1`；完整保存多个 voice 的位置和成员。首个有时值的内容前需要 divisions；key/time/clef 缺失保持为空，后续属性支持继承。转换层遇到缺少 key/mode 时仍需用户决定，不能伪造缺省调性。原始 XML 放在导入会话中，不塞进每个音符。

稳定事件 id 例如 `P1:m0:e0`，按源顺序建立；布局重排不改变 id。后续插入编辑音符时用独立生成的身份，不复用被删除事件 id。

### 4.2 诊断及结果类型

```ts
// 拟定接口，实际类型文件在 Phase 1 创建
type Diagnostic = {
  code: string;
  severity: 'error' | 'warning' | 'decision';
  message: string;
  source?: SourceRef;
};
type Result<T> =
  | { status: 'ok'; value: T; diagnostics: Diagnostic[] }
  | { status: 'invalid' | 'unsupported' | 'needs-decision'; diagnostics: Diagnostic[] };
```

无效/不支持的转换不返回可被误用的部分 JianpuScore。诊断示例：`INVALID_XML`、`MXL_ROOT_MISSING`、`INPUT_LIMIT_EXCEEDED`、`UNSUPPORTED_POLYPHONY`、`UNSUPPORTED_TRANSPOSITION`、`UNKNOWN_TONALITY`、`INCONSISTENT_DURATION`。合法但不在子集内的 type/duration 差异使用转换规则中的 `UNSUPPORTED_NOTATED_DURATION`；`INCONSISTENT_DURATION` 用于已经确定的模型时值不变量失败。

### 4.3 简谱与排版模型

- `ConversionOptions`：明确 `tonality: {source: 'score'} | {source: 'manual', tonic: {step, alter}, mode}`；`referenceTonicOctave`；`minorBasis: 'natural-minor' | 'major-intervals'`；`accidentalPolicy: 'measure' | 'explicit'`。Q1–Q4 决定最终默认/首版开放哪些策略；未确认时不得自动填充默认。
- `JianpuNote`：`eventId, source, degree: 1..7, octaveShift, alteration, displayAccidental, onsetQ, durationQ, rhythm`。`alteration` 是音乐语义，即使符号被省略也不变；`displayAccidental` 可以为 null、sharp、flat、natural。
- `JianpuRest`：`eventId, source, onsetQ, durationQ, rhythm`，没有 pitch、degree 或 octaveShift；renderer 使用 0。
- `rhythm`：`underlines, extensionCount, augmentationDots, restSegments` 等明确绘图片段，单个事件可对应多个片段；不得以字符串 `"1..--"` 作为权威模型。
- `JianpuScore`：保留小节、调性标签、警告及源事件对应关系；每个源事件恰好对应一个简谱语义事件。
- `SvgScene`：有 viewBox、行/页边界及 `text/line/circle/path` 图元；图元带 eventId、坐标和包围盒。布局单位为逻辑 SVG 单位；缩放不能改变音乐含义。
- `LayoutOptions`：页宽、边距、行距、音符间最小空白；`GlyphMetrics` 为确定的字形宽高输入。DOM 字体测量由外层提供，单测使用固定 metrics，不能声称固定测试字体已覆盖所有系统字体。

拟定公开入口：

```ts
readScoreFile(file: File, limits: ImportLimits): Promise<Result<ImportedScore>>;
parseMusicXml(document: Document): Result<Score>;
convertScore(score: Score, options: ConversionOptions): Result<JianpuScore>;
layoutScore(score: JianpuScore, options: LayoutOptions, metrics: GlyphMetrics): Result<SvgScene>;
```

`ImportedScore` 包含 `originalBytes`、`originalXml`、`checkedXml`、`document` 和 `fileName`；仅在内存会话使用，界面不得输出 XML 为 HTML。类型细节在实现前按本契约补齐并做编译检查。

## 5. 导入、渲染与状态边界

### MXL

由 JSZip 适配器解包，按 `META-INF/container.xml` 的首个 rootfile 的 `full-path` 定位主文档，不能猜第一个 `.xml` 文件。允许主文档位于子目录；路径必须是包内相对路径，拒绝绝对路径、URL 和 `..`。无入口、入口丢失、非 partwise 根分别报明确错误。包内 PDF/图片/音频不执行也不加载。[MusicXML 压缩文件规范](https://www.w3.org/2021/06/musicxml40/tutorial/compressed-mxl-files/)

实现时检查所选 JSZip 版本是否能通过公开的流式入口在解压过程中限制输出；不能依赖私有字段的声明大小，不能仅靠 `.async('string')` 完整解压后的限额。如果无法可靠限制，先报告技术验证阻塞并评估额外解压方案，不声称已具备保护。禁止静默引入第二套解压依赖。

### OSMD 生命周期

组件持有实例，checked XML 通过 `load` 完成后再 `render`；绝不传用户 URL。依赖升级时以实际 API 验证清理能力，不能假定存在某个 dispose 方法。[OSMD 使用说明](https://opensheetmusicdisplay.github.io/usage/typescript/)

导入使用递增 generation/token：开始新任务即清空旧结果，先构建本次结果，只接受最新 token；未完成的旧 OSMD 实例不与新实例共享展示容器。分别显示 Parser/转换和 OSMD 错误，某一侧失败不能掩盖另一侧；卸载清理容器、观察器及应用注册的监听器。

### 状态与未来编辑

Demo 可用 React 局部状态/reducer 管理 `idle/loading/ready/invalid/unsupported/needs-decision`，不需要立即安装 Zustand。编辑阶段再用 Zustand 存导入会话、可编辑 Score、配置和撤销栈；JianpuScore/SvgScene 是派生结果，不能反向成为唯一音乐数据。禁止直接改派生的 SVG 数字作为音高修改。

### 导出路径预留

PNG：简谱 SvgScene → 自包含 SVG → 浏览器 Canvas → PNG Blob。需验证字体、倍率与页面边界。PDF：比较浏览器打印（用户控制保存）与本地 PDF 库生成（可精确下载/分页）；Phase 4 决策前不装库。两种导出都必须消费与预览相同的排版结果，不能以 OSMD 截图充当简谱输出。

## 6. 依赖引入时机

| 时机 | 依赖 | 理由 |
| --- | --- | --- |
| Phase 0 | 无新依赖 | 文档与静态 fixture，检查脚本仅 Python 标准库 |
| Phase 1 核心测试与预览 | TypeScript、Vite、React、React DOM、Vitest | 类型、构建、纯函数测试及界面 |
| Phase 1 XML 解析单测 | 一个测试用 DOM 环境，如 jsdom | 只给 Parser 测试提供 DOMParser；先验证实际版本兼容，不让转换测试依赖它 |
| Phase 1 MXL / 原谱验收 | JSZip、OpenSheetMusicDisplay | 各自隔离在适配器 |
| Phase 1 端到端 | Playwright | 验证真实浏览器、网络与 SVG；安装所需浏览器，不默认全量安装 |
| 界面形成时 | Tailwind CSS；确有需求时按组件引入 shadcn/ui | 保留指定技术路线；不为一个 Demo 提前引入整套组件及依赖 |
| Phase 3 | Zustand | 编辑状态、撤销及跨面板共享出现后再引入 |

实际安装时查兼容矩阵并锁版本，不在 Phase 0 宣称某组“最新版”一定兼容。暂不引入后端 SDK、数据库、账号、播放器、MIDI、PDF 库或完整音乐编辑器。

## 7. 整个 Phase 1 的原始实现计划（本次仅实施导入子集）

**目标：** 用真实本地输入证明独立 Parser、转换引擎、自研 SVG 与 OSMD 双谱展示可以连通。

**执行方式：** 在当前会话按任务顺序实施，每步先定义失败断言、实现最小逻辑，再运行对应检查。下列命令是未来项目应提供的脚本，目前不可运行。没有 Git 时先按用户后续安排初始化，不虚构提交记录。

### 任务 1：有理数与音乐模型、测试脚手架

- 文件：`src/core/model/{score,rational,diagnostic}.ts`，`tests/unit/model/rational.test.ts`，`package.json`、`tsconfig.json`、Vite/Vitest 配置。
- [ ] 建立最小 TypeScript/React/Vite/Vitest 项目，添加 `test:unit`、`typecheck`、`build` 脚本，锁定依赖。
- [ ] 先写断言：`normalize({numerator:2,denominator:4})` 得到 `1/2`；`add(1/2,1/4)` 得到 `3/4`；分母 0、非整数、越界整数报错；负 duration 被模型校验拒绝。
- [ ] 运行对应测试确认失败原因来自未实现行为，再实现纯工具与数据联合类型。
- [ ] `npm run test:unit -- tests/unit/model` 与 `npm run typecheck` 通过，交付可复用的时间/身份契约。

### 任务 2：受限 Parser

- 文件：`src/core/musicxml/`、`src/adapters/import/parseXmlDocument.ts`、`tests/unit/musicxml/parser.test.ts`。
- [ ] 先写 C/G/A、变音、节奏样例断言，逐项对照 expected.json；例如 G 大调第 7 个音必须是 F♯5（pitchNumber 78），而不是 F5 或额外加升号后的 G5。
- [ ] 加入缺失 mode、attributes 继承、非整数小节号、坏 XML、多声部/和弦拒绝等测试，输入变体明确见 TEST_CASES。
- [ ] 实现安全 Document 入口、必要节点解析与支持范围检查，不通过 OSMD 读取音高。
- [ ] `npm run test:unit -- tests/unit/musicxml` 通过；不支持样例不返回伪成功 Score。

### 任务 3：纯转换与规则决策落地

- 文件：`src/core/conversion/`、`tests/unit/conversion/{pitch,rhythm,accidentals,convertScore}.test.ts`。
- [ ] 先记录 Q1–Q4 的用户选择，更新规则和具名测试预期。无歧义的纯音高/时值测试可先写；不能自动决定未决默认值。
- [ ] 独立断言 C/G 数字序列；C♯ 与 D♭ 分别为升 1/降 2；休止保留时间；跨 B→C 的八度变化以主音为边界。
- [ ] 实现级数、语义偏移、节奏与选定的变音显示规则；转换后验证事件数、来源及总时值不变。
- [ ] `npm run test:unit -- tests/unit/conversion` 在 Node 环境通过，无 React/OSMD 引用。人工复核 expected 值，不能用转换函数生成自己的期望数据。

### 任务 4：本地导入适配器与 MXL

- 文件：`src/adapters/import/{readScoreFile,readMxl}.ts`，`tests/integration/import/readScoreFile.test.ts`。
- [ ] 先测三个扩展名的语义一致、container 子目录入口、错误入口、非法路径、损坏 ZIP、限额、内部实体拒绝及外部资源不加载。
- [ ] 引入 JSZip；落实解压输出限额验证，给 Parser 和 OSMD 共用 checked XML。
- [ ] 验证 `.xml` 与 `.musicxml` 字节一致、MXL 指定主文档一致；不能以包内文件列表顺序选择主谱。
- [ ] `npm run test:integration` 通过，并记录解压资源测试的实际行为和限制。

### 任务 5：纯排版、自研 SVG 与 OSMD 对照

- 文件：`src/core/layout/`、`src/renderers/svg/`、`src/adapters/osmd/OriginalScoreView.tsx`、`src/features/preview/`、`src/app/App.tsx`。
- [ ] 先测指定 metrics 下坐标可重复、图元包围盒在 viewBox 内、每个源事件可定位、过宽小节有明确诊断而非裁切。按小节贪心换行，暂不实现跨行拆小节和出版级分页。
- [ ] 实现字形组件及场景渲染，再接原始五线谱。布局内部不能重新推断调性。
- [ ] UI 只包含文件入口、主音/调式/八度选择、双谱、诊断；样例入口需明确标为样例且不会在失败时自动显示。
- [ ] 五类 fixture 均可对照；320px 宽容器允许明确的横向滚动，谱面不能被静默裁掉；导入失败清空旧结果。

### 任务 6：浏览器验收与报告

- 文件：`tests/e2e/preview.spec.ts`、`playwright.config.ts`、必要的 npm 脚本、文档实际状态更新。
- [ ] Playwright 覆盖 P1-02…P1-07；断言 DOM/SVG 的音符语义与诊断，不只保存截图。用受控延迟验证连续导入的旧结果不会覆盖新结果。
- [ ] 静态资源就绪后拦截所有外部请求；导入、转换、渲染仍成功；含远程图片/链接输入不会引发网络访问。
- [ ] 运行 `npm run test:unit`、`npm run test:integration`、`npm run test:e2e`、`npm run typecheck`、`npm run build`；截图做视觉复核但不替代断言。
- [ ] 按 PRD 的 P1-01…P1-08 逐项汇报实测证据，明确尚无编辑/导出，再决定下一阶段。不能跳入完整产品开发。
