# OMR 分发许可核查

本阶段仅在隔离目录执行研究实验。ScoreBridge 原项目采用 MIT。生产包没有加入识谱引擎或权重。

| 候选 | 代码 | 权重及训练数据 | 分发决策 |
|---|---|---|---|
| Audiveris 5.11.0 | AGPL，代码头注明 3 或更新版本 | 安装包内的分类器已有文件散列；训练样本来源与独立权重许可未完全核清。另有 PDFBox、iText、JavaCPP、Leptonica、Tesseract 等组件 | 暂停随产品分发，单独运行 CLI 作对照。[上游许可](https://github.com/Audiveris/audiveris/blob/5.11.0/LICENSE) |
| homr | AGPL-3.0 | 维护者 FAQ 将发布权重也列为 AGPL。分割使用 DeepScoresV2，Transformer 数据含 PrIMuS、GrandStaff、OpenScore 等。原始数据授权与镜像标注有缺口，PrIMuS 镜像的非商业标注应纳入权利核查 | 分发前取得适用权利与义务的明确结论。数据集条款对训练后权重的法律影响仍有不确定性。[维护者 FAQ](https://github.com/liebharc/homr/blob/dbd17e23ac0927eea5f8849982108550f4233e87/LICENSE_FAQ.md) |
| oemer | MIT | 第一网络训练数据 CVC-MUSCIMA 有非商业研究条款。另一网络、SVM 涉及 DeepScores。检查点发布页未核实独立权重授权范围 | 不能仅按代码 MIT 判定整个模型可随产品分发。[权重发布](https://github.com/BreezeWhite/oemer/releases/tag/checkpoints) · [数据集条款](https://pages.cvc.uab.es/cvcmuscima/index_database.html) |
| ONNX Runtime Web | MIT | 运行时本身不提供乐谱模型。加载的每个模型仍需核查来源与授权 | 独立实验锁定 1.31.1，生产依赖未引入。[运行时许可](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) |

输入语料的许可另行记录。原创乐句采用项目 MIT，外部完整乐谱来自现有 Phase 6 素材库，沿用 Tom Potter 的公版奉献说明。渲染依赖、字体、模型、输出的来源需分别保留。PDF.js 仅作为隔离实验依赖。完整上游版本、代码路径、数据集出处、未核实项见[来源审查](../qa-results/phase8a/license-source-review.md)与[样本清单](OMR_DATASET_MANIFEST.md)。
