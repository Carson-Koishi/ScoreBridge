import { ArrowUpRight, HardDrive, Info, PackageOpen } from 'lucide-react'

export function ImportGuide() {
  return (
    <aside id="import-guide" aria-labelledby="guide-title" className="min-w-0 space-y-7 lg:pt-1">
      <section>
        <h2 id="guide-title" className="mb-5 text-sm font-semibold">准备好你的乐谱</h2>
        <p className="text-sm leading-7 text-muted-foreground">从 MuseScore、Sibelius 或其他制谱软件中导出 MusicXML，然后在这里打开。</p>
        <div className="mt-5 divide-y divide-border border-y border-border text-sm">
          <div className="flex justify-between gap-3 py-3.5"><span className="font-mono text-xs">.musicxml</span><span className="text-xs text-muted-foreground">标准乐谱文件</span></div>
          <div className="flex justify-between gap-3 py-3.5"><span className="font-mono text-xs">.xml</span><span className="text-xs text-muted-foreground">未压缩 XML 文件</span></div>
          <div className="flex justify-between gap-3 py-3.5"><span className="font-mono text-xs">.mxl</span><span className="text-xs text-muted-foreground">自动解压读取</span></div>
        </div>
        <p className="mt-3 text-xs leading-6 text-muted-foreground">PDF、照片和 MIDI 暂不支持。仅修改文件后缀不会改变文件格式。</p>
      </section>
      <div className="space-y-5 border-b border-border pb-7">
        <div className="flex gap-3"><HardDrive className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><div><h3 className="text-sm font-medium">保留原始文件</h3><p className="mt-1.5 text-xs leading-6 text-muted-foreground">读取不会修改电脑里的乐谱。关闭或刷新页面会清空当前文件。</p></div></div>
        <div className="flex gap-3"><PackageOpen className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><div><h3 className="text-sm font-medium">压缩乐谱，直接打开</h3><p className="mt-1.5 text-xs leading-6 text-muted-foreground">无需手动解压 MXL，我们会读取其中指定的主乐谱文件。</p></div></div>
      </div>
      <section className="rounded-xl border border-primary/10 bg-primary/[0.035] p-5">
        <h3 className="flex items-center gap-2 text-xs font-semibold text-primary"><Info className="size-3.5" aria-hidden="true" />关于当前版本</h3>
        <p className="mt-3 text-sm leading-7">原始五线谱只读对照，简谱可选中、编辑与撤销重做。</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">选择单旋律声部开始编辑<ArrowUpRight className="size-3.5" aria-hidden="true" /></p>
      </section>
    </aside>
  )
}
