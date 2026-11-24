# Phase 7：单旋律连音组

本阶段目标：让具有明确 MusicXML 节奏语义的常见连音组进入现有本地解析、转换、SVG、分页和 PDF/PNG 导出流程。不是完整钢琴/复调转换，也不代表《感情的摩天楼》整曲转录完成。

## 实施边界

- 支持 3:2 三连音、6:4 六连音；单小节、单声部、非嵌套、等记谱时值、无附点；quarter 至 64th。可包含普通休止符与延音连接。
- 要求每个成员有 time-modification，组首/组尾有匹配的 tuplet start/stop。normal-type 可省略或等于当前 type，normal-dot 暂不支持。
- 实际时值必须精确等于记谱时值 × normal-notes / actual-notes，不做浮点近似、不改写 duration。
- 保留源比例与边界。JianpuDocument 增加独立分组信息；用上方括线和 3/6 表示，跨排版片段重复括号数字并保留续接语义。
- 起止不完整、嵌套、跨小节、混合时值、其他比例均明确诊断，不推测分组。保留 Parser 与纯转换器边界。
- 可修改连音音高/八度并撤销重做。含连音的小节暂禁止时值/附点编辑，防止单音顺移破坏组内节奏；界面说明原因。

## 验收

1. 独立手算的 1/3 拍八分三连音、1/6 拍十六分六连音正确；声部时间不混合。
2. 音级、休止、八度、延音、普通音符节奏无回归；无效/范围外数据明确拒绝。
3. 连音数字与括线出现在编辑和分页 SVG；跨行/跨页不丢组员、不越界、不覆盖调号与八度点。
4. 编辑保护、音高修改、撤销/重做通过测试。
5. 实际浏览器导入、PDF/PNG 导出验证；完整 Vitest、Playwright、TypeScript、生产构建通过。

## 规范依据

- [W3C time-modification](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/time-modification/) 定义相对书写音值的实际节奏比例，也可能表示震音等结构，不能仅见比例就猜成普通连音组。
- [W3C tuplet](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/tuplet/) 提供分组显示、起止与嵌套信息。
- [W3C normal-type](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/normal-type/) 可指定不同于当前音符的分组单位；本阶段对不同单位明确不支持。

新增样例为原创人工构造文件；不得算作 MuseScore/Dorico/Sibelius/Finale 真实导出验证。历史 Phase 6 报告保持不变。

## 实际验收

2026-11-10 完成本阶段限定实现，368 项 Vitest、三个浏览器各 32 项测试、TypeScript 与生产构建通过。失败处置、真实样本缺口和导出证据详见 [验收报告](PHASE7_REPORT.md)。
