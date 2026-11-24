# ScoreBridge

**当前开发版（2026-11-17）**支持 MusicXML / XML / MXL 转简谱、编辑及 PDF/PNG 导出。首页的“校对图片识谱结果”可打开原始图片或 PDF 指定页，并与已有的 MusicXML 识谱结果并排对照。图片和 PDF 的自动识谱尚未接入网页。最近一轮验证通过 381 项单元与集成测试、5 项 Edge 浏览器测试及生产构建。详见 [PDF 校对进度](docs/PHASE8C_PDF_PROGRESS.md)和 [识谱实验记录](docs/OMR_POC_REPORT.md)。

> **Phase 7：常见连音组（2026-11-10）** 新增明确起止、同小节、等时值、无附点的 3:2 三连音 / 6:4 六连音转换与 SVG 括线，覆盖分页和 PDF/PNG 导出。含连音小节暂锁定时值/附点编辑，可编辑音高、八度并撤销重做。嵌套、跨小节、混合时值、缺少分组边界仍明确诊断。新样例为人工构造，尚未完成各制谱软件真实连音导出兼容性验证。详见 [Phase 7 范围](docs/PHASE7_TUPLETS.md)与[验收报告](docs/PHASE7_REPORT.md)（368 项 Vitest、三个浏览器各 32 项通过）。

> **Phase 6 最新续验（2026-11-09）：** 累计37份兼容性文件；新增4份完整旋律核对通过、1份和弦文件正确拒绝。固定语义预期累计705事件，覆盖实际弱起/延音、XML显式小调及外部Finale来源MXL。完整说明、限制与最新测试结果见[第二批报告](docs/PHASE6_ROUND2_REPORT.md)。这不等于四种软件全面兼容。

本地发布候选版：**1.0.0-rc.1**。2026-11-09 完成候选版验收；Edge、WebKit、Firefox 均已实测。Firefox 使用项目独立浏览器目录运行。

> Phase 6（2026-11-09）：新增真实导出兼容性语料：四种软件各6份，共24份外部软件测试谱；另6份社区样例及2份明确标注的人工MXL包装。19份源文件建立独立语义预期；完整原始谱面核对14份。已修复Sibelius整小节休止误拒绝和Finale小数拍号错误分类。**不等于真实完整作品或四种软件所有版本均已验证。** 详见[兼容性矩阵](docs/COMPATIBILITY_MATRIX.md)、[Phase 6报告](docs/REAL_WORLD_TEST_REPORT.md)、[问题清单](docs/COMPATIBILITY_ISSUES.md)。下文Phase 5数量保留为历史验收记录，Phase 6测试结果为历史记录，当前连音组增量结果见Phase 7报告。


浏览器本地的 MusicXML 乐谱工具，目标是五线谱到简谱的转换、预览、校对、编辑及 PDF/PNG 导出。

**当前已实现：本地导入、独立 Parser/Conversion Engine、双谱预览与单旋律编辑器。** 左侧使用 OpenSheetMusicDisplay 显示只读原始五线谱，右侧使用自研 SVG 简谱。支持音符选择、音高/八度/时值修改、撤销重做和调性重新转换。已支持 A4 多页预览与 PDF/PNG 本地导出，2×/3× 分辨率；PDF 为图像型，多页 PNG 下载为 ZIP。可恢复工程保存、播放及完整制谱编辑尚未实现。

## 启动

需要 Node.js 22.12+；本次实际运行环境为 Node.js 24.18.1、npm 11.16.0。

```shell
npm ci
npm run dev
```

打开终端输出的本地地址，通常为 `http://127.0.0.1:5173`。生产构建：

```shell
npm run build
npm run preview
```

页面资源加载完成后，导入过程不需要网络。没有上传接口、账号或后端，也没有 localStorage 持久化；刷新/关闭页面会清空当前文件。尚未实现 PWA 离线安装。

## 当前功能

