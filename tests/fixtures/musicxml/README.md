# Phase 0 MusicXML fixtures

这些文件是原创的最小测试乐句，不是产品演示输出。五份 `.musicxml` 覆盖 C 大调、G 大调、A 自然小调、变音与基本节奏；`.xml` 与 `.mxl` 用于后续文件导入等价测试。

所有主样例使用 MusicXML 4.0、单 part（P1）/staff（1）/voice（1）、4/4、divisions=4。第二小节起省略 attributes，依赖继承。各事件有对应的独立人工期望，不含自动生成的转换答案。

`expected.json` 的每个事件为：

```text
[pitchSpelling, pitchNumber, durationQ, writtenType, dots, sourceAccidental]
```

- 拼写例如 `C#4`、`Db4`；休止为 `rest`，其 pitchNumber 为 null。
- durationQ 以四分音符为 1，用 `"1/4"` 等分数字符串避免浮点误差。
- sourceAccidental 是 XML 中的显示符号；null 不表示音高必然是自然音。
- `c-major.xml` 与 `c-major.musicxml` 完全相同。
- `c-major.mxl` 是真实 ZIP 包；第一项 `mimetype` 不压缩，`META-INF/container.xml` 指向 `scores/c-major.musicxml`。解压主谱与原 XML 字节相同。
- `accidentals.musicxml` 有意让第二小节首 F♯ 不带 accidental，验证实际音高不依赖显示符号。不能把此解析边界样例当成理想人工排印范本。

从项目根目录运行：

```shell
python scripts/check_phase0_fixtures.py
```

脚本仅依赖 Python 3 标准库，是开发素材检查工具，不是 ScoreBridge 产品 Parser，也不参与浏览器运行。它不证明 XSD 全量有效、OSMD 兼容或简谱排版正确。具体预期和后续自动化测试见 [TEST_CASES.md](../../../docs/TEST_CASES.md)。

## Phase 7 连音样例

`tuplets.musicxml`：原创、人工构造，CC0-1.0，不是厂商导出样本。P1 / Voice 1、C 大调、4/4、divisions=12，两个小节均四拍，共 21 个事件。

- 第 1 小节：C5 D5 E5 各 1/3 拍（3:2 八分三连音）；F5 一拍；休止/G5/A5 各 1/3 拍（三连音）；C5 一拍。
- 第 2 小节：C6 B5 A5 G5 F5 E5 各 1/6 拍（6:4 十六分六连音）；C5 C5 E5 F5 G5 A5 各 1/6 拍（同类六连音，前两个 C5 延音）；二分休止两拍。
- 第一组简谱为高八度 `1 2 3`、单减时线，组上标 3。第二小节首音为高两八度 1、两条减时线，组上标 6。

该文件不加入旧 Phase 0 expected.json，专用断言见 tests/unit/conversion/tuplets.test.ts 与浏览器 tests/e2e/tuplets.spec.ts。
