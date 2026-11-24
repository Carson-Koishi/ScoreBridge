# 测试样例、预期与验收计划

> 2026-11-08 候选版状态：长元数据测量/换行、窄屏、MXL CRC 已修复；最终验收与边界以 [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) 为准。下文保留阶段历史记录。


> 2026-11-07 最新状态：双谱编辑、A4 分页预览、PDF/PNG 本地导出已实现。导出合同见 [EXPORT.md](EXPORT.md)。下文早期阶段记录保留历史背景，以此状态和导出合同为准。

2026-11-07 当前验收：编辑器阶段完成；`npm test` 共 23 个文件、230 项通过，生产构建及其中的类型检查通过，真实 Edge 的 10 项 Playwright 用例全部通过。下面第 7 节等数字为各阶段历史记录；最新编辑器覆盖见第 8 节。

状态：2026-11-06 已实现导入、独立 Parser 和纯 Conversion Engine。转换验收见本文第 7 节及 [转换合同](CONVERSION_ENGINE.md)，排版/双谱/导出用例仍是后续计划。下文早期矩阵保留设计背景，若与当前合同不同，以当前实现合同和第 7 节为准。

Parser 后续增量：已新增 `tests/unit/model/`、`tests/unit/musicxml/` 与 `tests/integration/import/parseImportedScore.test.ts`。早期 I03/I04 的全量拒绝方案已被替换：Parser 正确定位全部事件，转换器明确选择 part/voice，拒绝该 voice 内的和弦或重叠。I06 中的普通延音、调号和小节边界拍号变化现在支持；反复展开仍未实现。C19 的 implicit 弱起现按实际时长转换。

## 1. 测试分层

| 层级 | 当前/计划工具 | 证明什么 | 不能替代什么 |
| --- | --- | --- | --- |
| Fixture 完整性 | 当前 Python 标准库脚本 | XML 可解析、输入音高/时值与人工期望一致、每小节总时值正确、MXL 入口一致 | XSD 全规范验证、产品 Parser/转换单测、OSMD 实测 |
| 纯核心单测 | Phase 1 Vitest Node | Rational、级数、八度、变音、时值不变量 | 浏览器渲染 |
| Parser/导入集成 | Phase 1 Vitest + 测试 DOM/JSZip | 真实 XML 到模型、属性继承、支持范围、压缩包入口 | 五线谱视觉正确性 |
| 布局与组件 | Phase 1 Vitest + 浏览器断言 | 坐标、归属、SVG 内容、无裁切 | 仅截图不能证明音乐正确 |
| E2E | Phase 1 Playwright Chromium | 文件入口到双谱、参数、错误、网络、竞态 | 其他浏览器兼容性；需后续单独验收 |

生产转换逻辑的每条分支必须能追溯到规则编号和具名测试。覆盖率是辅助指标，不用“100% 行覆盖”代替正确的音乐预期。期望数据手工写出，不从被测转换引擎反向生成。

## 2. 已提供的最小输入

目录：`tests/fixtures/musicxml/`。均为新编写的短测试乐句，不引用第三方曲谱。使用 MusicXML 4.0、score-partwise、单 part/staff/voice、4/4、divisions=4。每个四分音符的 duration=4；后续小节省略 attributes，以验证继承。

`expected.json` 只记确定的输入音高与时值，不包含未经批准的默认简谱排印。每个事件字段：`[pitchSpelling, pitchNumber, durationQ, type, dots, sourceAccidental]`；休止用 `"rest", null`；durationQ 用精确分数字符串。输入模型的“无 accidental”和“无 alter”是不同概念。

