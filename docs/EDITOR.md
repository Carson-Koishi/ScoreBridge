# ScoreBridge 编辑器阶段

> Phase 7 更新：time-modification 与 tuplet 起止现已保存；转换支持明确边界、同小节等时值无附点 3:2 / 6:4 连音。含连音小节暂禁止时值/附点编辑。详见 [Phase 7](PHASE7_TUPLETS.md)；本更新覆盖下文早期版本的一律拒绝描述。
设计于 2026-11-06，实施与验收更新于 2026-11-07。已实现双栏预览、简谱选择、音高/八度/时值编辑、撤销重做、调性重新转换。左侧 OSMD 只读原始 MusicXML，右侧自研 SVG 显示当前工作副本。

## 已确认的编辑合同

用户选择：时值修改在当前小节内顺移后续音符，显示欠拍/超拍，不自动跨小节搬移。

- 音高编辑修改 step/alter/octave，延音连接的音符同步修改，以一个撤销步骤记录。
- 时值编辑修改 type/dots 和精确 durationQ，保留已有事件间隙，更新后续起点与小节长度。跨小节不搬运音符、不补休止、不猜新音。
- 多 voice 同小节或小节内属性变化的时值重排暂拒绝，避免改变其他声部/调性边界；音高仍可在可转换的单音 voice 中修改。
- 原始 XML、导入文件和原谱模型不变；工作 ScoreDocument 是编辑唯一事实来源，JianpuDocument/SVG 是派生结果。
- 转换增加显式编辑预览参数：拍数不匹配时返回当前真实简谱和警告，普通转换仍保持严格拒绝。绝不把非弱起小节改成 implicit 来绕过校验。
- 撤销/重做保存不可变工作模型、转换参数和选中项；新编辑清除重做，换文件清空全部历史。
- 最多保留 100 步历史；选中音符不单独占用撤销步骤，失败及无变化的编辑也不占用历史。初次确认参数建立会话起点，后续参数调整可撤销。
- 调性/小调基准/八度参考/变音策略先通过可见表单明确应用；推荐表单值不视为已批准产品默认。之后应用参数作为可撤销操作。

## 模块与顺序

1. `core/editing`：纯编辑命令和时间轴不变量；先单元测试。
2. `state/editorStore.ts`：会话、工作模型、配置、选择、历史和派生转换。
3. `core/layout` + `renderers/svg`：确定性小节布局，SVG 数字、变音、八度点、附点、时值线和延音弧。
4. `adapters/osmd`：只接收检查后的原始 Document，隔离加载、渲染、尺寸监听和错误。
5. `features/editor`：双栏、调性表单、音符属性面板、历史按钮、诊断。
6. 集成/Playwright：真实文件导入、两侧 SVG、选择编辑、历史、调性、错误恢复、窄屏和无外部请求。

## 本阶段布局范围

按小节换行；很宽的小节允许在面板内横向滚动，不裁掉音符。目标音级来自引擎，布局不推断音高。长休止以 0 加时值说明保留语义，暂不宣称出版级休止拆分；短音符逐音减时线，尚无按拍共用连线。跨行延音用行末/行首两个弧段表示。

验收以真实模型变化及 SVG 语义断言为主，截图复核布局。PDF/PNG、音符增删、播放、持久化保存和完整制谱编辑器不在本阶段。

## 实际接口与依赖

- `editEvent(score, selection, eventId, patch)` 返回新 ScoreDocument 或诊断；不修改原始对象。patch 分为 pitch 和 rhythm。cursorMoves/source 保留为导入来源记录，编辑后不能再执行旧游标指令。
- `convertScore(score, options, { allowIncompleteMeasures: true })` 只供编辑预览使用：保留真实的 implicit、durationQ 和 nominalDurationQ，同时返回拍数警告。省略第三个参数仍为严格转换；其他音高、复调、延音错误不会被降级。
- `createEditorStore(score)` 管理当前不可变模型和参数；每个导入 File 建立独立 store。替换、移除或读取错误后不会复用旧会话。
- `layoutScore(jianpu, width)` 是纯函数；SVG 组件只画场景和处理选择，不重复推导音级。宽屏两栏，窄屏上下排列，宽小节在对应面板内滚动。
- 新增唯一直接依赖 `opensheetmusicdisplay@2.2.1`，已锁定版本。适配器传检查后的 Document 克隆，禁用 OSMD 自动 resize，以 ResizeObserver 管理重绘；清理监听、动画帧和旧容器，旧异步加载不能污染新谱。依据 [OSMD 官方类型与生命周期说明](https://opensheetmusicdisplay.github.io/classdoc/classes/OpenSheetMusicDisplay.html)。
- OSMD 静态随应用加载，静态资源就绪后原谱/转换/编辑可断网运行。当前生产主包约 1.83 MB（gzip 约 498 KB），Vite 会提示较大 chunk；没有隐藏该提示，也没有为本阶段引入额外拆包/缓存系统。

## 自动化验收范围

- `tests/unit/editing/`：音高/八度、整组延音编辑、所有开放时值和附点、休止、原空隙、顺移范围与拒绝边界。
- `tests/unit/state/editorStore.test.ts`：工作副本、派生简谱、选中项、参数和历史一致；新编辑分支、失败/no-op、新会话。
- `tests/unit/layout/` 与 `tests/integration/ui/JianpuScore.test.tsx`：坐标确定性、不裁切、跨行延音、极高音选框间距、不同点线字形和键盘选择。
- `tests/integration/ui/Editor.test.tsx`：真实输入到界面编辑链路；OSMD 用测试替身隔离，实际 OSMD 正确性由浏览器测试验证。
- `tests/integration/ui/OriginalScoreView.test.tsx`：延迟加载旧谱、换谱/卸载清理、Document 克隆和加载失败。
- `tests/e2e/editor.spec.ts`：真实 Edge 中 OSMD SVG、自研 SVG、修改、撤销/重做、键盘、调性、MXL、未知调性恢复、窄屏和无网络请求。

2026-11-07 最终结果：全量 230 项 Vitest、10 项 Playwright 全部通过，`npm run build`（含 TypeScript 检查）通过。桌面、手机和节奏谱截图已实际查看，保存在 `test-results/editor-desktop.png`、`editor-mobile.png`、`editor-rhythm.png`。当前没有 PNG/PDF 导出按钮，这些文件是自动化验收截图。
