/** Bound browser callbacks and release listeners even when the host never replies. */
export function awaitExport<T>(work: PromiseLike<T> | T,signal?: AbortSignal,timeoutMs = 20_000): Promise<T> {
  return new Promise((resolve,reject) => {
    const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort',abort) }
    const abort = () => { cleanup(); reject(new DOMException('导出已取消。','AbortError')) }
    const timer = setTimeout(() => { cleanup(); reject(new Error('导出处理超时，请降低分辨率或拆分乐谱后重试。')) },timeoutMs)
    signal?.addEventListener('abort',abort,{ once: true })
    // Attach handlers even if already aborted, so late host errors are observed.
    Promise.resolve(work).then((value) => { cleanup(); resolve(value) },(error: unknown) => { cleanup(); reject(error) })
    if (signal?.aborted) abort()
  })
}