| ID / 文件 | 小节、事件数 | 输入 | 确定预期 |
| --- | --- | --- | --- |
| FX01 `c-major.musicxml` | 2 / 8 | C4 D4 E4 F4 / G4 A4 B4 C5，均四分 | fifths=0, major；级数 1234/5671；半音偏移全 0 |
| FX02 `g-major.musicxml` | 2 / 8 | G4 A4 B4 C5 / D5 E5 F♯5 G5，均四分 | fifths=1, major；级数同 FX01；F♯ 的 alter=1，无源 accidental；简谱语义偏移为 0 |
| FX03 `a-minor.musicxml` | 2 / 8 | A4 B4 C5 D5 / E5 F5 G5 A5，均四分 | fifths=0, minor；级数 1234/5671；主音是 A，不能误判为 C 大调 |
| FX04 `accidentals.musicxml` | 2 / 8 | C♯4 D♭4 C4 F♯4 / F♯4 F4 B♭4 B4，均四分 | C♯/D♭ pitchNumber 均为 61，但保留不同拼写；变音不丢失；第二小节首 F♯ 无源 accidental，仍是升音 |
| FX05 `basic-rhythm.musicxml` | 4 / 14 | 见下表 | 每小节合计 4，全部合计 16 个四分音符单位；休止 2 个 |
| FX06 `c-major.xml` | 与 FX01 相同 | FX01 的字节相同副本 | 通用 `.xml` 后缀处理不改变内容 |
| FX07 `c-major.mxl` | 与 FX01 相同 | mimetype + container + `scores/c-major.musicxml` | 通过 container 找到子目录内的主谱，解压内容与 FX01 字节相同 |

FX04 第二小节首 F♯ 没有 accidental 是专门用于区分“实际音高”和“显示符号”的解析边界输入；不要求其原谱显示与理想人工排印完全相同，不能据此修正实际音高。

### FX05 精确时序

| 小节 | 事件顺序 | durationQ 顺序 | onsetQ 顺序 |
| --- | --- | --- | --- |
| 1 | C4 全音符 | 4 | 0 |
| 2 | D4 二分、二分休止 | 2, 2 | 0, 2 |
| 3 | E4 四分、F4/G4 八分、A4/B4/C5/D5 十六分、四分休止 | 1, 1/2, 1/2, 1/4, 1/4, 1/4, 1/4, 1 | 0, 1, 3/2, 2, 9/4, 5/2, 11/4, 3 |
| 4 | G4 附点四分、A4 八分、B4 二分 | 3/2, 1/2, 2 | 0, 3/2, 2 |

## 3. Phase 1 核心测试矩阵

下面“显式参数”表示测试输入必须写明策略，不是产品已经决定默认值。

