# Phase 7 连音组增量验收报告

日期：2026-11-10。工作目录：`D:\CODEX——cky\xml-1`。本次任务是继续增强 MusicXML → 简谱，不是转录《感情的摩天楼》整首钢琴谱。

## 本次实现

- 新增独立 `parseTuplets.ts`：分别保存 time-modification 的实际比例、tuplet 的起止及编号和显示单位；保留原始 duration 与精确有理数时间。
- 新增纯转换分组验证 `conversion/tuplets.ts`：明确支持 3:2 与 6:4、quarter 至 64th、同一小节内同 staff、非嵌套、等时值、无附点的单旋律。支持组内普通休止符及合法延音。
- JianpuDocument 增加可选 tuplets 分组；原有音高公式、调性解释和减时线含义不变。八分三连音为 1/3 拍，十六分六连音为 1/6 拍。
- SVG 绘制括线和 3/6；独立布局模块根据最终页面位置重新生成分段括线，跨页续段用 `(3)` / `(6)` 标明。沿用既有 PDF/PNG 导出路径。
- 可编辑音高、八度并撤销/重做；含连音组小节的时值/附点控件禁用，纯编辑接口也拒绝破坏分组的改动。
- 非法计数、缺少/冲突边界、嵌套、跨小节、混合时值、其他比例、不连续成员、震音组合等均有明确诊断。不会默认为普通音符或猜测组边界。

没有增加生产依赖，没有重写核心架构。目录不是 Git 仓库，修改前保存了 222 份源文件/测试/文档快照及散列，位于 `qa-results/phase7-tuplets-baseline/`；另保存 README、package 与配置文件。未删除文件，package.json / package-lock.json 与快照字节一致。

## 样例与证据

- `tests/fixtures/musicxml/tuplets.musicxml`：原创人工构造、CC0-1.0，2 小节、21 个事件、4 个连音组；包含普通音符、休止、八度与同组延音。
- 预期拍数与简谱音级由人工固定断言给出；没有用转换器输出反向制作正确答案。
- 浏览器导出使用该样例重复成 6 小节，共 63 个事件、12 组，输出 3 页 A4 PDF、3 张 1588×2246 PNG（ZIP）。
- 实际导出文件保存于 `qa-results/phase7/tuplets-edge.pdf` 与 `tuplets-edge.zip`；已查看 PDF 第 1 页渲染图和 PNG 末页，括线、数字、延音、八度点、续段及页脚清晰可见，所查看页面没有截断。跨页不丢成员及坐标边界另有自动化断言。
- 厂商真实连音来源样例：本轮 **0 份**。原 Phase 6 兼容性库数量不变；不能宣称 MuseScore/Dorico/Sibelius/Finale 全面连音兼容。

## 验证结果

| 检查 | 最终结果 | 证据 |
| --- | --- | --- |
| Vitest 全量 | 368 通过，0 失败，36 文件；比阶段前增加 32 项 | `qa-results/phase7/vitest.log` |
| Playwright Edge 全量 | 32 通过，0 失败 | `qa-results/phase7/playwright-edge.log` |
| Playwright Firefox 全量 | 32 通过，0 失败 | `qa-results/phase7/playwright-firefox.log` |
| Playwright WebKit 全量 | 32 通过，0 失败 | `qa-results/phase7/playwright-webkit-final.log` |
| TypeScript | 通过 | `qa-results/phase7/typecheck.log` |
| 生产构建 | 通过；保留已有 OSMD 大 chunk 警告 | `qa-results/phase7/build.log` |

浏览器用例在 320/768/1440 宽度检查连音页，原有更宽范围的响应式和触摸测试也保留。测试服务使用 4178 端口，未停止用户的 4173 预览。

## 失败与修正记录

1. 新增测试先运行：23 项中 22 项因原 Parser 拒绝 time-modification 而失败，1 项既有拒绝行为通过；实现后首轮 23 项全部通过。
2. 原 Parser 边界测试仍要求所有 time-modification 一律拒绝。保留原输入，改为断言 Parser 保存比例、Converter 拒绝无分组边界；原浏览器发布测试同步改为启用转换后验证拒绝，继续断言没有简谱或导出按钮。没有把无效转换改成成功预期。
3. 新增细分音值测试的辅助生成器给十六分三连音生成了 `0.5/4` 小数拍号，触发原有正确拒绝。改用 4/4、明确 implicit 的短测试片段；1/6 拍预期未改。
4. 新浏览器用例使用 getByLabel 精确匹配失败；失败快照显示目标下拉框已正确禁用。改为现有测试采用的 combobox 可访问角色定位；禁用和音高编辑断言均保留。
5. WebKit 首次全量 32 项因缺少 `webkit-2370/Playwright.exe` 在启动前失败，不是产品断言失败。使用官方 Playwright CDN 在项目测试目录安装所需 WebKit，原失败日志保留；未修改系统浏览器设置或生产依赖。

## 已知限制与下一步

- 缺少图形起止标记但仅有比例的合法 MusicXML 仍拒绝，避免猜测分组。
- 混合时值/附点连音、嵌套、跨小节、复杂显示比例（例如实际 3:2 却显示为 6）尚不支持。跨页排版与跨小节音乐结构不是一回事：前者支持、后者不支持。
- 连音整组节奏编辑尚未实现；含连音小节的普通音符时值也暂锁定。
- 完整钢琴和弦、复调编辑、装饰音等原有限制保留；没有新增图片/PDF 识谱或播放功能。
- PDF 仍为高清图像型；排版留白较多，不声称出版级密度或复刻源谱隐藏数字、括线方向与定位。
- 《感情的摩天楼》仍只有此前的 8 小节人工整理文件；本次代码能力增强不等于整曲转录完成。

下一阶段应先取得合法、来源可确认的真实三连音/六连音 MusicXML，逐音独立核对并加入兼容性矩阵，再依据真实缺陷决定支持混合时值或其他编码方式。不能直接将本轮人工样例通过当成真实软件兼容性验收。

## 准入结论与复现

本次限定连音组工程阶段已完成，368 项 Vitest 和 3×32=96 次浏览器测试通过；没有遗留的自动化断言失败。可以进入真实连音样本验证阶段，不等于完整钢琴、任意 MusicXML 或整曲转录完成。

```powershell
npm test
npm run typecheck
npm run build
$env:PLAYWRIGHT_BROWSER='chromium'
$env:PLAYWRIGHT_CHANNEL='msedge'
npx playwright test --config scripts/phase7/playwright.config.ts
# 另两个浏览器使用 qa-results/browser-recovery 中的独立测试运行文件
$env:PLAYWRIGHT_BROWSERS_PATH=(Join-Path (Get-Location) 'qa-results/browser-recovery')
Remove-Item Env:PLAYWRIGHT_CHANNEL -ErrorAction SilentlyContinue
$env:PLAYWRIGHT_BROWSER='firefox'
npx playwright test --config scripts/phase7/playwright.config.ts --output test-results/phase7-firefox
$env:PLAYWRIGHT_BROWSER='webkit'
npx playwright test --config scripts/phase7/playwright.config.ts --output test-results/phase7-webkit-final
```
