# Toolcraft Agent Worklog

## Status

- Mode: product
- Product: Path Packets
- Verification tier: Tier 4
- State: complete and verified

## Decision Trail

### Iteration 1 — Procedural graph motion product

- Request: Build a Toolcraft tool in the supplied tools folder for procedural
  motion graphs like the attached image, with colored boxes moving along lines.
- Task type: Fresh generated app, custom vector renderer, timeline animation,
  persistence, export, acceptance, and performance coverage.
- User-visible result: A deterministic routed graph with source/destination
  frames, crossing cubic paths, and colored square packets that travel forward
  along those paths.
- Source/reference checked: The attached 626×451 still image
  `/var/folders/wr/lfsg8cgx5r37km_clmlzc5ph0000gn/T/codex-clipboard-a62t06.png`.
- Reference inputs: One still screenshot supplied in the prompt; no video, GIF,
  screen recording, contact sheet, extracted frames, URL, or runnable reference
  app was provided.
- Docs/contracts read: `AGENTS.md`, `docs/toolcraft/workflow.md`,
  `core/runtime-boundary.md`, `assembly-workflow.md`, `decision-contract.md`,
  `core/control-selection.md`, `core/layout.md`, `schema-reference.md`,
  `component-rules.md`, `acceptance-testing.md`, `core/setup-export.md`,
  `core/media-upload.md`, `core/timeline-animation.md`,
  `core/performance.md`, `renderer-technique.md`, and `performance.md`.
- Contract rules applied: `runtime-shell-required`, `canvas-no-app-ui`,
  `canvas-surface-preserved`, `timeline-mode-choice`,
  `timeline-enabled-behavior`, `controls-product-coverage`,
  `output-export-required`, `controls-layout-heuristics`,
  `renderer-technique-inventory`, `acceptance-product-observable`,
  `performance-coverage-levels`, `persistence-policy-explicit`, and
  `workflow-required`.
- Decision: Create a new sibling app named `path-packets`; use the Toolcraft
  playback timeline, a memoized procedural graph model, SVG preview, and Canvas
  2D delivery.
- Alternatives rejected: Modifying Glyph Flow would conflate two products;
  autonomous motion would remove scrub/playback/video timing; WebGL would add
  complexity without benefit for 24 paths and 12 squares; layers would imply an
  object editing workflow absent from the request; upload would invent an
  irrelevant source-material workflow.
- State/output mapping: Network controls rebuild deterministic cubic routes;
  packet controls map timeline phase to square positions; style and palette
  controls update SVG paint/geometry; Timeline controls product progress;
  Background controls preview/PNG composition; export controls select final
  encoder and dimensions; persistence restores values, canvas, panels, and
  timeline.
- Files changed: `src/app/app-schema.ts`, `src/app/path-packets.ts`,
  `src/app/product-renderer.tsx`, `src/app/export.ts`,
  `src/app/app-acceptance.ts`, `src/app/app-performance.ts`,
  `src/routes/index.tsx`, app tests, browser tests, project identity, specs, and
  this worklog. Copied `src/toolcraft` runtime files were not edited.
- Verification: `npm install`, `npm run ai:check`, `npm run build`,
  `npm run test:browser` (44 passed), `npm run verify:perf` (35 passed with
  runner `playwright-fallback`), and `npm run verify:final` passed.
- Skipped checks: None.
- Risks: Browser video container support varies, so MP4 safely falls back to
  supported WebM MIME types. Preview/export share geometry math but use SVG and
  Canvas 2D respectively, so browser visual comparison remains required.

### Iteration 2 — Preserve edited color values

- Request: Fix the regression where changing Toolcraft color controls made the
  background and route lines render black.
- Task type: Post-first-working renderer state bug fix with targeted unit and
  browser regression coverage.
- User-visible result: Edited route, packet, and background colors now retain
  their selected hex values; untouched colors remain unchanged.
- Source/reference checked: The supplied black-output screenshot
  `/var/folders/wr/lfsg8cgx5r37km_clmlzc5ph0000gn/T/codex-clipboard-YHA1KM.png`
  and the live local app.
- Reference inputs: One screenshot supplied in the follow-up prompt.
- Docs/contracts read: `AGENTS.md`, the Toolcraft systematic-debugging skill,
  the Toolcraft browser skill, and the existing renderer/control sources.
- Contract rules applied: `controls-product-coverage`,
  `acceptance-product-observable`, `workflow-required`, and
  `runtime-shell-required`.
- Decision: Normalize color-control state in the app renderer from either the
  initial string form or Toolcraft's edited `{ hex }` form, with valid defaults
  for malformed persisted values.
- Alternatives rejected: Editing copied `src/toolcraft` runtime files would
  create an unnecessary local runtime fork; accepting arbitrary object
  stringification would preserve the invalid `"[object Object]"` SVG paint.
- State/output mapping: Toolcraft color values now pass through one validated
  color reader before reaching SVG preview paint and Canvas export paint.
