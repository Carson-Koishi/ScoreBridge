# Phase 5 修复报告

日期：2026-11-08。工作目录：`D:/CODEX——cky/xml-1`。原始 [PHASE5_REVIEW.md](PHASE5_REVIEW.md) 保留不变。未初始化 Git、推送、部署或发布；既有文件按模块增量修改。

## 1. 标题、副标题裁切

根因：原先按 ASCII=0.6 的固定字符宽度估算标题，只保留两行；副标题固定单行，谱面顶部固定为 110，无法容纳增长的标题。

修复：

- `renderers/svg/measureText.ts` 在当前浏览器用与输出一致的 SVG 字体、字号和字重测量实际字形包围盒与文字长度，测量容器完成后立即移除。
- `core/layout/textLayout.ts` 接收测量函数，不依赖 React/DOM。以 grapheme 为边界换行，支持无空格、中文、混排和组合字符；优先使用正常字号，多行时适度缩小，保留全部文本，不加省略号。
- `core/layout/paginateScore.ts` 把测量后的标题行纳入页面场景。谱面起点随标题高度变化；超长元数据可独立续页，后续音乐也继续分页。元数据只在文首完整呈现，不在每页重复。
- `PrintablePage.tsx` 预览、PDF 和 PNG 共用同一已排版场景。超出 100 页或 100000 字符元数据限额时明确拒绝导出，不静默裁切。
- 长文本测量由“对剩余全部字符串二分”改为局部指数增长搜索，8000 个 W 的测试中不再送入数千字符的临时测量串。

对比：修复前 56 个 W 实际宽约 1137，超出 794 纸张；修复后分行且真实 DOM 包围盒全部在纸张内。200 字符 Part ID、长中文和混合标题同时存在时也通过。页面下方所有音符仍保留。

回归：`tests/unit/layout/textLayout.test.ts`、`tests/e2e/release.spec.ts`，校验完整文字拼接、实际字形边界、动态音乐起点、PDF 可读页数、3× PNG 尺寸；既有 2× 导出继续通过。

## 2. 窄屏横向溢出

根因：紧凑文件信息中的标题没有安全断行策略，连续字符串突破 flex 子项可用宽度；编辑区域的元数据也缺少统一断行约束。

修复：`features/import/ImportedFile.tsx` 和 `features/editor/EditorWorkspace.tsx` 添加局部 `overflow-wrap:anywhere`/`min-width:0`。保留谱面内部滚动，不使用全局 `overflow-x:hidden` 隐藏内容；标题/文件名未截断。

对比：原 320→697、768→959 的文档溢出，现三个长文本样例在 320、360、375、390、414、768、1024、1280、1440 九种宽度均满足 document.scrollWidth <= viewport。375 px 触摸模拟可以选中音符、访问编辑控件。

回归：`tests/e2e/release.spec.ts` 同时在 Edge/WebKit 检查上述视口。原有桌面双栏、手机 MXL、长文件名测试继续通过。

## 3. MXL CRC 校验

根因：为避免 JSZip `checkCRC32:true` 在限额检查前无界解压所有条目，原实现关闭了 CRC，但后续未补校验。

修复：

- `adapters/import/zipDirectory.ts` 先核对普通 ZIP 中央目录记录数与 JSZip 的公开条目映射，拒绝重复/冲突隐藏条目、带非空内容的目录、异常目录结构及不在当前支持范围的 ZIP64/多卷/SFX。
- `readMxl.ts` 保留原来的路径检查及主谱/container 限额；对全部附加文件也分块限额读取，总解压预算为 maxXmlBytes+maxContainerBytes。
- 所有入口通过实际解压预算后，才调用 JSZip 3.10.2 的公开 `checkCRC32:true` 重新校验。CRC 失败时返回中文 `INVALID_MXL`，不产生 ImportedScore 或部分转换结果。取消状态在验证前后检查。
- 没有使用 JSZip 私有 `_data` 字段，也没有取消压缩炸弹和路径穿越防护。代价是正常 MXL 会额外遍历压缩数据，换取有界校验。

回归：真实 STORE 包修改 note 字节、保持旧 CRC；独立 JSZip CRC 校验先确认损坏，再断言 ScoreBridge 拒绝。主谱及非主谱损坏、正常对照、重复入口、额外压缩炸弹都覆盖。持久样例在 `tests/fixtures/mxl-crc/`；浏览器失败后可以正常 MXL 恢复。

## 4. 额外发现并修复

- React 服务端 SVG `<title>` 多子节点警告及空标题：改为单一字符串，不降低转义测试断言。
- PNG 编码不回调时取消无法结束：`awaitExport.ts` 为字体等待及编码添加超时/AbortSignal 清理；回归先复现超时失败，再验证立即取消。
- PDF 多页图像缓冲积累：每页绘图后调用公开 `PDFImage.embed()`，让 pdf-lib 清理已解码 RGB/alpha 数据；回归使用真实嵌入，验证在下一页栅格化前完成。
- 构建按应用、OSMD、PDF、React 分块以支持缓存复用；仍静态加载，离线首次导入/导出不退化。不宣称首次下载总量大幅降低。

## 验证与依据

新增测试均保留原有效测试；CRC、溢出、PNG 取消、PDF 嵌入顺序和长文本测量回归曾在修复前实际失败。最终结果见 [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md)。

参考：[JSZip 官方 CRC 选项](https://stuk.github.io/jszip/documentation/api_jszip/load_async.html)、锁定 pdf-lib 1.17.1 的公开 PDFImage.embed 实现及其缓冲释放说明。

## 2026-11-09 Firefox 验收补充

默认缓存下 SideBySide 无法解析 mozglue。官方同版本浏览器在项目独立目录能够启动，与旧安装逐文件 SHA-256 一致；默认路径依旧失败，底层 Windows 路径/加载原因未作推断。新增 `scripts/test-firefox.mjs` 与 `npm run test:e2e:firefox`，自动准备隔离目录并执行原有完整套件；19 项通过，不修改系统运行库或浏览器二进制。
