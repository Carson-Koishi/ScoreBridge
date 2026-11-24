# Phase 6 真实 MusicXML 兼容性验证报告

> **续验更新：** 第二批新增5份公版完整旋律文件，4份全事件核对通过、1份明确拒绝；累计37份文件、23份固定语义预期、705事件，完整原始谱面核对18份。新增证据与本轮最新测试结果见 [Phase 6 第二批报告](PHASE6_ROUND2_REPORT.md)。下文保留第一批324项/25个浏览器用例及当时覆盖缺口，属于历史记录，不代表最新总量。

日期：2026-11-09；代码基于本地 `1.0.0-rc.1`。本阶段只增加兼容性样本、测试、诊断与两处针对性Parser修复，没有新增产品功能或依赖。

## 1. 项目检查与变更保护

开始时执行Git状态检查：目录不是Git仓库，不能声称工作区干净、已提交或可用git diff追踪。已读取Parser、ScoreDocument、JianpuDocument、转换引擎、现有fixtures、CONVERSION_RULES、架构及当前边界。对原有源码/文档/package保存基线副本和SHA-256到 `qa-results/phase6-baseline/`。没有初始化Git或覆盖用户提交；历史PHASE5报告保留。

核心修改仅为 `parseMeasure.ts`、`parseAttributes.ts`。ScoreDocument、JianpuDocument结构、音高公式、转换引擎、编辑和导出实现未重写，package依赖未变。

## 2. 实际取得的样本

| 来源类别 | 数量 | 可确认信息 | 授权与边界 |
| --- | ---: | --- | --- |
| MuseScore真实导出测试谱 | 6 | XML自述4.1.1 / 4.1.0 | CC BY 4.0，外部作者软件导出，非6首完整作品 |
| Dorico真实导出测试谱 | 6 | 4.3.30.1132 / 4.3.20.1130 | 同上，附作者原始PDF |
| Sibelius真实导出测试谱 | 6 | 22.12.0，Direct export, not from Dolet | 同上，本轮未把插件导出混为已测 |
| Finale历史导出测试谱 | 6 | Finale v25 for Mac | 同上，不代表其他历史版本 |
| 来源软件未知的社区回归文件 | 5 | 没有software标记 | MIT，社区维护过，不冒充厂商导出 |
| 社区原始MXL | 1 | 明确标为Kate手写XML，内含PDF | MIT保留；文件内部另标Public Domain |
| 本地人工MXL衍生对照 | 2 | 正常中文入口路径 / 真实字节损坏旧CRC | 基于MuseScore XML，本地ZIP包装，不算真实软件MXL |
| 合计 | **32** | **30外部样本，其中24真实软件导出** | 每份都有来源、授权、SHA-256和修改说明 |