| ID / 规则 | 输入或构造方式 | 精确预期/验收 |
| --- | --- | --- |
| C01 / R01 | FX01 解析 | pitchNumber `[60,62,64,65,67,69,71,72]`；保留 8 个音符和 2 小节 |
| C02 / R01,R04 | FX02，以 G4 为基准主音 | degree `[1,2,3,4,5,6,7,1]`；alteration 全 0；octaveShift `[0,0,0,0,0,0,0,1]`，跨 C5 不提前升八度 |
| C03 / R03,Q1 | FX03，显式 natural-minor 与 A4 基准 | pitchNumber `[69,71,72,74,76,77,79,81]`；degree 同 C02；alteration 全 0；最后一音 octaveShift=1 |
| C04 / R04,Q1 | FX03，若批准 major-intervals 策略 | 同一音高输入；alteration `[0,0,-1,0,0,-1,-1,0]`，绝不变成 6=A。只实现批准策略时不要求同时支持另一套 |
| C05 / R01 | FX04 | pitchNumber `[61,61,60,66,66,65,70,71]`；degree `[1,2,1,4,4,4,7,7]`；alteration `[1,-1,0,1,1,0,-1,0]` |
| C06 / R01 | FX02 第 7 音改成 F5、alter=0、natural | 实际 pitchNumber=77；G 大调为降 7（alteration=-1），不能因为源 natural 而当作未变的 7 |
| C07 / R01 | C 大调同小节 F♯4 后接 F4，后音省略 alter 和 accidental | 后音为 F 自然（65），不继承前音实际音高；目标简谱是否画还原号由 Q3 决定 |
| C08 / Q3 | 单小节 F♯4 F♯4 F4 F4，均四分，显式 measure 策略 | 语义偏移 `[1,1,0,0]`；显示符号 `[sharp,null,natural,null]` |
| C09 / Q3 | 前一小节以 F♯ 结束，下一小节 F 自然/F♯ | 新小节 F 自然不需要还原号，第一次 F♯ 需要升号；不同 octaveShift 的状态互不污染 |
| C10 / R04,Q2 | C4 基准：B3、C4、B4、C5 | `(degree,octaveShift)` = `(7,-1),(1,0),(7,0),(1,1)`；用 floor 而非向零截断 |
| C11 / R04 | C4 基准：B♯3 与 C4 | pitchNumber 同为 60；分别是 `(7,-1,+1)` 和 `(1,0,0)`，不把同音异名合并 |
| C12 / R02,R05 | FX05 | durationQ/onsetQ 与上表一致；8 分/16 分的减时线分别 1/2 层；附点计数不成为八度点 |
| C13 / R02 | FX05 二分休止及四分休止 | 模型仍恰好 2 个 RestEvent，durationQ 分别 2 和 1；绘图拆片不增加音乐事件数 |
| C14 / R02 | 第二小节将 divisions 从 4 改成 8、同小节所有 duration 加倍 | 正规化 durationQ 与原谱一致；验证有效 divisions 更新，不误继承旧值 |
| C15 / R03 | 去掉首小节 mode 或整个 key | Parser 保留 unknown/null，转换返回 needs-decision；手动主音/调式完整输入后可继续，不猜 C 大调 |
| C16 / Q4 | FX01 手动解释为 G 大调，以 G4 为基准 | 在“只改表示”提案获批后，pitchNumber 和 duration 不变；degree `[4,5,6,7,1,2,3,4]`；F4 alteration=-1；前四音 octaveShift=-1 |
| C17 / R02 | duration 为 0、负数或 divisions 为 0 | 明确 invalid；不能除零、丢音或用默认四分音符替代 |
| C18 / R02 | duration=4、divisions=4，但 type=half | `unsupported / UNSUPPORTED_NOTATED_DURATION`；不能自动二选一忽略冲突 |
| C19 / R02 | 完整 4/4 小节只留三个四分音符，或增加第五个 | 小节总时值错误，转换不返回成功；implicit 弱起另报当前不支持 |
| C20 / R04 | 同一 Score 与 options 连续转换两次 | 深相等、输入未被修改；全部源事件的 id、时值和顺序保存 |

C03/C04/C08/C09/C10/C16 的默认交互仍受 Q1–Q4 决策约束。未批准的可选策略无需提前实现；测试应记录当前采用哪种规则，不设无意义的 skip 来伪装阶段达标。

## 4. 导入与支持范围的负向测试（Phase 1 创建）

| ID | 明确输入构造 | 应有结果 |
| --- | --- | --- |
| I01 | FX01 去掉最后一个 `</score-partwise>` | INVALID_XML，无旧简谱残留 |
| I02 | 将根改为 score-timewise / opus / 普通 `<html>` | unsupported 根类型 / 非 MusicXML，不尝试猜结构 |
| I03 | 给第二音加 chord；或第二音 voice=2；或加入第二 part / staff=2 | UNSUPPORTED_POLYPHONY，诊断源位置；绝不只取第一声部 |
| I04 | 插入 backup 或 forward | unsupported；时间轴不能直接平铺 |
| I05 | 将 alter 改为 0.5；或加入 transpose、grace、time-modification | 对应 unsupported 代码，不四舍五入、不变速或移调猜测 |
| I06 | 加入 tie/tied、repeat/ending、曲中 key/time 变化 | 当前阶段 unsupported；不能丢掉延音/反复信息而声称忠实转换 |
| I07 | MXL 缺 container、缺首个 rootfile、首个入口文件不存在 | 三种可区分诊断；不回退到任意 XML |
| I08 | 首个 rootfile 位于 `scores/`，额外放一个无关 XML 排在前面 | 仅 container 所指主谱生效，语义与 FX01 一致 |
| I09 | rootfile 路径为 `../x.xml`、`/x.xml` 或 URL | 非法路径拒绝，无远程访问 |
| I10 | 畸形 ZIP、条目>100、输入>10 MiB、输出>20 MiB、事件>10,000 | 对应限额/格式错误；无截断后伪成功。解压测试须证明超限前中止 |
| I11 | 带常见外部 DOCTYPE 的 FX01；另一个版本带内部 ENTITY 声明 | 前者剥离后可本地解析且无 DTD 请求；后者拒绝 |
| I12 | credit-image 或 link 指向测试远程地址 | 不发起网络请求；不支持的视觉资源有提示，OSMD 收到安全检查后的内容 |
| I13 | 非 UTF-8 声明/字节，或 `.mxl` 扩展名却是纯 XML | 明确当前编码/格式限制，不悄悄以乱码继续 |

