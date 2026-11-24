# Phase 8A synthetic paired corpus

All nine images are **SYNTHETIC**. There are three independent original phrases, not nine independent compositions. There are no real scans or camera photos. The three source MusicXML fixtures are original project Phase 0 fixtures licensed under the root MIT LICENSE. The tuplets file's separate CC0 statement does not apply to these files.

`manifest.json` contains source/input SHA-256, dimensions, source origin, license, exact transformation parameters/seeds, expected part/voice and page associations. `*-expected.json` was extracted directly from each original XML, never from recognition output. Key and time attributes are recorded where explicitly declared; omitted values inherit. The two PDFs embed the same clean raster images, with one or two selectable pages; they are not vector score PDFs.

Reproduce from project root:

```powershell
node scripts/phase8a/corpus-render.mjs
python scripts/phase8a/corpus-derive.py
npx vitest run tests/unit/omrMetrics.test.ts
node scripts/phase8a/metrics-evaluate.mjs tests/fixtures/omr/c-major-expected.json path/to/raw-output.xml path/to/report.json
```

Rendering uses existing OSMD 2.2.1 and Playwright with installed Edge, no downloaded images or new root dependencies. A loopback-only temporary static server stops in `finally`. Images were visually inspected to confirm actual staff notation. Derivation uses local Pillow, with deterministic seeds, blur/noise/JPEG and a mild perspective plus illumination gradient. These effects do not establish performance on actual scans/photos.

The independent scorer aligns flattened monophonic event sequences by global dynamic programming. Insertions/deletions cost 2, pitch/rest mismatch 1, duration mismatch 1. It reports multiple optimal paths as ambiguity and chooses diagonal, deletion, then insertion deterministically. Exact precision/recall require pitch/rest plus duration; rates include missing reference events. Pitch is MIDI, so enharmonic spelling is not independently scored. Part/voice IDs, key/time symbols, ties, beaming, final jianpu and product safe-import validation need separate checks. Polyphonic or multipart flattening must not be advertised as valid monophonic accuracy.

`qa-results/phase8a/corpus/oracle-self-check.json` compares original XML to its oracle and is evaluator sanity evidence, **not OMR recognition success**. Unit tests were first run RED with missing implementation, then GREEN (six meaningful insertion/deletion/substitution/rest/ambiguity/extraction/rejection tests). Isolated TypeScript check passed.
