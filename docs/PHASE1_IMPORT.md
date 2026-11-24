# Phase 1 本次范围：导入工作台

本轮实施跨 2026-11-05 至 2026-11-06。用户将本次范围限定为基础结构、首页、文件上传、MXL 解压及错误提示，不实现音乐转换。原 PRD 的双谱 Demo 是整个 Phase 1 的目标，本次不声称完成 P1-02…P1-04 的音乐语义/渲染验收。

## 已实施顺序

1. 配置 React、Vite、TypeScript、Tailwind CSS、shadcn/ui、Zustand、Vitest 和 Playwright。
2. 先为文件/MXL 导入、XML 外壳检查、限额和状态竞态写失败测试，再实现适配器。
3. 接入首页选择/拖拽、文件信息、错误恢复和取消/清除交互。
4. 运行单元/集成、浏览器测试、类型检查、生产构建和既有 fixture 检查。

## 本次边界

- Zustand 提前引入是本次用户要求，负责单份文件的内存会话；不持久化谱面到 localStorage。
- shadcn/ui 使用实际生成的本地组件与 components.json，Tailwind 使用 Vite 插件。
- 检查扩展名、UTF-8、XML 格式与 MusicXML 根元素；不解析音符、调性、声部或生成音乐模型，不判定谱面的音乐语义是否可转换。
- MXL 按 container 首个 rootfile 定位，不猜首个 XML；通过 JSZip 的公开 StreamHelper 分块读取并限制输出。
- 成功文案为“文件已读取”，明确乐谱预览和转换尚未开放；不展示假谱面或假进度。
- 只加载当前页面静态资源；文件内容、文件名、XML 外部引用不访问网络。只剥离已知外部引用节点/属性的 checkedXml 不是通用 HTML 清洗器，不能用 innerHTML 渲染 XML。
- 上传限额 10 MiB、ZIP 条目 100、主 XML 解压限额 20 MiB；container 独立限制 64 KiB。音符事件限额留给未来 Parser。
- 无 OSMD、音乐转换、编辑、导出、后端或账号依赖。

## 界面方向

以乐谱桌面为主题：纸白 #FFFFFF、冷灰 #F3F5F8、墨蓝 #202A3A、谱线灰 #E0E5ED、辅助灰 #617087、标记蓝 #315CEC。品牌字使用 Georgia，正文使用本地 Segoe UI/微软雅黑，文件数据使用 Cascadia Code/Consolas，不请求外部字体。

采用工作台布局而非营销落地页：轻量页头、标题、左侧宽文件入口与状态、右侧格式和本地处理说明。唯一图形特征是导入区的五条浅谱线；不画可被误认为转换结果的音符。小屏改为单列，交互有可见焦点并尊重 reduced-motion。

## 本次验收合同

- 三种扩展名均可读取，MXL 返回正确主文件与内容。
- 失败会清空旧文件；错误提供原因与处理建议；可重选同一文件、清除、取消、重新导入。
- 新文件优先，旧任务完成后不会覆盖新任务；取消会停止文件读取/输出流并释放应用引用。
- 超大输入、超限解压、非法路径、损坏 ZIP、缺 container/主谱、错误编码、畸形 XML 均有测试。
- 浏览器测试覆盖选择/拖入、成功→错误→恢复、MXL、断网本地导入及移动宽度；无请求上传文件。
- 构建与测试命令、实测结果写入 README；既有 Phase 0 文档保留设计背景，并添加当前范围说明。

## 已实现的目录与接口

`src/adapters/import/` 包含类型、文件读取、XML 外壳检查、MXL 入口与分块解压、诊断；`src/state/importStore.ts` 管理取消与代次；`src/features/import/` 负责上传、结果、指南与错误；`src/components/ui/` 为 shadcn/ui 的 Button/Alert。

当前公开入口 `readScoreFile(file, { limits?, signal? })` 返回 `ImportResult`；底层 `readMxl(bytes, limits, signal?)` 返回主文档字节、包内路径和警告。它们是文件入口接口，不冒充设计中的完整 MusicXML Parser。

当前 `ImportedScore` 是只读类型的文件会话，包含原始压缩文件字节、原始 XML、checkedXml、Document、文件名/标题/版本和警告；未生成 Score 音符模型。Zustand 不调用 persist 中间件，不写本地存储。

shadcn CLI 已实际生成 Button/Alert；随后将其工具函数改接本项目 `cn`，将整套 Radix 聚合依赖缩减为 Button 使用的 `@radix-ui/react-slot`。没有安装未使用的完整组件集。

## 已知实现边界

- XML 外壳检查不等于 MusicXML XSD 或音乐语义验证；多声部文件在本阶段可以读取，但不能据此宣称可转换。
- JSZip 官方文档中的 `internalStream('uint8array')` 没有出现在当前包的类型声明中，因此用 `src/types/jszip.d.ts` 补充公开接口类型；没有访问 `_data` 等私有属性。
- 超限时暂停输出流并清空应用缓存；解压器可能继续完成当前压缩块，应用会丢弃后续回调。本方案限制保留的输出，不宣称严格限制整个浏览器的峰值内存/CPU。FileReader 可中止；JSZip 中央目录读取不能被 AbortSignal 立即抢占，完成后会检查取消状态。
- JSZip 读取目录时不启用全包 CRC 校验，以免在限额检查前解压所有条目；当前会发现 ZIP 结构/解压错误，但不保证发现所有 CRC 篡改。
- ZIP 条目限额针对 JSZip 公开文件表；目录解析过程与被同名覆盖的原始条目数不由这个计数完整约束。输入字节限额仍适用；更强的恶意归档隔离需要后续独立评估。
- 浏览器验收使用已安装的 Microsoft Edge 156（Chromium 内核），没有宣称 Firefox/Safari 已验收。下载备用 Chromium 未完成，已停止下载；可通过 Playwright 的 channel 复现本次验收。

## 接口参考

- [Tailwind Vite 插件](https://tailwindcss.com/docs/installation/using-vite)
- [shadcn/ui 的 Vite 配置](https://ui.shadcn.com/docs/installation/vite)
- [JSZip internalStream](https://stuk.github.io/jszip/documentation/api_zipobject/internal_stream.html)、[pause](https://stuk.github.io/jszip/documentation/api_streamhelper/pause.html)

这些链接用于配置与接口依据；实际兼容性以本仓库锁文件和构建/测试结果为准。
