# Phase 8A 引擎对照

**建议将 Audiveris 和 homr 保留为离线对照引擎。浏览器生产选型暂缓。** 现有机器为 Windows、15.4 GiB 内存、RTX 5060 Laptop 8 GB。原生 CPU 实验使用本地文件，CLI 在识别结束后退出。每次计时包含独立进程启动；浏览器表按加载、初始化、推理分别计时。

| 指标 | Audiveris 5.11.0 | homr dbd17e2 | oemer dbe2a93 | ORT Web 1.31.1 |
|---|---|---|---|---|
| PNG/JPG，相同 9 图 | 9/9 生成 MXL | 9/9 生成 XML | C 大调首图超时，另 8 图无可评分输出 | 单个模型吃真实谱图像素，未产生整页 XML |
| 单页图像 PDF | C 大调成功；另试双页 PDF | 同一单页成功 | CLI 设计为图像输入，PDF 未验 | PDF.js 6.5.438 在四个桌面测试环境均将双页 PDF 第 2 页渲染为 1550×420 像素 |
| 手机照片 | 3 张模拟图已跑；实拍待验 | 同左 | 未验 | 未验 |
| 原生 CPU | Java，11 次初始输入约 9.7–33.4 秒，Java 峰值约 405–436 MiB | Python 3.12，10 份图/PDF 约 8.2–16.3 秒，采样进程树峰值约 890–895 MiB | Python 3.11，ORT 1.16.3，300 秒截止，采样峰值约 4.19 GiB | WASM 可在 Worker 中执行真实模型 |
| GPU | 未验证专用 GPU 路径 | 未实测原生 CUDA；Edge 对分割图请求 WebGPU 成功 | 未实测原生 CUDA | Edge 的 WebGPU 分割探针成功；其余三种环境未取得适配器 |
| 模型/下载 | Windows 官方 MSI 85,062,430 B，含 JVM 及分类器，非纯模型大小 | 三个 FP32 ONNX 共 157,528,486 B；三个发布 ZIP 约 132.9 MiB。标题 OCR 跳过 | 两个 ONNX 共 109,216,219 B，另有 SVM 和规则 | 额外加载 JS、WASM 和对应模型，本地回环传输耗时不代表公网首次加载 |
| 音乐质量 | 9 图 90 个参考事件逐音高/休止和时值吻合。原谱调性模式需人工确认 | 同一批 90 个事件吻合；完整作品出现弱起错误 | 未产生可评 MusicXML | 运行时本身没有音乐结构输出 |
| 原生校正 | 上游桌面 GUI 提供交互校正，本轮测 CLI | 输出 XML 供外部校正 | 同类输出，完整流程未跑通 | 需实现原图/OSMD 核对流程 |
| 分发 | AGPL 和原生依赖 | AGPL 代码/权重及数据来源问题 | MIT 代码与权重、数据许可需分别确认 | MIT 运行时；模型另行核查 |

Audiveris 通过官方 MSI 的管理提取在实验目录运行，Java 堆上限 2 GiB。源码和发行资源显示 PDFBox、图像处理和本地 OCR 依赖；本次没有安装 OCR 语言数据。首次试验在 Windows 用户 AppData 下创建了空 OCR 目录，后续进程使用独立 APPDATA。homr 的模型在实验前下载并与上游发布 SHA-256 对照，实验关闭标题 OCR，Python 网络连接受阻止。OpenCV 初次用含 Unicode 的绝对文件名读取失败；用同一工作目录和 ASCII 相对文件名后成功，文件散列保持一致。[Audiveris 运行记录](../qa-results/phase8a/audiveris/README.md) · [权重下载记录](../qa-results/phase8a/model-downloads.json)

oemer 原生 ORT 1.31.1 在首个网络初始化时拒绝 ConvTranspose 的负 padding。旧版 1.16.3 已进入分块预测。限制 CPU 线程后仍在 300 秒实验截止前未产生 XML，不能计算准确率，也不能直接与成功样本比较速度。这个截止值是本次实验预算。上游对齐、去畸变、音头/节奏抽取和 MusicXML 构建仍在 Python 中。[旧版运行日志](../qa-results/phase8a/runs/oemer/bounded116/c-major-clean/process.log) · [oemer 源码](https://github.com/BreezeWhite/oemer/tree/dbe2a933d630d0f74805d717960eb259473f5978)

## 浏览器真实推理

在本机临时回环静态服务上加载模型和测试张量。Worker 请求一个执行后端，完成或到期后终止。浏览器运行的是固定乐谱区域，其原生 CPU 结果用于数值比对。解码器只执行首个真实上下文步骤。没有统计每个算子的实际硬件派发，也没有测得移动端峰值内存。

| 浏览器 | homr 分割 WASM | 分割 WebGPU | PDF 选页 |
|---|---|---|---|
| Edge | 1.52 秒 | 请求成功，2.28 秒 | 成功 |
| Chrome | 4.27 秒 | Worker 无适配器 | 成功 |
| Firefox | 首次 60 秒到期；独立复测 1.83 秒 | Worker 无适配器 | 成功 |
| Playwright WebKit | 1.50 秒 | Worker 无适配器 | 成功 |

Edge WASM 还运行了编码器（6.11 秒）、解码器首步（0.70 秒）、oemer 第二网络（13.52 秒）。前两项与原生结果的最大绝对差分别约 0.00000763、0.000252。oemer 第一网络的初始探针错误地使用了 288 像素，修正为模型要求的 256 后成功，耗时 8.55 秒；本次该网络没有同版本原生数值对照。分割、单步和整页计时不能混用。[浏览器逐项结果](../qa-results/phase8a/browser/results.json) · [修正探针](../qa-results/phase8a/browser/Edge-results.json) · [Firefox 复测](../qa-results/phase8a/browser/Firefox-results.json)

完整浏览器识谱仍缺谱表定位/去畸变、序列重建、解码与输出验证，含权重再分发的产品决定另见[许可报告](OMR_LICENSE_REVIEW.md)。上游产品能力和本地实测范围分别见 [Audiveris](https://github.com/Audiveris/audiveris/releases/tag/5.11.0)、[homr](https://github.com/liebharc/homr/tree/dbd17e23ac0927eea5f8849982108550f4233e87)、[ORT Web](https://onnxruntime.ai/docs/tutorials/web/)。
