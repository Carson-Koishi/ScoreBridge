import type { ExportArtifact } from './exportScore'

export function downloadArtifact(artifact: ExportArtifact) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(artifact.bytes).buffer],{ type: artifact.mime }))
  const anchor = document.createElement('a')
  anchor.href = url; anchor.download = artifact.name
  try { document.body.append(anchor); anchor.click() }
  finally { anchor.remove(); setTimeout(() => URL.revokeObjectURL(url),30_000) }
}
