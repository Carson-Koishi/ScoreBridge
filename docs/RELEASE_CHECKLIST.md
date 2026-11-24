# V1.0.0 发布检查清单

日期：2026-11-09；本地包版本：`1.0.0-rc.1`，仍为 `private:true`。

## 已完成

- [x] 保留原始审查报告，按模块修复，没有破坏性 Git 操作。
- [x] 长标题/副标题完整排版、动态音乐起点和多页续排。
- [x] 九种目标宽度的长文本响应式回归。
- [x] 有界 MXL CRC 校验，真实损坏/正常样例及恢复测试。
- [x] 纯音乐转换、编辑、撤销重做和导出一致性回归。
- [x] PDF/PNG 多页实际下载、2×/3×、密集音符/跨页延音及基础压力验收。
- [x] Vitest 262 项；Edge 19 项；WebKit 19 项；Firefox 19 项；TypeScript 和生产构建。
- [x] 字体/依赖许可核对，根 LICENSE 采用 MIT、版权标注 ScoreBridge contributors；JSZip 选择 MIT 分支。
- [x] 33 个运行依赖原始许可整理，public/THIRD_PARTY_NOTICES.txt 随生产包分发。
- [x] 官方 npm registry 运行依赖审计 0 已知漏洞（当次结果）。
- [x] README、修复报告、QA 报告、运行与测试命令、已知限制、路线图。
- [x] 生产源码无测试假数据/临时 console 调试；历史审查与 QA 产物保留本地但排除版本控制。
- [x] 保留本地处理；没有上传、账号、云端数据库或 AI 转换。
- [x] Firefox：通过独立浏览器目录恢复，19 项全量通过。默认缓存启动问题未更改系统环境修复；使用文档中的隔离命令。

## 尚未完成 / 不可宣称通过

- [ ] 真实 iPhone/Android/iPad、实体打印和屏幕阅读器验收。
- [ ] 长时间内存 soak、全部资源上限压力组合、自动视觉基准及完整 MusicXML 软件兼容矩阵。
- [ ] 消除 OSMD 大 chunk 警告：依赖已独立分块，尚未以风险重构削减其体积。
- [ ] 初始化 Git、建立远程仓库及 CI：当前不是 Git 仓库，本次没有擅自创建远程或发布。
- [ ] 正式 V1.0.0 tag / GitHub Release / 线上部署：明确未执行。

## 公开发布前由用户确认

1. 发布页准确声明 Edge/WebKit/Firefox 的实际验证环境、单旋律范围和已知限制，不声称真机/打印验收。
2. MIT 许可和 `ScoreBridge contributors` 署名是否符合实际贡献者归属；如需个人/组织署名，发布前据实补充，不伪造姓名。
3. 代码托管归属、仓库名称、正式版本标签、域名及发布说明。
4. 在本候选版证据基础上决定正式发布；任何远程推送、公开 Release、生产部署另需明确授权。

## 本地复验

```powershell
npm ci
npm run licenses
npm test
npm run typecheck
npm run build
$env:PLAYWRIGHT_BROWSER='chromium'
$env:PLAYWRIGHT_CHANNEL='msedge'
npm run test:e2e
$env:PLAYWRIGHT_BROWSER='webkit'
npm run test:e2e
npm run qa:stress
```

Firefox 使用 `npm run test:e2e:firefox` 在独立目录运行同一完整套件。WebKit 可先运行 `npx playwright install webkit` 安装；Firefox 脚本会自动安装到独立目录；安装成功不等于浏览器启动/功能验收成功。

报告：[修复过程](PHASE5_FIX_REPORT.md) · [最终 QA](FINAL_QA_REPORT.md) · [依赖授权](DEPENDENCY_LICENSES.md)。

候选版状态：**SCOREBRIDGE V1.0.0 RELEASE CANDIDATE READY**。正式公开发布操作仍由用户授权；没有推送或部署。
