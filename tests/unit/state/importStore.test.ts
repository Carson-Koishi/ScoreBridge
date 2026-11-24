import { describe, expect, it } from 'vitest'
import { createImportStore } from '@/state/importStore'
import { readScoreFile } from '@/adapters/import/readScoreFile'
import type { ImportResult, ScoreReader } from '@/adapters/import/types'
import { fixtureFile } from '../../helpers/files'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => { resolve = done })
  return { promise, resolve }
}

describe('import session', () => {
  it('stores a successfully read file and clears it explicitly', async () => {
    const store = createImportStore()
    await store.getState().importFiles([fixtureFile()])
    expect(store.getState()).toMatchObject({ status: 'ready', file: { fileName: 'c-major.musicxml' }, error: null })
    store.getState().clear()
    expect(store.getState()).toMatchObject({ status: 'idle', file: null, error: null, pendingName: null })
  })

  it('clears old success on failure and can recover with the same file', async () => {
    const store = createImportStore()
    await store.getState().importFiles([fixtureFile()])
    await store.getState().importFiles([new File(['broken'], 'bad.xml')])
    expect(store.getState()).toMatchObject({ status: 'error', file: null, error: { code: 'INVALID_XML' } })
    await store.getState().importFiles([fixtureFile()])
    expect(store.getState()).toMatchObject({ status: 'ready', error: null })
  })

  it('rejects a multi-file drop rather than silently choosing one', async () => {
    const store = createImportStore()
    await store.getState().importFiles([fixtureFile(), fixtureFile('g-major.musicxml')])
    expect(store.getState()).toMatchObject({ status: 'error', file: null, error: { code: 'MULTIPLE_FILES' } })
  })

  it('does not discard an existing file when the picker is dismissed', async () => {
    const store = createImportStore()
    await store.getState().importFiles([fixtureFile()])
    await store.getState().importFiles([])
    expect(store.getState().status).toBe('ready')
  })

  it('clears stale state at the start and ignores a late older result', async () => {
    const first = deferred<ImportResult>()
    const second = deferred<ImportResult>()
    const reader: ScoreReader = (file) => file.name.startsWith('c-') ? first.promise : second.promise
    const store = createImportStore(reader)
    const oldTask = store.getState().importFiles([fixtureFile()])
    expect(store.getState()).toMatchObject({ status: 'reading', file: null, pendingName: 'c-major.musicxml' })
    const newTask = store.getState().importFiles([fixtureFile('g-major.musicxml')])
    second.resolve(await readScoreFile(fixtureFile('g-major.musicxml')))
    await newTask
    first.resolve(await readScoreFile(fixtureFile()))
    await oldTask
    expect(store.getState()).toMatchObject({ status: 'ready', file: { fileName: 'g-major.musicxml' }, pendingName: null })
  })

  it('aborts cancellation and never restores the cancelled result', async () => {
    const pending = deferred<ImportResult>()
    let signal: AbortSignal | undefined
    const store = createImportStore((_file, options) => { signal = options?.signal; return pending.promise })
    const task = store.getState().importFiles([fixtureFile()])
    store.getState().cancel()
    expect(signal?.aborted).toBe(true)
    pending.resolve(await readScoreFile(fixtureFile()))
    await task
    expect(store.getState()).toMatchObject({ status: 'idle', file: null })
  })

  it('reports an unexpected reader rejection without leaving a loading state', async () => {
    const store = createImportStore(async () => { throw new Error('read failed') })
    await store.getState().importFiles([fixtureFile()])
    expect(store.getState()).toMatchObject({ status: 'error', file: null, error: { code: 'READ_FAILED' } })
  })
})
