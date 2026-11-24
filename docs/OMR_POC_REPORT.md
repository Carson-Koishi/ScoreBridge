# ScoreBridge Phase 8A 实验报告 · 2026-11-11

**已完成离线识谱、浏览器模型探针和现有编辑导出链路的实测。完整浏览器识谱暂未达到产品接入条件。** 可复现的工作方式为本机 CLI 读谱、生成 XML/MXL、用户确认调性、在 ScoreBridge 校对并导出。现有产品的图片/PDF 输入入口尚未开放。

## 同图对照与独立复核

三首原创旋律各渲染为清晰图、模拟扫描图、模拟拍摄图。三首的参考事件数为 8、8、14，九图共 90 个参考事件。单页图像 PDF 另计 8 个事件。所有参考均来自原始 XML，与识别器输出独立。

| 实验 | 原始文件结果 | 对照结果 |
|---|---|---|
| Audiveris，9 图 + 单页 PDF | 10/10 生成 MXL，10/10 安全导入并解析 | 98 个参考事件的音高/休止与时值吻合；提供参考调性后 10/10 可严格转换，各位置音级、八度、变音、时值、起点及小节号吻合 |
| homr，同一批输入 | 10/10 生成 XML，10/10 安全导入并解析 | 相同的 98 个事件吻合，人工提供调性后 10/10 可严格转换 |
| oemer，清晰 C 大调 | 旧版运行时开始真实推理，单张 300 秒到期 | 未产出，质量指标无分母 |
| 浏览器 PDF 第 2 页 | 本地 PDF.js 栅格化，Edge 输出再交本机 homr | 8/8 音高或休止及语义时值吻合，手动指定 G 大调后 8 个简谱事件吻合 |
| 编辑与导出 | Edge 断网导入同一 C 大调真实 homr 结果，显示 OSMD 与 8 个简谱事件 | 修改首音、撤销，下载并检查单页 PDF 与 PNG；捕获的 XML 用于回归，推理由独立 CLI 实验验证 |

以上两个引擎在十个输入上直接跟随输出谱调性均返回 needs-decision。已知参考调性是有辅助的验收场景，不能记为自动识调。精确事件精确率/召回率只衡量“音高或休止 + 时值”的序列对齐。未计算带位置标注的光学符号检测精确率、全谱符号覆盖率或通用识别率。逐项错音、漏音、多音、错时值、小节差异、参考/输出事件及诊断见[原始审计](../qa-results/phase8a/pipeline/summary.json)。

## 外部完整作品

另取现有语料库中 Tom Potter 奉献至公版的三份单页作品 PDF，与独立原始 MusicXML 配对。原版 PDF 栅格化为页面，**真实作品、数字排印来源**；没有将其计为实体扫描或实际手机拍照。[来源及许可](../tests/fixtures/compatibility/round2/sources.json) · [页面散列和尺寸](../qa-results/phase8a/external/manifest.json)

| 同一 144 DPI 输入 | homr 音高/休止与时值 | 严格转换（跟随识别调性） | Audiveris |
|---|---:|---|---|
| Takai-Yama | 46/46 | 需要确认调性 | 未完成页面识别 |
| Sakura-Koto | 51/51 | 需要确认调性 | 未完成页面识别 |
| Suiryo-Bushi | 105/105 | 拒绝，首小节长度与拍号不一致 | 未完成页面识别 |

Suiryo-Bushi 的参考谱从弱起小节 0 开始，识别输出首小节为 1。音符序列匹配仍不足以保证可用简谱。使用由原始参考 XML 得到的调性后，Takai-Yama 的 46 个和 Sakura-Koto 的 51 个简谱事件逐位置吻合；Suiryo-Bushi 仍被严格转换器拒绝。实验没有更改 XML 绕过小节校验。

**预处理对照。** Takai-Yama 的 144 DPI 栅格上，Audiveris 报谱线间距约 10 像素并建议提高分辨率。从同一源 PDF 重渲染到 300 DPI 后，Audiveris 输出 MXL，46/46 事件吻合，homr 同样为 46/46。对 144 DPI 图施加灰度阈值 160 后 homr 仍为 46/46，此例没有收益。保留原图、处理图和原始识别文件。阈值处理不作为产品默认。[300 DPI 对照](../qa-results/phase8a/logs/audi-300dpi.log)

## 验收及限制

- homr 离线负例实际运行了空白 PNG、截断 PNG 和损坏 PDF，分别以退出码 1、2、1 结束，均未生成 XML。空白页日志明确未找到音头或谱号。[负例日志](../qa-results/phase8a/logs/negative.log)


- 已实现的实验工具包括配对素材生成、源 XML 独立预期、错音/漏音对齐、有限时间和内存监控的 CLI、真实 ONNX Worker 推理以及逐文件管线审计。
- 浏览器内整页生成 MusicXML、原图与识别谱确认页面、完整异常/取消覆盖、持续内存稳定性、原生 CUDA 性能及真实移动设备仍未验收。实验使用本地资源，未调用远程识谱 API。回环资源加载不代表生产环境全链路隐私验收。
- 目前有 3 首独立合成曲、3 份外部完整作品。实体扫描、真实手机照片的配对样本不足，不能给出相应质量指标。没有音符级置信度证据，亦未虚构人工修复时间。
- 全量 Vitest 在模型与测试并发争用资源时首次有 6 个 worker 错误；保留原日志。限制为 2 个 worker 后 **38 文件、376 项全过**，包括原 370 项及 6 项新增评估测试。生产构建含 TypeScript 通过，仍有既有分包体积警告。Edge 新增真实文件的编辑/导出用例 1 项通过。[测试日志](../qa-results/phase8a/logs/final-vitest-bounded.log) · [构建](../qa-results/phase8a/logs/final-build.log) · [实际导出](../qa-results/phase8a/editor-export/)
- 基线比对显示原有生产源文件和依赖锁文件保持一致；编译缓存因构建刷新。第三方代码、模型、Python 环境和浏览器实验包位于 qa-results/phase8a，未放入产品 dist。

## 复现与决策

在项目根目录运行 `node scripts/phase8a/pipeline-audit.mjs` 可复核本机保存的识别文件。实验依赖和上游模型需按固定版本准备，原始模型来源与 SHA-256 见[下载记录](../qa-results/phase8a/model-downloads.json)。使用 `npm test -- --maxWorkers=2` 和 `npm run build` 检查回归；设置 PLAYWRIGHT_CHANNEL=msedge 后运行 `npx playwright test --config scripts/phase7/playwright.config.ts omr-interchange` 可复现真实文件到导出的链路。

建议保持现有网页，先对真实手机照片和实体扫描做盲测；若优先提供可用功能，评估“用户主动运行的一次性本地识谱工具 + 导入 MusicXML”。将引擎与产品一起交付前须确认安装体验及许可；若要求纯浏览器，则优先解决权重授权和完整语义解码。[架构决策](OMR_ARCHITECTURE_DECISION.md) · [引擎对照](OMR_ENGINE_EVALUATION.md) · [素材](OMR_DATASET_MANIFEST.md) · [许可](OMR_LICENSE_REVIEW.md) · [已知限制](OMR_KNOWN_LIMITATIONS.md)
