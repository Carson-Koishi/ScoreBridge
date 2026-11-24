# Phase 6 第二批：完整旋律与实际弱起

日期：2026-11-09。5份外部文件，5份原始参考PDF；不是人工生成的MusicXML，不改动第一批样本。4份全事件核对通过，1份作为超出单旋律范围的拒绝回归。

## 来源与授权

- Tom Potter 将本页日本歌曲的原始转录捐赠为公版，见作者的 [Japanese Music / Public Domain](https://www.daisyfield.com/music/htm/-genres/japan.htm) 声明。PDF页脚及XML的rights字段保留署名和公版声明。原编曲者、出版物、年份以各原始PDF为准，不用本项目MIT许可证替代这些记录。
- 《越後獅子》取自 [MakeMusic MusicXML官方示例](https://www.musicxml.com/music-in-musicxml/example-set/)，下载的原始MXL未重压缩。网页说明该批文件由Finale v27导出后可能经过上游手动编辑，所以这里只称“Finale来源的官方MXL”，不能称“已证明完全未经编辑的原生MXL”。
- 其他4份XML来自原转录者Daisyfield网站，内部标记Finale 2005 for Windows / Dolet Light for Finale 2005。作者也明确说明使用Finale及其他工具生成派生格式。
- `sources.json`逐份记录文件下载地址、软件声明、日期、SHA-256、PDF下载地址及校验值、调号、拍号、声部数量。没有版本属性的旧XML按DTD声明记录MusicXML 1.0，模型的`musicXmlVersion`仍为null，不填造属性。
- `licenses/PROVENANCE.md`记录原作者声明和来源链接；来源网页完整HTML归档在本地`qa-results/phase6-round2/source-pages.zip`用于审查，不执行网页脚本、不随样本库分发、不加入应用。

## 样本清单

| ID | 文件 | 小节/事件 | 本轮结果 |
| --- | --- | --- | --- |
| echigo-jishi | originals/Echigo-Jishi.mxl | 47 / 169 | 原始谱面与XML全部事件核对，通过；C调解释、升F、附点、32分音值、休止 |
| takai-yama | originals/ZMS02-Takai-Yama.xml | 17 / 46 | 全部事件核对，通过；XML显式0/minor，按A自然小调解释 |
| sakura-koto | originals/NGS04-Sakura-Koto.xml | 14 / 51 | 全部事件核对，通过；XML显式-1/minor，按D自然小调解释 |
| suiryo-bushi | originals/JPM009-Suiryo-Bushi.xml | 40 / 105 | 全部事件核对，通过；1拍弱起、后续2/4、6条跨小节延音 |
| dodoitsu | originals/JPM093-Dodoitsu.xml | 25 / 127 | 含同voice和弦，明确UNSUPPORTED_POLYPHONY；末节另有未标implicit的欠拍，不删音、不补拍 |

## 复验

正常测试完全离线：`npm test`。固定预期在`oracles.json`，来源于原始PDF读谱和原始XML校核，不读取ScoreBridge输出。

`python scripts/phase6/build_round2_oracles.py`只展开已固定的人工转录和有限答案表，不是从实际输出更新快照。详细核对与一次转录勘误见 [REVIEW_NOTES.md](REVIEW_NOTES.md)。

如原始文件缺失，可显式运行`python scripts/phase6/fetch_round2_sources.py`；它下载清单中的源文件/PDF，先校验固定SHA-256，发现现有文件不同则拒绝覆盖。下载站点没有固定commit，上游变化会校验失败，不能擅自更新哈希使测试通过。

## 证据边界

这4份是完整发布的单旋律转录，不等于出版物中的所有作品，也不代表每家制谱软件都已通过完整作品测试。小调测试验证XML显式minor参数的确定性转换；日本传统曲调的调式不能仅凭零升降号或最后一个音推断，本轮不自动重判民族调式，也不把这些文件等同于西方和声/旋律小调的全面验证。没有第二位人工审谱者复核。

候选检索下载到`qa-results/phase6-round2/candidates/`的其他文件没有纳入本批样本或通过率。music21巴赫候选、舒曼官方转录没有取得足够明确的逐文件再分发授权证据，未加入回归样本库。
