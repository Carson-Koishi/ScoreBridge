# 导出与质量验收

> 2026-11-08 候选版状态：长元数据测量/换行、窄屏、MXL CRC 已修复；最终验收与边界以 [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) 为准。下文保留阶段历史记录。


2026-11-07 实施方案：从当前 JianpuDocument 生成固定 A4 分页场景，分页预览与导出复用同一 SVG 图形组件。原始 OSMD 不参与导出。

- PDF：逐页 SVG → 本地 Canvas → PNG → pdf-lib 高清图像 PDF，A4 纸张；不是可编辑矢量 PDF。中文与符号在浏览器中栅格化，无远程字体或服务器。
- PNG：单页直接下载 PNG，多页按页码命名后打包 ZIP。复用已有 JSZip，避免浏览器拦截多个独立下载。
- 页面固定 794×1123 逻辑像素，导出可选 2×/3×。PNG 像素尺寸有明确提示，不把 Canvas 默认 96 DPI 元数据宣称为印刷 DPI。
- 普通小节保持完整，超宽小节按音符边界拆成带“续”标记的片段，保留原 eventId、时间与音乐语义。跨行/跨页延音按两段绘制，不能丢音。
- 编辑视图保持适合操作的响应式布局，分页预览可适合面板宽度或按 100% 滚动；导出尺寸不随设备视口改变。
- 导出捕获当前工作副本；过程中换谱、修改音符/调性或卸载会取消，不能下载过期结果。失败显示可恢复错误，不回退到旧文件。
- 未成功转换、无音符、欠拍/超拍未校正时不导出。其他原谱未转换内容的诊断继续展示。
- 先单测分页完整性与错误、回归固定音乐预期；再真实浏览器下载检查 PNG/ZIP/PDF、页数和尺寸，渲染 PDF 复核；最终运行全量测试与生产构建。

导出是当前派生谱面的文件输出，不是可恢复编辑工程。工程保存、播放及出版级简谱排印不在本阶段。

## 实现边界

- `core/layout/paginateScore.ts`：纯数据分页，不依赖浏览器或 React。
- `renderers/svg/ScoreGraphics.tsx` 与 `PrintablePage.tsx`：预览、导出共用绘图；导出不含选中背景和交互控件。
- `adapters/export/`：SVG 栅格化、PDF/ZIP 组装与浏览器下载；新增且锁定 pdf-lib 1.17.1，ZIP 复用 JSZip。
- `features/export/ScoreOutput.tsx`：分页预览、分辨率、进度、取消与失败重试；工作副本变化后丢弃过期结果。
- 最多 100 页，单页至多 1600 万像素，保留图像及输出文件各限 128 MiB；超限明确报错。复杂排印、矢量 PDF、工程保存与播放器不在本阶段。

## 已执行验收

- `npm test`：27 个文件、249 项通过，含既有转换规则和五类真实 MusicXML 的分页无损回归。
- `npm run build`：类型检查与 Vite 生产构建通过。主包约 2.46 MB / gzip 739 KB，有非阻塞的大 chunk 提示。
- `$env:PLAYWRIGHT_CHANNEL='msedge'; npm run test:e2e`：12 项真实浏览器验收，使用生产构建。
- 实际下载单页 PNG：1588×2246；读取 PDF 校验 A4 纸张，32 小节生成 4 页 PDF/ZIP，ZIP 每页均验证 PNG 尺寸。
- 320、768、1440 px 分页界面无整页横向溢出，固定纸张坐标不随视口改变；离线状态可导出。
- 欠拍/超拍阻止导出、撤销后恢复；损坏 MXL 替换后无旧导出按钮。另有图像解码、画布不可用、编码失败、取消及编辑导致过期结果的自动化测试。
- 使用 Poppler `pdfinfo` 读取实际下载 PDF，并用 `pdftoppm` 渲染 4 页，人工检查首页和末页中文、音符、八度点、小节边界、页码。
- 其他浏览器尚未实测；不把 Edge 验收扩展为全浏览器承诺。

实现参考：[pdf-lib PDFDocument API](https://pdf-lib.js.org/docs/api/classes/pdfdocument)、[Canvas toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)。