软件导出资料来自 [MusicXML export comparison files, Version 1.0](https://doi.org/10.5281/zenodo.8305206)，作者Rettinghaus、Querfurth、Bogdahn。已校验原归档MD5并保留原始XML/PDF字节、许可和署名。社区来源固定到 [W3C test suite commit 77c19f7](https://github.com/w3c-cg/musicxmlTestSuite/tree/77c19f7e819154c70ca1a1992e80dcda8ff82fea)。这证明下载文件与来源记录一致，不证明本机安装或运行过四种制谱软件。

逐文件格式版本、Part/Staff/Voice、调号、拍号、结构、解析/转换结果见 [COMPATIBILITY_MATRIX.md](COMPATIBILITY_MATRIX.md)。所有原始样本不裁剪、不把失败部分删掉；人工变体另列。

## 3. 独立核对与准确性

原始PDF经Poppler渲染后独立读谱；直接XML读取用于确认pitch拼写、精确duration/divisions、type/dot、voice及属性。预期值固定在独立转录脚本和 `oracles.json`，不调用ScoreBridge生成正确答案，不使用actual快照当oracle。详见 [REVIEW_NOTES.md](../tests/fixtures/compatibility/REVIEW_NOTES.md)。本轮由工程代理核对，尚无第二位人工音乐审谱者复核。

- 完整固定语义预期：**19份文件、20个声部/参数场景、334事件（183音符、151休止）**。软件真实导出占15份、309事件。
- 完整原始谱面与XML核对：**14份**，其中13份软件导出，1份社区MXL。
- 另**2份**软件导出的PDF与XML内容不完全一致，XML新增部分独立核算，但不得算作完整谱面核对。
- 另**3份**社区文件只做直接XML独立转录，包含42a的两个voice场景，没有独立原始五线谱。
- 修复后上述334事件的音高、时值、起点、书写类型/附点、事件调号/拍号、数字、变音、八度、减时线/增时线和延音端点断言全部一致。**这不是“所有30份自动转换成功”或“真实乐谱总体准确率100%”。**

默认跟随原谱调性的31个声部场景：15个ok、6个needs-decision、10个unsupported。needs-decision中的5个显式选择固定C大调后可核对转换，另1个仍因128分休止拒绝。软件24份默认场景：12个ok、4个needs-decision、8个unsupported；3个显式C大调场景核对通过。完整拒绝分类见矩阵，不能把正确拒绝算作转换成功率。

## 4. 发现与修复

1. **修复Sibelius整小节休止误拒绝**：未写measure=yes但使用whole图形时，只有完整、唯一、拍数精确吻合的休止才归一化，并给warning；不改任何原始时间。真实17节回归及社区voice隔离通过。
2. **修复Finale小数拍号错误分类**：3.5/8从invalid改为unsupported/UNSUPPORTED_BEATS，不取整、不增加新拍号功能。
3. **保留两份参考PDF/XML差异**：MuseScore Fermata和TimeSignatures；没有修改源文件或预期来掩盖。
4. **保留Dorico来源语义冲突**：末节5/12与duration不符，明确拒绝。
5. 缺mode、128分休止、非传统调号、let-ring、未标implicit欠拍等均有明确处置。细节和根因见 [COMPATIBILITY_ISSUES.md](COMPATIBILITY_ISSUES.md)。

修复测试先执行得到2个预期失败，之后最小修改、相关128项通过，再运行完整324项。失败日志保留在 `qa-results/phase6/red.log`，没有删除或弱化失败断言。音乐引擎公式没有变化。

## 5. 完整测试与构建

| 检查 | 本轮结果 |
| --- | --- |
| Vitest全量 | **324通过，0失败；33文件**。原262项保留，新62项 |
| Playwright / Edge | **25通过，0失败**。原19项 + 新6项 |
| Playwright / WebKit | **25通过，0失败**，49.8秒 |
| Playwright / Firefox | **25通过，0失败**，45.9秒；使用已有独立浏览器目录 |
| TypeScript | **通过** |
| 生产构建 | **成功**，仍有OSMD大chunk警告 |

浏览器测试使用生产构建，共 **75次通过（25个用例 × 3种浏览器），0失败、0跳过**，不是75个不同用例。新增测试检查四种真实Colour导出的原谱SVG/简谱开头音符、缺mode必须选择、Sibelius休止warning及精确时值、Finale明确拒绝。全部现有编辑、导出、离线、错误恢复和响应式测试也运行，不用“只跑新增测试”代替原有回归。浏览器配置另用4178端口，保留用户4173预览服务。Firefox沿用已有独立浏览器目录方案；WebKit不是实体Safari/iPhone。

本轮日志保存在 `qa-results/phase6/`：`vitest-full.log`、`edge.log`、`webkit.log`、`firefox.log`、`typecheck.log`、`build.log`。最终对77份基线文件重新校验：原有核心文件仅上述两处Parser变更，模型、转换公式、编辑、导出、package与历史审查报告未变；另更新本阶段文档。没有未处理的自动化测试失败。OSMD约1.4 MB的构建chunk警告仍存在，不伪装为已解决。

复验命令：

```powershell
$env:SCOREBRIDGE_COMPAT_INSPECT='1'
npm test
python scripts/phase6/report_compatibility.py
npm run typecheck
npm run build
$env:PLAYWRIGHT_BROWSER='chromium'
$env:PLAYWRIGHT_CHANNEL='msedge'
npx playwright test --config scripts/phase6/playwright.config.ts
$env:PLAYWRIGHT_BROWSER='webkit'
npx playwright test --config scripts/phase6/playwright.config.ts
npm run test:e2e:firefox -- --config scripts/phase6/playwright.config.ts
```

## 6. 未覆盖及准入结论

已建立可重复、离线、来源可追溯的兼容性测试体系；本批确认的两处产品问题均修复，支持场景有固定独立答案，不支持场景有明确诊断。

**尚不能宣称“全面真实作品兼容性验收完成”。** 语料主要是外部软件导出的短测试谱；以下仍是下一批真实样本的准入缺口：

- 真实完整小调旋律、弱起完整曲、双附点旋律、含旋律的中途转调。
- 四种软件各自原生导出的正常/异常MXL，目前只有社区原始包与人工衍生包。
- 多Part、多Staff软件导出中选择单旋律；多voice本轮仅社区样例验证。
- 部分来源没有同版完整谱面；缺第二位人工审谱复核。
- 其他版本、各软件不同导出选项、完整作品规模的广泛兼容矩阵。

准入判断：**测试基础设施与本批限定样本的工程验收可通过；“完整真实作品兼容性”的准入尚未完全满足。** 可以在明确单旋律边界下继续受控试用和收集真实作品，不应据此扩大四种软件“全面支持”的宣传或跳过上述证据缺口。本轮没有上线、发布或增加其他产品功能。
