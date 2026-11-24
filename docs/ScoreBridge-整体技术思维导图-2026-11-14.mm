<?xml version='1.0' encoding='utf-8'?>
<map version="1.0.1">
  <node TEXT="ScoreBridge｜五线谱 → 简谱" ID="n0">
    <node TEXT="01 · 项目是做什么的" ID="n1" POSITION="right" FOLDED="true">
      <node TEXT="最终目标：把五线谱变成可校对、可打印的数字简谱" ID="n2">
        <node TEXT="用户看见的效果：上传乐谱 → 检查识别结果 → 得到简谱 → 编辑 → 下载" ID="n3" />
        <node TEXT="主要场景：单旋律乐谱；暂不承诺完整钢琴、多声部、和弦" ID="n4" />
      </node>
      <node TEXT="两种输入，难度不同" ID="n5">
        <node TEXT="【已完成】MusicXML / XML / MXL：已经写明音高和节奏的“乐谱数据文件”" ID="n6" />
        <node TEXT="【实验】PNG / JPG / PDF：只有像素，先要由 OMR 把图读成乐谱数据" ID="n7" />
        <node TEXT="PDF 不是 MusicXML：即便视觉很清晰，也不能直接交给现有简谱转换器" ID="n8" />
      </node>
      <node TEXT="当前交付形态" ID="n9">
        <node TEXT="【已完成】浏览器本地网页：文件解析、转换、编辑和导出在本机进行" ID="n10" />
        <node TEXT="【实验】本机命令行识谱：先生成 XML/MXL，再导入网页" ID="n11" />
        <node TEXT="【待完成】图片/PDF 网页上传并一键识谱" ID="n12" />
        <node TEXT="尚无正式云识谱服务、账号系统、安装版桌面产品或确认的公开发布" ID="n13" />
      </node>
    </node>
    <node TEXT="02 · 从输入到输出，整条链怎么走" ID="n14" POSITION="right" FOLDED="true">
      <node TEXT="路线 A：已有乐谱数据文件【现有主流程】" ID="n15">
        <node TEXT="第 1 步：选择或拖入 MusicXML / XML / MXL" ID="n16" />
        <node TEXT="第 2 步：安全检查；压缩包先解压，再找主乐谱文件" ID="n17" />
        <node TEXT="第 3 步：Parser 读取音符、小节、调号和声部" ID="n18" />
        <node TEXT="第 4 步：生成 ScoreDocument，统一保存原谱音乐信息" ID="n19" />
        <node TEXT="第 5 步：选择分部、声部、调性和简谱规则" ID="n20" />
        <node TEXT="第 6 步：转换器生成 JianpuDocument，决定 1～7、升降号和八度点" ID="n21" />
        <node TEXT="第 7 步：左边看原五线谱，右边看和编辑简谱" ID="n22" />
        <node TEXT="第 8 步：排成 A4 页面，导出 PDF / PNG / 多页图片 ZIP" ID="n23" />
      </node>
      <node TEXT="路线 B：图片/PDF【目标流程，尚未整体交付】" ID="n24">
        <node TEXT="第 1 步【待完成】：网页选择图片或 PDF，检查大小、格式和页数" ID="n25" />
        <node TEXT="第 2 步【实验】：PDF.js 把指定 PDF 页变成图片" ID="n26" />
        <node TEXT="第 3 步【局部实验】：旋转、裁切、去畸变、提高清晰度；完整链待做" ID="n27" />
        <node TEXT="第 4 步【本机实验】：OMR 引擎识别谱线、音符及音乐结构，输出 MusicXML" ID="n28" />
        <node TEXT="第 5 步【待完成】：原图与识别后的五线谱并排校对，确认漏音、错音和小节" ID="n29" />
        <node TEXT="第 6 步【已有接口可复用】：把识别 MusicXML 送入路线 A 的安全检查与解析" ID="n30" />
        <node TEXT="第 7 步【现有选择功能】：确认声部和调性；当前识别输出常缺少调式信息" ID="n31" />
        <node TEXT="第 8 步【已有】：转简谱、编辑和导出" ID="n32" />
      </node>
      <node TEXT="两条路线的连接点：MusicXML" ID="n33">
        <node TEXT="OMR 负责“看懂图片”；转换器负责“按乐理改写表达”" ID="n34" />
        <node TEXT="当前没有直接让聊天模型看图后随意生成简谱的流程" ID="n35" />
        <node TEXT="音高识别正确仍可能小节结构错误；必须通过音乐结构校验" ID="n36" />
      </node>
    </node>
    <node TEXT="03 · 完整技术分层：每层负责什么" ID="n37" POSITION="right" FOLDED="true">
      <node TEXT="界面层：让用户选文件、看乐谱、操作按钮" ID="n38">
        <node TEXT="React + TypeScript：页面与交互逻辑，并用类型检查减少错误" ID="n39" />
        <node TEXT="Tailwind CSS：页面样式；Zustand：保存当前编辑状态" ID="n40" />
        <node TEXT="Vite：开发预览和生成可发布网页文件" ID="n41" />
      </node>
      <node TEXT="导入与安全层：接收文件并检查是否能安全读取" ID="n42">
        <node TEXT="JSZip：读取 MXL 压缩乐谱；检查主文件、路径、CRC 和资源限额" ID="n43" />
        <node TEXT="XML 检查：限制外部资源和不安全内容，避免意外读取网络资源" ID="n44" />
        <node TEXT="对应目录：src/adapters/import" ID="n45" />
      </node>
      <node TEXT="音乐核心层：把数据读懂、校验，再转成简谱" ID="n46">
        <node TEXT="MusicXML Parser → ScoreDocument：解析原谱结构" ID="n47" />
        <node TEXT="精确分数时间：减少节拍累加误差，检查小节长度" ID="n48" />
        <node TEXT="转换规则 → JianpuDocument：计算数字音级、八度、记号与节奏" ID="n49" />
        <node TEXT="对应目录：src/core/musicxml、model、conversion、editing、layout" ID="n50" />
      </node>
      <node TEXT="显示、编辑与导出层" ID="n51">
        <node TEXT="OSMD：把原始 MusicXML 显示成五线谱，作为只读对照" ID="n52" />
        <node TEXT="自有 SVG 渲染器：显示简谱、八度点、减时线与连音标记" ID="n53" />
        <node TEXT="编辑状态：选音、改音高/时值、撤销重做；不改写原始文件" ID="n54" />
        <node TEXT="pdf-lib + 图片生成：导出 PDF、PNG；当前 PDF 是栅格图像型" ID="n55" />
      </node>
      <node TEXT="图片识谱层【隔离实验，尚未进正式产品】" ID="n56">
        <node TEXT="PDF.js：把 PDF 页面变成图像，不负责读音符" ID="n57" />
        <node TEXT="Audiveris / homr / oemer：候选识谱引擎，最终选型尚未定案" ID="n58" />
        <node TEXT="ONNX：模型文件格式；ONNX Runtime：让模型运行的执行工具" ID="n59" />
        <node TEXT="WASM：浏览器里用 CPU 计算；WebGPU：尝试用图形硬件加速" ID="n60" />
        <node TEXT="Web Worker：让识谱计算在后台任务中运行；完整进度/取消流程待做" ID="n61" />
      </node>
      <node TEXT="质量与交付层" ID="n62">
        <node TEXT="Vitest：检查解析、转换、编辑和指标计算等逻辑" ID="n63" />
        <node TEXT="Playwright：实际操作浏览器，检查展示、编辑和下载" ID="n64" />
        <node TEXT="样本清单、模型校验、日志与许可报告：让实验可追溯" ID="n65" />
        <node TEXT="正式产品目前不依赖云端数据库或识谱服务器" ID="n66" />
      </node>
    </node>
    <node TEXT="04 · 已完成的功能清单" ID="n67" POSITION="right" FOLDED="true">
      <node TEXT="【已完成】文件导入" ID="n68">
        <node TEXT="选择、拖入、替换、取消和错误提示" ID="n69" />
        <node TEXT="XML / MusicXML / MXL 解析与安全限额" ID="n70" />
        <node TEXT="防止旧任务覆盖新文件结果" ID="n71" />
      </node>
      <node TEXT="【已完成】单旋律简谱转换" ID="n72">
        <node TEXT="大调、小调；常用调号；主音和八度基准选择" ID="n73" />
        <node TEXT="升降还原及重升重降；高低八度点" ID="n74" />
        <node TEXT="全音符至六十四分音符、单/双附点、休止符" ID="n75" />
        <node TEXT="合法延音线、弱起与调号变化；不支持的结构明确报错" ID="n76" />
        <node TEXT="手动改主音解释不是整体移调；未知调式需要用户选择" ID="n77" />
      </node>
      <node TEXT="【已完成但有边界】连音组" ID="n78">
        <node TEXT="有限 3:2 三连音与 6:4 六连音" ID="n79" />
        <node TEXT="同小节、同谱表、等书写时值、无附点、非嵌套且边界明确" ID="n80" />
        <node TEXT="含连音小节允许改音高，但禁止改节奏和附点" ID="n81" />
      </node>
      <node TEXT="【已完成】左右对照与编辑" ID="n82">
        <node TEXT="原五线谱只读；简谱可选音并改音高、八度、支持的时值和附点" ID="n83" />
        <node TEXT="延音关联音高同步；撤销/重做最多 100 步" ID="n84" />
        <node TEXT="小节时值不合法时提示并阻止导出" ID="n85" />
      </node>
      <node TEXT="【已完成】A4 排版与导出" ID="n86">
        <node TEXT="多页预览；PDF；2 倍/3 倍 PNG；多页 PNG ZIP" ID="n87" />
        <node TEXT="预览与导出共用排版；支持取消与过期任务保护" ID="n88" />
      </node>
      <node TEXT="已有功能的边界" ID="n89">
        <node TEXT="不支持任意钢琴谱、完整复调、和弦或复杂连音" ID="n90" />
        <node TEXT="暂无音符增删、工程自动保存、MusicXML 回写、播放和 MIDI" ID="n91" />
        <node TEXT="连音跨行、长休止符表达、页面疏密仍需改进，尚非出版级排版" ID="n92" />
      </node>
    </node>
    <node TEXT="05 · 图片识谱做到哪里：证据与边界" ID="n93" POSITION="right" FOLDED="true">
      <node TEXT="【实验通过】Audiveris 与 homr 的短谱对照" ID="n94">
        <node TEXT="3 首原创短谱，每首制成清晰图、模拟扫描图、模拟拍照图，共 9 图" ID="n95" />
        <node TEXT="加 1 份单页 PDF；两个引擎分别输出 10 份可解析 XML/MXL" ID="n96" />
        <node TEXT="每个引擎共 98 个参考事件的音高/休止与时值吻合" ID="n97" />
        <node TEXT="使用参考调性后简谱比较通过；未经辅助仍需要确认调式" ID="n98" />
        <node TEXT="仅 3 首独立短谱；合成扫描/拍照不等于真实扫描和实拍验收" ID="n99" />
      </node>
      <node TEXT="【实验通过但暴露错误】3 份外部数字排版作品" ID="n100">
        <node TEXT="homr 的事件比较为 46/46、51/51、105/105" ID="n101" />
        <node TEXT="前两份补充参考调性后通过；第三份弱起小节结构错误，被严格拒绝" ID="n102" />
        <node TEXT="Audiveris 的 144 DPI 输入失败；其中一份改为 300 DPI 后通过" ID="n103" />
        <node TEXT="清晰度与谱线像素间距会影响识别；300 DPI 不是任意照片的成功保证" ID="n104" />
      </node>
      <node TEXT="【实验通过】浏览器模型与 PDF 局部步骤" ID="n105">
        <node TEXT="四种桌面浏览器完成 PDF 指定页渲染" ID="n106" />
        <node TEXT="四种测试环境跑通 homr 分割模型 WASM" ID="n107" />
        <node TEXT="Edge 跑通编码器和解码器第一步；部分 WebGPU 请求成功" ID="n108" />
        <node TEXT="还缺完整解码循环、音乐结构重建、全页 XML 生成与产品集成" ID="n109" />
      </node>
      <node TEXT="【实验通过】识别文件接入现有编辑器" ID="n110">
        <node TEXT="真实 homr 输出导入 Edge，显示五线谱与 8 个简谱事件" ID="n111" />
        <node TEXT="改音高、撤销、实际下载 PDF/PNG 验证通过" ID="n112" />
        <node TEXT="此项使用已保存的识别 XML，不是在网页测试内重新识图" ID="n113" />
      </node>
      <node TEXT="【未跑通完整流程】oemer" ID="n114">
        <node TEXT="遇到运行时兼容问题；一次实际 CPU 推理运行到 300 秒超时" ID="n115" />
        <node TEXT="采样峰值约 4.19 GiB，无可用 XML；不能给出其准确率" ID="n116" />
      </node>
      <node TEXT="最新留存测试：2026-11-11" ID="n117">
        <node TEXT="38 个测试文件、376 项通过；生产构建通过" ID="n118" />
        <node TEXT="新增 Edge 编辑导出测试 1 项通过" ID="n119" />
        <node TEXT="模型和测试并发曾出现 Worker 错误；限制测试并发后通过" ID="n120" />
      </node>
    </node>
    <node TEXT="06 · 需要什么电脑、软件和材料" ID="n121" POSITION="left" FOLDED="true">
      <node TEXT="你的电脑【2026-11-14 实际读取】" ID="n122">
        <node TEXT="CPU：Intel Core Ultra 7 255HX，系统报告 20 核 / 20 逻辑处理器" ID="n123" />
        <node TEXT="内存：系统可见约 15.4 GiB，约 16GB 级别" ID="n124" />
        <node TEXT="显卡：NVIDIA RTX 5060 Laptop，约 8GB 显存；另有 Intel 集显" ID="n125" />
        <node TEXT="已支撑当前网页与短谱 CPU 实验；不代表完整大谱、并行任务和手机验收" ID="n126" />
      </node>
      <node TEXT="使用现有 MusicXML 网页" ID="n127">
        <node TEXT="需要：能运行该网页的桌面浏览器、合法的乐谱文件" ID="n128" />
        <node TEXT="无专用显卡或 CUDA 的产品要求；这里主要是解析、规则转换和绘图" ID="n129" />
        <node TEXT="最低 CPU/内存尚未系统测定；不能把本机配置当作最低门槛" ID="n130" />
        <node TEXT="当前无账号或付费识谱 API 依赖；网页加载方式仍取决于部署" ID="n131" />
      </node>
      <node TEXT="运行本机图片识谱实验" ID="n132">
        <node TEXT="Audiveris：Java 环境；本次解包发行包自带 JVM，Java 堆上限设置 2 GiB" ID="n133" />
        <node TEXT="homr：隔离 Python 3.12 环境、推理依赖及约 150.2 MiB 的三个 ONNX 模型" ID="n134" />
        <node TEXT="oemer：本轮使用独立 Python 3.11 环境；完整流程尚未成功" ID="n135" />
        <node TEXT="首次需要取得程序、模型及依赖；准备后已做本地文件推理实验" ID="n136" />
        <node TEXT="模型大小不等于总磁盘占用；Python、运行库、样本、缓存和日志另占空间" ID="n137" />
      </node>
      <node TEXT="已测资源占用【短谱、CPU、特定环境】" ID="n138">
        <node TEXT="Audiveris：约 9.7～33.4 秒；Java 采样峰值约 405～436 MiB" ID="n139" />
        <node TEXT="homr：约 8.2～16.3 秒；采样进程树峰值约 890～895 MiB" ID="n140" />
        <node TEXT="oemer：一次 300 秒超时；采样峰值约 4.19 GiB" ID="n141" />
        <node TEXT="这些是被测进程记录，不是整机内存最低要求，也不是手机性能" ID="n142" />
      </node>
      <node TEXT="显卡到底起什么作用" ID="n143">
        <node TEXT="CPU 路径已跑通 Audiveris/homr 的短谱实验，独显不是该路径的必要前提" ID="n144" />
        <node TEXT="WebGPU 可能加速部分模型，但受浏览器、驱动、算子和实现影响" ID="n145" />
        <node TEXT="原生 CUDA 加速尚未实测；没有可确认的最低显存或加速倍数" ID="n146" />
        <node TEXT="本轮分割探针中 WebGPU 并未快于 WASM；不能承诺显卡更强就一定更快" ID="n147" />
        <node TEXT="当前证据不支持“必须买更强显卡”；先完成软件链路与基准测试" ID="n148" />
      </node>
      <node TEXT="继续开发需要的软件" ID="n149">
        <node TEXT="Node.js ≥ 22.12.0、npm、项目依赖；构建由 TypeScript 与 Vite 完成" ID="n150" />
        <node TEXT="浏览器自动化环境；复现实验时保留固定 Python/运行时版本" ID="n151" />
        <node TEXT="浏览器模型资源需正确部署；完整离线缓存和取消机制仍需实现" ID="n152" />
      </node>
      <node TEXT="电脑以外的必要条件" ID="n153">
        <node TEXT="清晰、完整、尽量正拍的乐谱；真实扫描和手机照片配对样本" ID="n154" />
        <node TEXT="独立正确答案：原始 MusicXML 与人工音乐结构复核" ID="n155" />
        <node TEXT="可分发的模型、代码和训练数据授权；MIT 运行时不替模型解决授权" ID="n156" />
        <node TEXT="Audiveris/homr 涉及 AGPL；oemer 的代码、权重和数据许可需分开确认" ID="n157" />
        <node TEXT="用户能确认调性；错音/漏音校对流程与失败提示需要补齐" ID="n158" />
      </node>
    </node>
    <node TEXT="07 · 尚缺哪些模块与验收" ID="n159" POSITION="left" FOLDED="true">
      <node TEXT="【待完成】正式图片/PDF 导入入口" ID="n160">
        <node TEXT="文件/页数限额、PDF 选页、多任务状态、真实进度、取消与重试" ID="n161" />
      </node>
      <node TEXT="【待完成】完整识谱流程" ID="n162">
        <node TEXT="全页预处理、谱行定位、循环解码、音乐结构与 MusicXML 重建" ID="n163" />
        <node TEXT="多页乐谱拼接；调式缺失、弱起、小节长度和缺漏事件处理" ID="n164" />
      </node>
      <node TEXT="【待完成】人工校对工作台" ID="n165">
        <node TEXT="原图与识别五线谱并排；指出可验证的缺项与错误" ID="n166" />
        <node TEXT="漏音/多音处理；当前编辑器无法通过增删音符完成全面修复" ID="n167" />
        <node TEXT="没有模型置信度时明确未知，不能伪造可信度百分比" ID="n168" />
      </node>
      <node TEXT="【待验证】真实世界质量" ID="n169">
        <node TEXT="实体扫描、实际手机照片、倾斜、阴影、低清、复杂谱面" ID="n170" />
        <node TEXT="密码 PDF、超大文件、反复取消、连续运行内存、移动设备" ID="n171" />
        <node TEXT="音符准确率与全谱结构正确率分别统计" ID="n172" />
      </node>
      <node TEXT="【待决定】交付路线" ID="n173">
        <node TEXT="纯浏览器：用户方便，但完整流程移植和资源管理工作尚多" ID="n174" />
        <node TEXT="本地辅助工具：复用原生识谱，需安装、更新、封装与分发许可确认" ID="n175" />
        <node TEXT="云端服务：需上传授权、服务器、费用和隐私机制；当前未实施" ID="n176" />
      </node>
      <node TEXT="【待完成】长期产品能力" ID="n177">
        <node TEXT="更复杂音乐结构、可靠工程保存、完整校对与更好的打印排版" ID="n178" />
        <node TEXT="正式发布、安装体验和面向普通用户的操作说明" ID="n179" />
      </node>
    </node>
    <node TEXT="08 · 后续工作的依赖顺序" ID="n180" POSITION="left" FOLDED="true">
      <node TEXT="第 1 关：选定可交付路线与许可" ID="n181">
        <node TEXT="决定纯浏览器还是可选本地辅助；未选择之前不把实验路线当正式架构" ID="n182" />
      </node>
      <node TEXT="第 2 关：用真实样本确认质量" ID="n183">
        <node TEXT="收集真实照片/扫描及独立答案，先看识别是否可靠" ID="n184" />
      </node>
      <node TEXT="第 3 关：跑通一张真实图片的完整流程" ID="n185">
        <node TEXT="图像 → XML → 结构校验 → 用户确认 → 简谱 → 实际导出" ID="n186" />
      </node>
      <node TEXT="第 4 关：变成普通用户可操作的网页流程" ID="n187">
        <node TEXT="进度、取消、失败恢复、校对和提示" ID="n188" />
      </node>
      <node TEXT="第 5 关：扩大范围并做性能验收" ID="n189">
        <node TEXT="多页、复杂样本、不同电脑、内存与浏览器兼容性" ID="n190" />
      </node>
      <node TEXT="第 6 关：决定能否正式发布" ID="n191">
        <node TEXT="质量、许可证、打包和回归检查通过后，再标记为图片识谱正式功能" ID="n192" />
      </node>
      <node TEXT="优先瓶颈：完整软件流程、质量与许可" ID="n193">
        <node TEXT="硬件升级不是当前已证实的阻塞点" ID="n194" />
        <node TEXT="本顺序是待办依赖说明，不表示这些工作已经开始或完成" ID="n195" />
      </node>
    </node>
    <node TEXT="09 · 名词速查与项目证据" ID="n196" POSITION="left" FOLDED="true">
      <node TEXT="小白名词速查" ID="n197">
        <node TEXT="OMR：识谱，相当于把乐谱图片变成可编辑音乐数据" ID="n198" />
        <node TEXT="MusicXML：乐谱数据的通用交换文件；MXL 是其压缩形式" ID="n199" />
        <node TEXT="Parser：解析器，按文件规则读取音乐内容" ID="n200" />
        <node TEXT="ScoreDocument：程序内部的原谱信息；JianpuDocument：内部简谱信息" ID="n201" />
        <node TEXT="ONNX：模型文件格式；运行时负责实际执行模型" ID="n202" />
        <node TEXT="WASM / WebGPU：浏览器里分别偏 CPU 执行与图形硬件加速的技术路径" ID="n203" />
        <node TEXT="CPU / 内存 / 显存：计算处理器 / 程序工作空间 / 显卡自己的工作空间" ID="n204" />
        <node TEXT="推理不等于训练：目前运行已有模型识谱，没有训练自己的大模型" ID="n205" />
      </node>
      <node TEXT="六份 OMR 核心报告：docs 目录" ID="n206">
        <node TEXT="OMR_ENGINE_EVALUATION.md：引擎、性能和浏览器结果" ID="n207" />
        <node TEXT="OMR_ARCHITECTURE_DECISION.md：架构选择和准入条件" ID="n208" />
        <node TEXT="OMR_POC_REPORT.md：实验结果与转换导出验证" ID="n209" />
        <node TEXT="OMR_DATASET_MANIFEST.md：样本来源与范围" ID="n210" />
        <node TEXT="OMR_LICENSE_REVIEW.md：许可审查" ID="n211" />
        <node TEXT="OMR_KNOWN_LIMITATIONS.md：未完成和已知问题" ID="n212" />
      </node>
      <node TEXT="可复现证据" ID="n213">
        <node TEXT="scripts/phase8a：样本、引擎、指标与浏览器探针脚本" ID="n214" />
        <node TEXT="qa-results/phase8a：原始输出、性能记录、测试日志和导出物" ID="n215" />
        <node TEXT="package.json：当前技术依赖与 Node.js 条件" ID="n216" />
        <node TEXT="本导图是状态说明，不是新功能实现或新的全量测试结果" ID="n217" />
      </node>
    </node>
  </node>
</map>