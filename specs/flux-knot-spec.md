# Flux Knot — Product Spec

## Product Summary

Flux Knot is a procedural motion generator. Braided light strands travel along a single
curved spine, pinch through a knot, and fan out on the far side. The midpoint of the knot
is the **accelerator**: every particle reaches its maximum speed exactly there, so the
field visibly compresses on approach and stretches into long streaks on the way out.

The requested behavior came from two reference stills of accelerating particle streams.
Neither reference is a runtime to clone, so this is a new Toolcraft app rather than a
reference-runtime clone. The stills informed the composition (a hooked bundle, a tight
waist, an asymmetric fan, violet/blue/mint light on a dark field) and the explicit user
instruction that the intermediate point of the knot must be the accelerator.

## Geometry Model

The spine is two cubic Bézier segments joined at the knot anchor with a shared tangent.
Because the segments are joined there, arc position `0.5` **is** the knot: the accelerator
is structurally the midpoint rather than an approximation.

- `flow.tilt` sets the tangent direction at the knot.
- `flow.bend` rotates the inflow and outflow away from that tangent, producing the hook.
- `flow.reach` scales how far the bundle runs past the canvas edges.
- `knot.position` is a direct-authored vector anchor placing the pinch point.

The bundle cross-section is an hourglass: `knot.waist` at the middle, opening to
`strands.spreadIn` behind the knot and `strands.spreadOut` ahead of it. The outflow
profile is deliberately wider, matching the fan in the references.

## The Accelerator

Speed along the spine is a Gaussian centered on the knot:

```
speed(s) = 1 + acceleration * exp(-(s - 0.5)^2 / (2 * accelRange^2))
```

Travel time accumulates as `ds / speed(s)`, so the accelerated zone consumes very little
of the loop. A 256-sample cumulative table is built once per accelerator change and
inverted per particle to map loop phase to arc position. Two visible consequences follow
directly from that inversion, and both are what the references show:

1. Particles bunch up before the knot and thin out after it.
2. Streak length scales with instantaneous speed, so trails stretch through the knot.

`knot.acceleration` is the peak multiplier; `knot.accelRange` is the width of the zone.
Setting acceleration to zero yields uniform motion, which is the control's null case.

## Animation Intent Inventory

Classification: **playback timeline**.

Particle phase wraps modulo one and advances by `comets.cycles` whole trips per loop, so
the first and last frames stitch and motion never reverses. There is no mirror, yoyo, or
ping-pong behavior. Loop duration is product-derived at six seconds; timeline duration
edits change loop length only, not scene design.

## Renderer Technique Decision Matrix

| Field | Value |
| --- | --- |
| `sourceRepresentation` | `procedural-data` |
| `productRepresentation` | `vector` |
| `previewRenderer` | `canvas-2d` |
| `exportRenderer` | `canvas-2d` |
| `rendererWorkload` | `vector-output` |
| `rendererStrategy` | `canvas-2d` |
| `whyNotAlternativeStrategies` | See below |
| `fidelityRisks` | Additive accumulation depends on the selected blend mode; additive light on a pale background can clip highlights toward white. `appearance.blend` exists so light backgrounds stay usable. |
| `performanceRisks` | Dense playback strokes 220 filament polylines plus 900 particle trails and glow sprites per frame on the main thread. A rapid palette change during dense playback pays a one-time glow-sprite rasterization per new color. |

### Measured renderer cost

Instrumented in-browser at the dense hard limit (220 filaments, 900 particles, 1920x1080
at Resolution scale 2, so a 3840x2160 backing store):

- average frame draw: **3.4ms**;
- worst frame draw during a geometry drag: **3.2ms**;
- raw canvas operations benchmarked separately: ~1.3ms total.

A cached offscreen strand layer was implemented and then removed: filaments are static
across timeline frames, so blitting them looked attractive, but rebuilding a 3840x2160
offscreen surface cost a 56ms spike while stroking the same filaments directly costs about
3ms. Measurement showed the cache was a pessimization, so the direct draw was kept. The
remaining per-frame cost in the dev-server harness is the runtime re-render on each
timeline tick, not the product renderer.

