import { readFileSync,readdirSync,writeFileSync,mkdirSync,existsSync } from 'node:fs'
import { join } from 'node:path'
const lock=JSON.parse(readFileSync('package-lock.json','utf8'))
const entries=Object.entries(lock.packages).filter(([path,p])=>path && !p.dev && !p.optional && !p.devOptional)
const sections=[], rows=[], missing=[]
for(const [path,p] of entries) {
  if(!existsSync(path)) { missing.push(path); continue }
  const pkg=JSON.parse(readFileSync(join(path,'package.json'),'utf8'))
  const files=readdirSync(path).filter(f=>/^(licen[sc]e|copying|notice|copyrightnotice)([.-].*)?$/i.test(f))
  let licenseText=files.map(f=>readFileSync(join(path,f),'utf8')).join('\n')
  if (!licenseText && existsSync(join(path,'README.md'))) {
    const readme=readFileSync(join(path,'README.md'),'utf8'), match=readme.match(/^## License\s*\n([\s\S]*)/m)
    if(match) licenseText=match[1].replaceAll('&lt;','<').replaceAll('&gt;','>')
  }
  rows.push(`| ${pkg.name} | ${p.version} | ${p.license ?? pkg.license ?? 'UNKNOWN'} |`)
  if(!licenseText) missing.push(path)
  sections.push(`\n=== ${pkg.name} ${p.version} (${path}) ===\n${licenseText}`)
}
mkdirSync('public',{recursive:true})
writeFileSync('public/LICENSE.txt',readFileSync('LICENSE','utf8'))
writeFileSync('public/THIRD_PARTY_NOTICES.txt',`ScoreBridge runtime dependency notices. Generated from package-lock.json and installed packages.
JSZip: ScoreBridge elects the MIT license option, not GPL. Other license texts included below are upstream originals.
OSMD uses VexFlow / Gonville outlines. Gonville design: Simon Tatham; font outlines may be used without restriction:
https://www.chiark.greenend.org.uk/~sgtatham/gonville/
System fonts (Segoe UI, Microsoft YaHei, Arial, etc.) are referenced from the user's OS, not shipped as font files.
${sections.join('\n')}`)
writeFileSync('docs/DEPENDENCY_LICENSES.md',`# 依赖与字体授权检查\n\n由 scripts/license-notices.mjs 依据锁文件及本地包 LICENSE/NOTICE 生成。选择 JSZip 的 MIT 分支；保留 OSMD BSD-3-Clause、VexFlow MIT、Lucide ISC/Feather MIT、CVA Apache-2.0、pako MIT/Zlib 等原文。完整声明位于 public/THIRD_PARTY_NOTICES.txt，Vite 会复制到 dist。\n\n不分发操作系统字体文件；SVG 使用系统字体，PDF/PNG 输出栅格图。Gonville 字形来源及许可见 [作者声明](https://www.chiark.greenend.org.uk/~sgtatham/gonville/)。OSMD 包缺少其压缩文件注释提及的 LICENSE.txt；本项目另行汇总其实际运行依赖 LICENSE，未删除上游版权。可选 Node 原生 gl 安装工具链不进入浏览器发行物，不列入下表。\n\n| 包 | 锁定版本 | SPDX 声明 |\n| --- | --- | --- |\n${rows.join('\n')}\n\n未找到本地许可文件：${missing.length ? missing.join(', ') : '无'}。\n`)
console.log(`Notices: ${entries.length} packages; missing: ${missing.length}`)
if(missing.length) process.exitCode=1
