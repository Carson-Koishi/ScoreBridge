# 依赖与字体授权检查

由 scripts/license-notices.mjs 依据锁文件及本地包 LICENSE/NOTICE 生成。选择 JSZip 的 MIT 分支；保留 OSMD BSD-3-Clause、VexFlow MIT、Lucide ISC/Feather MIT、CVA Apache-2.0、pako MIT/Zlib 等原文。完整声明位于 public/THIRD_PARTY_NOTICES.txt，Vite 会复制到 dist。

不分发操作系统字体文件；SVG 使用系统字体，PDF/PNG 输出栅格图。Gonville 字形来源及许可见 [作者声明](https://www.chiark.greenend.org.uk/~sgtatham/gonville/)。OSMD 包缺少其压缩文件注释提及的 LICENSE.txt；本项目另行汇总其实际运行依赖 LICENSE，未删除上游版权。可选 Node 原生 gl 安装工具链不进入浏览器发行物，不列入下表。

| 包 | 锁定版本 | SPDX 声明 |
| --- | --- | --- |
| @pdf-lib/standard-fonts | 1.0.0 | MIT |
| @pdf-lib/upng | 1.0.1 | MIT |
| @radix-ui/react-compose-refs | 1.1.5 | MIT |
| @radix-ui/react-slot | 1.5.0 | MIT |
| @types/vexflow | 1.2.42 | MIT |
| class-variance-authority | 0.7.1 | Apache-2.0 |
| clsx | 2.1.1 | MIT |
| core-util-is | 1.0.3 | MIT |
| immediate | 3.0.6 | MIT |
| inherits | 2.0.4 | ISC |
| isarray | 1.0.0 | MIT |
| jszip | 3.10.2 | (MIT OR GPL-3.0-or-later) |
| lie | 3.3.0 | MIT |
| loglevel | 1.9.2 | MIT |
| lucide-react | 1.69.0 | ISC |
| opensheetmusicdisplay | 2.2.1 | BSD-3-Clause |
| jszip | 3.10.1 | (MIT OR GPL-3.0-or-later) |
| pako | 1.0.11 | (MIT AND Zlib) |
| pdf-lib | 1.17.1 | MIT |
| pdfjs-dist | 6.5.438 | Apache-2.0 |
| process-nextick-args | 2.0.1 | MIT |
| react | 19.3.1 | MIT |
| react-dom | 19.3.1 | MIT |
| readable-stream | 2.3.8 | MIT |
| safe-buffer | 5.1.2 | MIT |
| scheduler | 0.28.0 | MIT |
| setimmediate | 1.0.5 | MIT |
| string_decoder | 1.1.1 | MIT |
| tailwind-merge | 3.7.0 | MIT |
| tslib | 1.14.1 | 0BSD |
| typescript-collections | 1.3.3 | MIT |
| util-deprecate | 1.0.2 | MIT |
| vexflow | 1.2.93 | MIT |
| zustand | 5.0.16 | MIT |

未找到本地许可文件：无。
