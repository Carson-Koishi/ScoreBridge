# Phase 6 外部兼容性样本

> 第二批已加入`round2/`：5份外部完整旋律文件及原始PDF，4份全部事件核对通过、1份正确拒绝。累计37份文件；第一批下列30外部+2人工及其固定答案保持不变。详见[第二批说明](round2/README.md)。

本目录是测试数据，不会被生产应用导入或自动上传。24份外部真实制谱软件导出测试谱 + 6份社区回归文件；另2份人工ZIP包装衍生对照单列。不是30首完整作品，也不是四种软件所有版本的兼容保证。

## 文件与来源

- `originals/`：原样保留24份厂商导出XML及6份社区文件。社区5份文本下载时仅规范化末尾换行，不把维护后的测试文件冒充厂商原始导出。
- `references/`：作者随档提供的24份PDF及社区90a包内PDF。
- `derived/`：本地正常/CRC损坏MXL，名称和清单明确标为人工包装；原始XML保留。
- `scorewriter-sources.json`、`suite-sources.json`、`derived-sources.json`：每个文件的地址、固定版本/归档、SHA-256、授权与修改说明。
- `inventory.json`：从原始XML独立提取的软件声明、格式版本、part/staff/voice、调号、拍号、结构数量。
- `cases.json`：独立审查后固定的解析/拒绝/人工选择预期。
- `oracles.json`：固定音乐语义答案；生成脚本是已读谱转录的展开器，不能读取本产品输出。
- `observed-results.json`：实际执行观察结果，仅供报告，测试不能把它当答案。
- `REVIEW_NOTES.md`：核对依据、声部、独立读谱内容、原谱PDF与XML差异、无法核对的部分。

## 署名与许可

外部软件导出测试谱：Klaus Rettinghaus、Kaspar Querfurth、Gerrit Bogdahn，Enote GmbH，2023，*MusicXML export comparison files*，Version 1.0，[DOI 10.5281/zenodo.8305206](https://doi.org/10.5281/zenodo.8305206)。授权 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，原文 `licenses/scorewriter-LICENSE`、引用 `licenses/scorewriter-CITATION.cff`。仅选取文件，未改原始XML/PDF；人工MXL衍生变化在清单注明。不暗示作者认可本产品。

社区样例：Reinhold Kainhofer / GNU LilyPond project (2010–2016)，Michael Scott Asato Cuthbert (2016–2026)，后由 W3C Music Notation Community Group 维护，MIT，原文见 `licenses/suite-LICENSE` 与 `licenses/suite-README.md`。固定 commit `77c19f7e819154c70ca1a1992e80dcda8ff82fea`。90a 内部同时标为 Public Domain；本目录仍保留社区MIT许可，不删除署名。

这些数据的许可证不被项目根MIT覆盖，也不会作为应用示例打进 dist。分发源码时应保留本目录的署名和许可。

## 复验

```powershell
$env:SCOREBRIDGE_COMPAT_INSPECT='1'
npm test
python scripts/phase6/report_compatibility.py
```

测试只读取本地固定样本；只有明确执行 `python scripts/collect_phase6.py` 才联网获取Zenodo归档（校验MD5，遇到已有不同内容文件拒绝覆盖）。社区文件的固定下载地址已逐项记录，可独立取回并按清单SHA-256核对。

`build_reviewed_oracles.py` 和 `build_cases.py` 用于维护已审查的转录/人工包装，不是测试自动更新模式；禁止为了消除失败从 actual 生成 expected。
