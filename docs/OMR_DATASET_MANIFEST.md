# Phase 8A 样本清单

主对照集中有 **3 份独立乐句、9 张配对图、2 份测试 PDF**。三首曲目均为项目自写的 MIT 测试素材。干净的五线谱由 OSMD 读取原始 MusicXML 排版并截图。每首各生成一份退化图、一份模拟拍摄图。九张均为合成输入，实体扫描和实拍照片各 0 份。

| 曲目 | 单图参考事件数 | 调性 | 原始 XML 和独立预期 |
|---|---:|---|---|
| C 大调音阶 | 8 | C 大调 | [XML](../tests/fixtures/musicxml/c-major.musicxml) · [预期](../tests/fixtures/omr/c-major-expected.json) |
| G 大调 | 8 | G 大调 | [XML](../tests/fixtures/musicxml/g-major.musicxml) · [预期](../tests/fixtures/omr/g-major-expected.json) |
| 基本节奏 | 14 | C 大调 | [XML](../tests/fixtures/musicxml/basic-rhythm.musicxml) · [预期](../tests/fixtures/omr/basic-rhythm-expected.json) |

逐文件来源、SHA-256、尺寸、参考 XML、Part/voice、变换参数和种子见[机器可读清单](../tests/fixtures/omr/manifest.json)。原谱各 1 Part / 1 voice。单页 PDF 嵌入同一张 C 大调图；双页 PDF 用于选页实验。重复包装或衍生图不增加独立曲目数。原始乐句和图像均保留。

识别结果与单文件差异见[管线审计记录](../qa-results/phase8a/pipeline/summary.json)。序列对齐使用原 XML，精确事件要求音高或休止种类与时值同时匹配。另核对小节、调号/拍号、声部和简谱事件。相同 MIDI 音高可能对应不同音名，完整语义不能只看事件对齐。真实扫描、照片与低音谱号仍待补齐。

外部完整曲目另行计数：Takai-Yama、Sakura-Koto、Suiryo-Bushi 各一页，逐份授权、原始 PDF、参考 XML、144 DPI 栅格散列与尺寸见[外部清单](../qa-results/phase8a/external/manifest.json)。Takai-Yama 另有阈值 160 和 300 DPI 复测，均来自同一页。
