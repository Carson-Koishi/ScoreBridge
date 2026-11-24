# CRC 对照样例

valid.mxl 是正常 STORE 压缩包；corrupt-note.mxl 仅将第一处 `<step>C</step>` 改成 D，不更新 CRC。可用 JSZip 的 checkCRC32:true 独立验证后者损坏。文件来自项目 C 大调静态样例，无外部用户数据。自动测试另动态构建同类主谱及附加文件损坏包。