- Files changed: `src/app/path-packets.ts`,
  `src/app/path-packets.test.ts`, `e2e/path-packets-acceptance.spec.ts`, and this
  worklog.
- Verification: `npm run typecheck`, 66/66 Path Packets unit tests, three
  targeted real-browser color regression checks, visual browser inspection, and
  `npm run verify:final` passed.
- Skipped checks: None; the existing first-working performance checkpoint
  remains valid for this non-performance color-state fix.
- Risks: None; invalid legacy color values fall back to the documented defaults.

## Decisions

### Renderer

- Decision: SVG preview over deterministic procedural data; Canvas 2D for still
  and video export.
- Reason: The product contains crisp, low-count vector routes, frames, and
  squares. SVG preserves native preview fidelity and supports efficient
  attribute updates.
- Evidence: `src/app/path-packets.ts`,
  `src/app/product-renderer.tsx`, `src/app/export.ts`,
  `src/app/app-performance.ts`, and the supplied still reference.

### Timeline

- Decision: Toolcraft playback timeline, six-second default loop, seamless
  forward-only modulo phase.
- Reason: Motion is the product, needs play/pause and scrub, and supports video
  export. Six seconds gives packets enough time to read as routed movement.
- Evidence: `appTransferMode.animationIntent`,
  `panels.timeline.defaultDurationSeconds`, `getToolcraftTimelineLoopProgress`,
  and the loop-seam unit test.

### Layers

- Decision: Disabled.
- Reason: The network is one procedural composition rather than a set of
  user-managed objects requiring selection, visibility, reordering, or grouping.
- Evidence: `src/app/app-schema.ts` omits `panels.layers`; the request contains no
  layer editing workflow.

### Controls

- Decision: Use only built-in segmented, discrete/continuous slider, text, color,
  switch, select, and panel action controls, grouped by product entity.
- Reason: Every product value fits a built-in Toolcraft value model. No custom
  control has a product interaction advantage.
- Evidence: `starterControlSectionInventory`,
  `specs/path-packets-spec.md`, and `src/app/app-schema.ts`.

### Export

- Decision: Export PNG/JPG at 2K/4K/8K and MP4/WebM at Current/4K through sticky
  Toolcraft actions, with background alpha behavior and determinate video
  progress.
- Reason: Animated products require both still and video delivery; the selected
  controls and helpers are the Toolcraft standard paths.
- Evidence: `src/app/export.ts`, `src/routes/index.tsx`, Background/Image
  Export/Video Export schema sections, and export acceptance rows.

### Performance

- Decision: Memoize topology, update only SVG packet/paint output per frame,
  coalesce motion during viewport interaction, and test the complete hard limit
  of six destinations, 24 routes, and 12 packets.
- Reason: Topology does not need regeneration on timeline frames. The capped
  vector workload should remain fully guaranteed without quality reduction.
- Evidence: `rendererPipeline`, workload fixtures, performance scenarios, and
  `PathPacketsCanvas` interaction handling.
- Hard limit: `{ destinations: 6, routes: 24, packets: 12 }`.
- Smooth target: `{ destinations: 6, routes: 24, packets: 12 }`.
- Smooth target ratio: `1`.
- Failed higher measurements: None; no larger range is exposed.
- Attempted optimizations: Memoized graph construction and interaction-time
  frozen timeline progress are built into the initial renderer.

## Evidence

- Evidence: Reviewed the supplied still reference, local Toolcraft contracts,
  product source files, acceptance matrix, and performance matrix.
- Product specification: `specs/path-packets-spec.md`
- Implementation plan: `specs/path-packets-plan.md`
- Reference: attached procedural route graph screenshot
- Renderer model: `src/app/path-packets.ts`
- Product preview: `src/app/product-renderer.tsx`
- Export path: `src/app/export.ts`
- Acceptance matrix: `src/app/app-acceptance.ts`
- Performance matrix: `src/app/app-performance.ts`

## Verification

- Verification: `npm install` completed successfully.
- Verification: `npm run ai:check`, `npm run build`, and
  `npm run test:browser` passed; the browser acceptance suite completed 44/44
  checks.
- Verification: `npm run verify:perf` passed 35/35 browser performance checks with runner `playwright-fallback` because no agent-controlled browser was available.
- Verification: `npm run verify:final` passed.
- Browser: Real-browser inspection passed at default, zoomed, and full-output
  views; the network, route crossings, destination frames, and animated packet
  squares remained legible.
- Browser: Post-fix inspection confirmed background `#FFF7ED`, route
  `#A855F7`, and packet `#22C55E` render simultaneously after live control
  edits, with no black fallback.
- Browser: `npm run dev` is running at `http://127.0.0.1:3002/`.

## Risks

- Risk: MP4 support depends on the browser encoder and may resolve as WebM using
  the documented safe fallback.
- Risk: Very large 8K raster export depends on available browser memory, though
  the procedural vector scene itself is low-cost.
