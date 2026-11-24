import { CircleAlert } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { ImportDiagnostic } from '@/adapters/import/types'

export function ImportError({ error, onRetry }: { error: ImportDiagnostic; onRetry: () => void }) {
  return (
    <Alert variant="destructive" className="border-destructive/20 bg-destructive/5 p-5">
      <CircleAlert aria-hidden="true" />
      <AlertTitle className="line-clamp-none leading-6">{error.message}</AlertTitle>
      <AlertDescription className="mt-1">
        <p>{error.hint}</p>
        <Button variant="outline" className="mt-3 text-foreground" onClick={onRetry}>重新选择文件</Button>
      </AlertDescription>
    </Alert>
  )
}