负向变体宜由测试使用固定 fixture 做局部修改，测试代码明确修改内容，不依赖手工临时文件。存在明确复用需求时再保存独立反例文件；Phase 0 不预造海量样例。

## 5. 布局、浏览器及未来验收

- L01：相同语义、宽度和 metrics 得到相同场景；每个事件有对应图元，音符字形不与附点、变音号或八度点重叠。
- L02：固定页面宽度下只在小节之间换行；小节不可容纳时给明确诊断，不裁去最后几个音；重新缩放不改变 degree、durationQ、eventId。
- L03：用 FX05 验证减时线层数、附点右侧位置、增时线数量及休止拆片；截图检查与语义断言同时保留。
- E01：上传三个扩展名均成功；显示当前文件名、原始五线谱、简谱及调性来源。
- E02：有效文件→无效文件清除旧结果；连续快速导入 A/B，延迟完成的 A 不覆盖 B；OSMD 异步渲染也受此规则约束。
- E03：页面静态资源就绪后断网，全部正常样例仍可处理；捕获请求，谱面、文件名、远程 DTD/图片没有出站。
- E04：手动选择主音/调式及八度参考符合最终决策，取消覆盖可恢复原谱解释；unknown 状态给出明确选择提示。
- E05：320px 与 1280px 视口可读取控件、诊断，谱面滚动/换行不丢内容；键盘可触达文件和配置入口，SVG 有标题与文本说明。
- Phase 2：新增每个调号、2/4、3/4、6/8、弱起及延音线均先增加手工结果，不自动扩张 Phase 1 的通过声明。
- Phase 3：音高/时值编辑、撤销重做、保存恢复后的 Score 深相等；原始 XML 不变，原谱面板明确标注“原始”。
- Phase 4：PNG 尺寸/透明度、PDF 页数/纸张/边距、字体字形、长谱换页及跨页符号实测；导出与当前简谱同源且无遗漏。

## 6. 本阶段校验方式与报告边界

从根目录运行 `python scripts/check_phase0_fixtures.py`。检查脚本从独立 expected.json 读人工期望，不生成期望；验证结构、单旋律约束、原始拼写/音高/时值、type/dot、属性继承、小节完整性、文件别名与压缩包入口。

这是 Phase 0 脚本的验证边界：它不启动 OSMD，不做 MusicXML XSD 全量验证，也不替代 Vitest/Playwright。应用现已创建，当前阶段验证记录见下；PDF 仍不可导出。

## 7. Conversion Engine 实测验收（2026-11-06）

所有测试显式传入显示策略，无跳过用例或隐含默认。先运行未实现入口确认断言失败，再实现规则并回归。