`intentionalRasterizationReason`: the primitives are polylines, but the product look is
light *accumulation* — overlapping strokes adding into brighter cores, plus radial glow at
each particle head. Rasterizing is the intended representation, not a downgrade from
vectors. Preview and export share one draw function, so there is no
`previewExportDifferenceReason` to declare.

### whyNotAlternativeStrategies

- **SVG**: would need one DOM node per filament and per particle trail, and additive
  blending plus per-head radial glow is not expressible without filter primitives that
  cost more than the raster path. Rejected on both fidelity and workload.
- **DOM**: cannot express additive light accumulation at this primitive count at all.
- **WebGL / WebGPU**: evaluated for the particle field and kept as the escalation path.
  Not adopted yet because the capped scene draws a bounded number of stroked polylines and
  cached glow sprites per frame, and the dense stress scenario measures that hard limit
  directly rather than a reduced fixture. If the dense preview, animation-frame, or
  viewport-drag scenarios miss budget, the particle layer moves to instanced WebGL before
  delivery rather than lowering render scale or capping counts.

Export quality is unaffected by the choice: `exportRenderer` is the same Canvas 2D draw at
the selected 2K/4K/8K long edge, so product-quality export does not depend on the preview
surface.

## Renderer Layer Inventory

| Layer | `kind` | Renderer | Primitives | Export |
| --- | --- | --- | --- | --- |
| `background` | background | canvas-2d | low | included |
| `flux-flow` | product-foreground | canvas-2d | high | included |
| `export-composite` | export-composite | canvas-2d | high | composited |

The product-foreground layer is observable at `[data-testid="flux-knot-canvas"]`. There is
no editing-handles layer: every parameter is panel-authored, and the knot anchor uses the
built-in vector pad rather than a canvas overlay.

## Render Pipeline Inventory

| Pass | Kind | Cache key | Invalidated by | Runs on |
| --- | --- | --- | --- | --- |
| `scene-model` | vector-build | seed + strand/particle counts | `flow.seed`, `strands.count`, `comets.count` | main |
| `accelerator-table` | vector-build | acceleration + range | `knot.acceleration`, `knot.accelRange` | main |
| `raster-preview` | composite | scene-model + accelerator-table | geometry, light, and timeline values | main |
| `export-composite` | export | — | export settings | export-only |

Interaction invalidation rules, mirrored in `app-performance.ts`:

- `control-drag` on counts rebuilds `scene-model`.
- `control-drag` on accelerator values rebuilds `accelerator-table` but **not** `scene-model`.
- `animation-frame`, `timeline-playback`, and `timeline-scrub` invalidate `raster-preview`
  only; neither the scene model nor the accelerator table is rebuilt per frame. Caching
  those two passes is what makes playback affordable: before it, every frame re-ran the
  seeded population build and the 256-sample travel-time integration.
- Export-only settings invalidate `export-composite` and must not repaint the preview. The
  renderer effect is therefore keyed on a render signature rather than on the settings
  object, so changing image or video format does not redraw the canvas.
- `viewport-drag` and `viewport-zoom` invalidate nothing. The renderer freezes during
  pointer interaction and resumes from the current timeline position without changing
  play/pause state.

## Controls

Runtime `Setup` comes first and is untouched by app code. Product sections follow:

- **Flow** — Seed, Tilt, Bend, Reach.
- **Knot position** — the vector pad (runtime renders the single spatial control on its own row).
- **Accelerator** — Waist, Acceleration, Accel range.
- **Strands** — Count, Width, Opacity, Spread in, Spread out, Spin, Turbulence.
- **Particles** — Count, Size, Trail, Glow, Flow cycles.
- **Light** — Blend, plus five palette colors.
- **Background**, **Image Export**, **Video Export**, sticky **Export** actions.

## Delivery

Animated product, so both `Export Video` and `Export PNG` are sticky footer actions.
PNG/JPG export goes through `createToolcraftPngExportCanvas` at real 2048/4096/8192 long
edges. Video export renders frames from timeline time and writes explicit frame timestamps
through a `MediaStreamTrackGenerator` when available, falling back to `requestFrame`.
Video keeps the background even when `Include` is off.

## Persistence

`localStorage` under `toolcraft:flux-knot:state:v1`, including values, canvas, panels, and
timeline. Reload restoration is covered by browser acceptance.
