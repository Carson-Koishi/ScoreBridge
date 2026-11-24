# Phase 8A OMR feasibility implementation plan

> Execution: evidence-first experiments, independent source/license review, and a final review. The user's Phase 8A instructions authorize continued work without intermediate approvals. No Git repository is assumed.

**Goal:** evaluate Audiveris, homr, oemer and browser ONNX on paired inputs; implement a product OMR prototype only if a complete browser engine and acceptable licensing are demonstrated.

**Architecture:** keep experiments in `qa-results/phase8a/`, reproducible harnesses in `scripts/phase8a/`, paired data in `tests/fixtures/omr/`. Preserve `src/`, root dependency locks and existing music semantics until a browser feasibility gate passes. Offline CLI experiments are temporary processes, not product services.

## Constraints

- No user images leave this machine. No cloud inference, backend, resident Python/Java service, Electron or Tauri.
- No rewrite of Parser/conversion/editor/export; no fake OMR, synthetic confidence or fabricated real photos.
- Separate model execution from complete MusicXML recognition, and syntax success from musical accuracy.
- Preserve original images and recognition outputs, pinned upstream versions, licenses, hashes and logs.
- Significant licensing or architecture decisions stop product integration, but not independent experiments or reporting.

## Tasks and evidence

1. [x] Architecture baseline: read named documents and source boundaries; SHA-256 snapshot production/test/config files; run existing tests. Map recognition output through `readScoreFile` → `parseMusicXml` → `convertScore` without modifying them.
2. [x] Source/license inventory: pin upstream commits/releases; inspect actual Java/Python/native dependencies and model assets. Record code/weight/training-data licenses separately; review by independent agent.
3. [x] Paired corpus: reuse original MIT project fixtures; render clean images, PDF pages and explicitly synthetic degraded/perspective variants. Write fixed expected events from original XML before recognition. Record lack of real scan/photo pairs if none can be verified. Do not count derivatives as independent compositions.
4. [x] Offline comparison: isolated environments and identical input hashes. Run available candidate CLI engines with bounded time/resources, capture stdout/stderr, exit code, peak process memory, duration and raw MusicXML. Record failed installs/downloads/inference as failures, not unsupported music claims.
5. [x] Browser experiment: isolated npm dependencies, actual candidate ONNX weights, WASM and WebGPU probes in Chrome/Edge/Firefox/WebKit where available. Compare Python and browser tensor outputs; distinguish segmentation from music decoding. Render a selected PDF page locally with limits/cancellation in the experiment only if useful to the gate.
6. [x] Existing pipeline comparison: inspect raw OMR output via existing safe importer and strict Parser/converter. Independent alignment counts missed/extra/wrong pitches and durations; unsupported results retain diagnostics. Test evaluation logic with known insertion/deletion errors before trusting metrics.
7. [x] Gate: only if full browser recognition, licensing and results pass, implement independent OMR adapter, cancellable worker and accept/discard UI using TDD. Otherwise do not create a misleading product upload entry; document exact missing stages and alternative architectures.
8. [x] Deliver six required OMR documents, immutable evidence summaries, reproducible commands and requirement-by-requirement acceptance. Re-run original tests/build, verify original source hashes, obtain independent final review. Any unmet item remains explicitly unmet.

## Proposed interface (design, not an implemented product API)

`recognizeScore(input, options, signal): Promise<OmrResult>` returns raw MusicXML, source association, engine/version, warnings, actual available confidence or null, and processing timings. `OmrInput` identifies image/PDF page and immutable original; `OmrJob` uses a generation ID, AbortSignal and stage progress (no invented percentages). Single concurrent worker; cancellation terminates inference and invalidates stale results.

The result is not accepted into `importStore` until the safe importer and Parser have produced diagnostics and the user has reviewed the source image alongside recognized OSMD output. Existing voice/settings confirmation remains. Missing/extra notes cannot be advertised as repairable by the current editor.

## Recovery ledger

Detailed commands/results are written under `qa-results/phase8a/`; final documents link the exact experiment artifacts. No commits or worktree operations are used in this non-Git directory.

执行结果以 docs/OMR_POC_REPORT.md 为准。第 7 项已执行分支判定，生产识谱接入暂缓。第 8 项的独立审查覆盖许可及样本，最终整体验收由主执行者复核。