| 规则与风险 | 自动化证据 |
| --- | --- |
| R01/R03/R04：大小调、全部 -7…7 调号、同音异名、字母八度边界、手动主音、两种小调基准、未知调式与微分音 | `tests/unit/conversion/pitch.test.ts` |
| Q3：重复省略、还原、跨小节重置、按级数+八度隔离、重升重降、逐音模式、源 accidental 与目标符号不同 | `tests/unit/conversion/accidentals.test.ts` |
| R02/R05：whole 至 64th 的 0/1/2 附点、长短休止、非 4/4 全小节休止、错位全小节休止、缺失/冲突 type | `tests/unit/conversion/rhythm.test.ts` |
| 单旋律选择、保留 voice 内空隙/空小节、拒绝和弦/重叠、缺失配置、完整小节长度、弱起、冻结输入、可重复与 JSON 序列化 | `tests/unit/conversion/convertScore.test.ts` |
| 同小节/跨小节/延音链、异名同音、续音变音状态、孤立/重复端点、不同音高、跨休止/时间空隙 | `tests/unit/conversion/ties.test.ts` |
| 五份独立 fixture、三种文件格式等价、Parser backup/forward 到选定 voice、曲中调号变化、tie/tied 双来源与冲突、特殊延音拒绝 | `tests/integration/import/convertImportedScore.test.ts` |

引擎专项共 6 个测试文件、76 项用例；其中类型/附点和大小调调号表在单项内另有参数组合。每条规则使用固定的人工预期；没有以引擎输出更新快照作为验收。测试数量不代表穷尽所有 MusicXML 文件，也不是 XSD 兼容性声明。

当前阶段不增加 SVG、OSMD 或 UI 行为，因此不把原有文件上传 E2E 当作简谱预览已完成的证据。下一阶段必须新增双谱与策略控件的浏览器验收。

本阶段最终验证：`npm test` 为 17 个文件、202 项全部通过（本轮新增 76 项）；`npm run build` 的 TypeScript 检查和 Vite 生产构建通过；`python scripts/check_phase0_fixtures.py` 验证 5 份主样例、12 小节、46 个事件与 2 种包装别名通过。本轮未重跑无行为变化的文件上传 Playwright 用例，没有新增依赖。

## 8. 编辑器验收（2026-11-07）

本轮新增 28 项 Vitest 用例及 4 项浏览器用例。用户已确认时值编辑采用“小节内顺移，欠拍/超拍提示，不自动跨小节搬移”。

| 验收要求 | 实际证据 |
| --- | --- |
| 双栏预览，原始五线谱只读 | Edge 实际渲染 OSMD SVG；编辑前后原谱容器内容相同 |
| 自研简谱选择 | 点击/Tab+Enter 选择，aria-pressed 和模型 selectedId 一致；变音、八度点、附点、减时线、增时线、延音弧有断言 |
| 音高、八度、时值修改 | 原模型不变；工作模型准确更新；延音音组一次修改；时值按有理数顺移、保留原间隙和其他小节 |
| 撤销重做 | 数据、参数及派生简谱恢复；Ctrl+Z 实测；新编辑清除 redo，失败/no-op 不占历史 |
| 调性重算 | 原谱与手动主音、两种小调基准可配置；未知调性可通过手动设置恢复；调性变更可撤销 |
| 实时更新和错误恢复 | 每次音符修改重算并绘制；欠拍/超拍显示真实预览与警告；换文件/失败输入清除旧编辑会话 |
| 本地处理与适配器生命周期 | 断网后 MXL/原谱/转换可运行且无新请求；延迟旧加载不能覆盖新谱，卸载会清理 |
| 响应式与视觉复核 | 1440px 双栏、390px 上下排列；320px 长文件名无页面横向溢出；宽乐谱在面板内滚动 |

执行命令：`npm test`、`npm run build`、PowerShell 中 `$env:PLAYWRIGHT_CHANNEL='msedge'; npm run test:e2e`。最终 230/230 Vitest、10/10 Playwright 通过。浏览器测试使用生产构建，已人工查看 `test-results/editor-desktop.png`、`editor-mobile.png` 和 `editor-rhythm.png`；截图是本地验收产物，未上传。

限制：多 voice 共用小节或小节内部属性变化时暂不允许时值顺移；出版级连线/长休止拆分、保存、导出和播放未实现。OSMD 增加了主包体积，构建成功但保留大 chunk 提示。详细接口和限制见 [EDITOR.md](EDITOR.md)。