- 点击、键盘或拖放选择单份乐谱；可移除、取消读取、更换并重复选择同一文件。
- MXL 通过 `META-INF/container.xml` 的首个 rootfile 读取主谱，支持包内子目录。
- XML 进行 UTF-8、格式和 partwise 根元素检查，保留原始内容，剥离外部 DTD/资源引用的检查副本不用于 HTML 渲染。
- 10 MiB 输入、100 个公开 ZIP 文件表条目、20 MiB 主 XML、64 KiB container 限额；主文档分块解压，在累计输出超限时停止保留内容。全部附加入口也受总解压预算约束，预算检查后执行真实 CRC32 校验；不接受重复入口、ZIP64、多卷或 SFX。
- 明确提示扩展名错误、空文件、编码错误、XML/ZIP 损坏、缺失入口、非法路径和超限。失败清除旧结果，新任务不会被旧任务覆盖。
- Tailwind CSS 响应式界面，shadcn/ui Button/Alert，Zustand 管理内存导入会话。

**成功读取不代表音符可转换。** 导入后先确认声部与记谱设置，点击“启用简谱编辑”；随后点击简谱数字，在属性面板修改。调性设置需点击“应用调性设置”，音符属性即时生效。Ctrl+Z 撤销，Ctrl+Shift+Z / Ctrl+Y 重做；焦点在输入控件时保留控件自身的快捷键行为。时值只在本小节内顺移，欠拍/超拍有提示，不自动搬到下一小节。更换文件或刷新会清空工作副本及历史。

编辑合同、限制与测试见 [编辑器文档](docs/EDITOR.md)。解压限制见 [导入实现说明](docs/PHASE1_IMPORT.md)；Parser 的模型和不支持项见 [Parser 文档](docs/MUSICXML_PARSER.md)。

Parser 支持 part/measure、pitch/duration/type/dot、key/time/clef 与属性继承；所有 onset/duration 使用精确有理数。backup 回退、forward 留出时间空隙，chord 保留同起点成员。选择 voice 必须指定 partId，筛选后不重排时间，也不丢弃同 voice 中的和弦。

转换引擎支持大小调、首调音级、升降/还原/重升重降、八度点、whole 至 64th、单/双附点、休止和延音连接；另支持限定的三连音/六连音（见 Phase 7）。规则通过公式与状态机计算，无 AI 或网络依赖。小调基准、参考八度和变音策略必须显式传入；遇到未知调性或不支持的复调会返回诊断。调用示例和限制见 [转换引擎文档](docs/CONVERSION_ENGINE.md)。

## 项目结构

```text
src/
  app/                 首页装配
  adapters/import/     文件读取、XML 外壳检查、MXL 解包、限额及错误
  adapters/export/     本地 SVG 栅格化、PDF/ZIP 与下载
  adapters/osmd/       只读原谱、加载与清理隔离
  core/model/          ScoreDocument、JianpuDocument、有理数时间、voice 筛选
  core/musicxml/       独立 Parser、属性时间轴、音符与游标处理
  core/conversion/     调性、音级、八度、变音、节奏和延音线
  core/editing/        不可变音符编辑、延音音组、精确时值顺移
  core/layout/         确定性小节布局、完整元数据换行、A4 分页与延音弧
  renderers/svg/       自研数字/点线字形与可选中 SVG
  features/import/     上传、文件信息、错误恢复、使用指南
  features/export/     分页预览、分辨率、取消和过期结果保护
  features/editor/     双谱、参数表单、音符属性与诊断
  state/               Zustand 导入会话、编辑工作副本、撤销重做
  components/ui/       shadcn/ui 组件
  lib/                 样式工具
  types/               JSZip 公开 API 的类型补充
tests/
  fixtures/musicxml/   五类短谱、两种包装变体及人工期望
  integration/         文件/MXL 导入与界面测试
  unit/                状态一致性与解压流限额测试
  e2e/                 真实浏览器流程
docs/                  产品、架构、转换规则与阶段记录
scripts/               Phase 0 样例检查
```

