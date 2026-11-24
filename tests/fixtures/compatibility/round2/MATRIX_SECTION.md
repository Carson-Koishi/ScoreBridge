## 第二批补充：完整旋律（2026-11-09）

**累计37份文件：35外部、2人工；真实软件来源29份，其中Finale 11，其他三种各6。** 上面的32份和未覆盖描述是第一批历史记录。本批补齐4份完整旋律、显式minor参数、完整弱起/延音，以及1份外部Finale来源MXL。逐份SHA-256/授权见[第二批清单](../tests/fixtures/compatibility/round2/sources.json)，核对见[第二批报告](PHASE6_ROUND2_REPORT.md)。

| 文件 | 软件声明 | MusicXML / 格式 | P/S/V | 调号/拍号 | 主要结构 | 范围及Parser/Conversion实测 |
| --- | --- | --- | --- | --- | --- | --- |
| Echigo-Jishi | Finale v27.0 for Mac；官方可能上游手工编辑 | 4.0 / MXL | 1/1/1 | 0 major / 2/4 | 47节169事件，升F、休止、附点、16/32分 | 支持，ok / ok；原PDF+XML全事件一致 |
| ZMS02-Takai-Yama | Finale 2005 for Windows + Dolet Light 2005 | DTD 1.0，root无version / XML | 1/1/1 | 0 minor / 2/4 | 17节46事件，低八度、单附点、休止 | 支持源文件A自然小调参数，ok / ok；全事件一致 |
| NGS04-Sakura-Koto | 同上 | DTD 1.0，root无version / XML | 1/1/1 | -1 minor / 4/4 | 14节51事件，Bb、二分音值、八度 | 支持源文件D自然小调参数，ok / ok；全事件一致 |
| JPM009-Suiryo-Bushi | 同上 | DTD 1.0，root无version / XML | 1/1/1 | 0 major / 2/4 | 40节105事件，1拍implicit弱起，6条跨节tie | 支持，ok / ok；全事件一致 |
| JPM093-Dodoitsu | 同上 | DTD 1.0，root无version / XML | 1/1/1 | 0 major / 4/4 | 25节127事件，弱起，同voice和弦，末节欠拍 | 超出单旋律范围，ok / unsupported；UNSUPPORTED_POLYPHONY，另保留MEASURE_LENGTH_MISMATCH |

所有新增文件由Tom Potter明确捐赠为公版，保留原作者PDF/XML署名；没有修改下载字节。四份支持文件另有IGNORED_NOTATION提示：全事件音符转换正确不代表力度、歌词、slur等排印全部保留。民族曲调调式不由本程序重判。

累计固定语义预期23份文件、24场景、705事件；完整原谱与XML核对18份，另2份PDF/XML差异、3份XML-only。默认场景19 ok、6 needs-decision、11 unsupported；不把拒绝记作成功转换。四种软件各自未经编辑的原生MXL、多Part/Staff、双附点和中途转调等余项仍未完全覆盖。
