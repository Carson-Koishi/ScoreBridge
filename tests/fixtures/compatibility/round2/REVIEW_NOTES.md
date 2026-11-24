# 第二批独立核对记录

日期：2026-11-09。核对者：工程代理；尚未经过第二位人类音乐审谱者复核。

## 方法与结果

原作者发布的5份PDF用Poppler渲染并实际查看。4份支持样本逐小节读谱，直接XML用于确认音高拼写、精确duration/divisions、type、dot、调式、voice和tie属性。没有通过ScoreBridge重新渲染原XML来充当原作者谱面，也没有用ScoreBridge结果生成预期。

固定转录位于`scripts/phase6/build_round2_oracles.py`。每个小节以音名/八度和时值令牌固定；查表记录C大调、XML声明的A自然小调与D自然小调的简谱答案。Fraction只展开这些已录入时值并检查每节合计，不计算通用音高转换，不读取XML或actual数据。完整输出为`oracles.json`。

| 文件 | 核对范围 | 声部/设置 | 事件与重点 |
| --- | --- | --- | --- |
| Echigo-Jishi | PDF第1页全部8行；XML1–47节 | P1 / voice 1 / 原谱0 major / 参考C4 | 163音符+6休止。15和17节F#5在该节第一音显示升号，第二次省略；45节附点16分+32分。PDF的slur不当tie |
| Takai-Yama | PDF第1页全部两行；XML1–17节 | P1 / voice 1 / 原谱0 minor / 参考A4 / natural-minor | 44音符+2休止。A4=1，G4=低八度7，C4=低八度3，C5=3；第5节单附点。PDF没有文字标明西方调式，采用XML明确mode，不凭末音D4改调 |
| Sakura-Koto | PDF第1页全部三行；XML1–14节 | P1 / voice 1 / 原谱-1 minor / 参考D4 / natural-minor | 51音符。D5=高八度1，Bb4=6且不重复加降号；源谱连奏线不转为延音线 |
| Suiryo-Bushi | PDF第1页全部四行；XML0–39节 | P1 / voice 1 / 原谱0 major / 参考C4 | 98音符+7休止。0节两八分E5合计1拍，implicit=yes；后39节各2拍；6条跨小节tie独立核对 |
| Dodoitsu | PDF与XML的弱起、9/20/21节和弦及24节结尾 | P1 / voice 1 | 只验证结构与正确拒绝，未建立127事件的完整简谱oracle，不计入全曲转换正确数量 |

Poppler对旧PDF报告Symbol/ArialUnicode替代字体和Sakura Type3字形边界警告。已实际查看音符、谱线、时值、调号及连线；首行部分谱号/文本有渲染缺字，谱号另由源XML的clef确认。这不是打印保真或字体兼容性验收。

## 预期转录勘误 E6-R2-01（保留失败，不改产品）

首次新增12项测试为10通过、2失败，两项失败同因：Suiryo-Bushi手工预期漏录34→35节的D5延音。实际引擎给6条，初稿只有5条。没有据此直接把actual复制为expected。

重新放大原作者PDF第四行，34节二分D5至35节首四分D5的弧线清晰可见；直接原始XML34节有`tie type="start"`及`tied type="start"`，35节首音对应stop。由这两份独立源证据确定应为6条，补入固定端点`[34,0,35,0]`。其他音符和全部原有第一批预期均未修改，产品代码没有改动。

证据保存在`qa-results/phase6-round2/initial-tests.log`、`oracles-before-tie-review.json`、`transcript-before-tie-review.py`、`suiryo-tie34.png`及原始PDF/XML。后续12项通过日志为`reviewed-tests.log`。这是测试转录勘误，不列为“修复产品Bug”，也不能隐去第一次失败。

6条延音（小节号，0基事件下标）：2:1→3:0、6:2→7:0、9:1→10:0、17:2→18:0、34:0→35:0、38:1→39:0。

## 不支持项与来源解释

Dodoitsu在9节0拍有C4/E4同voice和弦，20、21节也有和弦；所有成员保留相同起点，不能擅自只留上声部。24节实际3拍却未标implicit，另有欠拍warning。转换首先明确报UNSUPPORTED_POLYPHONY；没有删去后续和弦/末节来获取“弱起通过样本”。

Echigo-Jishi的下载是官方外部原始MXL，其XML声明Finale v27.0 for Mac。来源页声明MusicXML示例可能经过手工编辑，所以我们核对文件事实，不承诺原生导出未经上游改动。四种软件各自原生MXL覆盖仍不足。