关键版本已经精确写入 `package.json`，依赖树见 `package-lock.json`：React 19.3.1、Vite 8.3.6、TypeScript 7.0.2、Tailwind 4.3.4、Zustand 5.0.16、JSZip 3.10.2、Vitest 5.1.0、Playwright 1.64.1。

## 测试

```shell
npm test
npm run typecheck
npm run build
```

浏览器测试使用生产构建，先执行 `npm run build`。标准 Chromium 路径：

```shell
npx playwright install chromium
npm run test:e2e
```

若 Windows 已安装 Microsoft Edge，可以复现本次验证而无需下载额外浏览器：

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run test:e2e
```

`test:e2e` 会自动启动/停止 `127.0.0.1:4173` 的预览服务，要求该端口可用。测试覆盖键盘选择、MXL 主谱、错误恢复、原生拖放、断网且无出站请求、320px 窄屏与长文件名。截图与失败诊断写入被 Git 忽略的 `test-results/`。

既有静态样例另行检查：

```shell
python scripts/check_phase0_fixtures.py
```

Python 检查只证明输入素材一致，不替代产品测试；任何导入测试通过都不等于音乐转换正确。

2026-11-09 最终验收：

| 检查 | 结果 |
| --- | --- |
| Vitest | 29 个文件、262 项通过 |
| TypeScript / 生产构建 | 通过 |
| Edge / WebKit / Firefox | 各 19 项端到端测试通过 |
| Firefox 运行环境 | 默认缓存启动失败；项目独立目录启动及全部测试通过 |
| 实际压力验收 | 200 小节/800 音符/20 页 PDF 与 PNG ZIP；4 页 3× 密集跨页延音 |

多浏览器测试（先安装相应浏览器）：

```powershell
npx playwright install firefox webkit
$env:PLAYWRIGHT_BROWSER='webkit'
npm run test:e2e
npm run test:e2e:firefox       # 自动安装/使用项目独立 Firefox，再运行全套测试
npm run qa:stress              # 自行启动 4176 的生产预览，使用已安装 Edge
npm run licenses               # 从锁定运行依赖整理分发声明
```

`qa:stress` 输出本地 `qa-results/`，测试图像与导出物不上传，不作为应用假数据。完整失败和未覆盖记录见 [最终 QA 报告](docs/FINAL_QA_REPORT.md)。

## 设计文档

- [本次 Phase 1 导入范围与实现边界](docs/PHASE1_IMPORT.md)
- [MusicXML Parser 接口与时间轴合同](docs/MUSICXML_PARSER.md)
- [产品范围与后续阶段验收](docs/PRD.md)
- [模块边界与整体 Demo 方案](docs/ARCHITECTURE.md)
- [转换规则及未决音乐约定](docs/CONVERSION_RULES.md)
- [完整测试设计](docs/TEST_CASES.md)
- [静态样例说明](tests/fixtures/musicxml/README.md)

## 导出使用说明

1. 打开一份 UTF-8 MusicXML/XML/MXL，读取后确认 Part、voice、小调记法、参考八度和变音显示策略。
2. 点击“启用简谱编辑”，对照左侧只读原谱；简谱音符可点击或触摸选择。
3. 修改后检查诊断。欠拍/超拍会阻止导出，可校正或撤销；不支持的结构不会被静默改写。
4. 切换“分页预览”检查排版；长标题与 Part ID 会完整换行并推动后续谱面，极长元数据可续页。
5. 选择 2×/3× 后导出 PDF 或 PNG。PDF 为 A4 高清图像；PNG 单页直接下载，多页自动打包 ZIP。1×目前不提供。
6. 导出期间可以取消；编辑或换谱会使旧任务失效。导出文件是最终谱面，不是可以恢复的编辑工程。

## 已知限制

- 首版面向选定单旋律；复调和弦、装饰音、范围外连音组、移调乐器、微分音等不支持。歌词、力度、反复等尚未进入简谱排印，会显示诊断。
- 长休止、节奏分组和间距是基础排版，非出版级制谱；原谱只读。无工程保存/自动保存、播放、MusicXML 回写、MIDI 或 OMR。
- PDF 为栅格图，不能选中其中的音符或文字。使用系统字体，不捆绑商业字体文件；不同系统可能略有字体差异。
- 导出最多100页，单页1600万像素，保留PNG/最终文件各限128MiB，标题与声部元数据共限100000字符；超限明确报错。这不是所有设备总内存上限承诺。
- 经过实测的是 Windows Edge、Playwright WebKit/Firefox、模拟视口/触摸；没有真实 iOS/Android 或实体打印证明。
- 应用与大型依赖已拆分缓存，OSMD 大 chunk 警告仍存在；首次资源加载完成后可断网处理，但尚无 PWA。

## 许可与发布

项目采用 [MIT License](LICENSE)，版权标注 ScoreBridge contributors。第三方软件保持各自许可：JSZip 选择 MIT 分支，OSMD 为 BSD-3-Clause。详见 [依赖及字体核对](docs/DEPENDENCY_LICENSES.md) 与 [完整第三方声明](public/THIRD_PARTY_NOTICES.txt)，声明随 dist 分发。简谱使用系统字体；OSMD/VexFlow 字形的上游声明一并保留。

当前未初始化 Git，`private:true` 防止意外 npm 发布。本次没有推送远程、创建公开 Release 或部署生产网站。正式公开发布前核对贡献者署名及仓库归属。

- [Phase 5 原始审查（历史记录）](docs/PHASE5_REVIEW.md)
- [修复报告](docs/PHASE5_FIX_REPORT.md)
- [最终 QA 报告](docs/FINAL_QA_REPORT.md)
- [V1.0.0 发布检查清单](docs/RELEASE_CHECKLIST.md)

## 版本规划

- V1.0.0：MusicXML 单旋律转换、编辑、PDF/PNG 导出。
- V1.1：更完善的多声部、和弦、歌词。
- V1.2：MIDI 试听与导出。
- V2.0：图片/PDF 识谱。

后续版本仅为路线图，本次未提前实现。

Firefox 复验说明：`npm run test:e2e:firefox` 默认把浏览器安装在被忽略的 `qa-results/browser-recovery/`，首次运行需下载约 124 MiB。可通过 `PLAYWRIGHT_BROWSERS_PATH` 指定其他独立目录。此方式不修改系统注册表或全局浏览器；默认缓存路径的 Windows 加载问题仍保留为环境历史记录。


## 真实 MusicXML 兼容性边界

| 状态 | 当前证据 |
| --- | --- |
| 已验证支持 | 本批指定Part/Voice及参数下的基础音符/休止语义；具体文件见兼容性矩阵 |
| 部分支持 | 缺mode必须选择；奏法、力度、颜色等只读原谱保留，转换层会提示未保留；整份Parser失败时不能单独绕过未选声部 |
| 仅有人工/社区自动化覆盖 | 多种小调/调号公式、普通tie、多voice等已有测试，不应写成每种软件都实测 |
| 明确不支持 | 普通128分音值、3.5/8等小数拍数、非传统调号、let-ring及复杂复调、嵌套/跨小节/混合时值/无边界连音组等 |
| 尚未验证充分 | 跨软件完整作品、西方和声/旋律小调、双附点/中途转调完整旋律、多Part/Staff厂商导出、四种软件各自原生MXL、其他版本与导出选项 |

样本保存在 `tests/fixtures/compatibility/`，每份附来源、授权、SHA-256及核对级别；不会成为应用假数据或打包到生产页面。第一批软件测试谱为CC BY 4.0，社区样例为MIT；第二批完整旋律转录由Tom Potter捐赠公版，保留各自署名和来源，不由项目根MIT覆盖。测试和普通使用均无需网络；只有显式采集脚本会下载公共测试数据。

第二批已验证完整的弱起旋律及6条跨节tie；两份显式minor文件按其XML调式转换，不自动重判日本传统曲调的调式。Echigo-Jishi是官方发布的Finale来源MXL，但上游说明可能手工编辑，不能称为四种软件各自未经编辑原生MXL的全面验证。
