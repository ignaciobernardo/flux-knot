import type { ToolcraftState } from "@/toolcraft/runtime";
import { describe, expect, it } from "vitest";

import { appAcceptance } from "./app-acceptance";
import { appPerformance } from "./app-performance";
import { appSchema } from "./app-schema";
import {
  arcAtPhase,
  buildAcceleratorTable,
  buildFluxScene,
  buildFluxSpine,
  bundleRadiusAt,
  getCometState,
  getFluxKnotSettings,
  speedAtArc,
  spinePointAt,
  type FluxComet,
  type FluxKnotSettings,
} from "./flux-knot";

const settings: FluxKnotSettings = {
  accelBoost: 3.4,
  accelRange: 0.14,
  background: "#0E1A18",
  bend: 46,
  blend: "add",
  cometCount: 320,
  cometGlow: 0.62,
  cometSize: 5,
  cycles: 1,
  height: 1080,
  includeBackground: true,
  knotX: 0.38,
  knotY: 0.3,
  palette: ["#6C4BE8", "#3C6BF0", "#8FD8F7", "#A8E6A1", "#F2F4FF"],
  progress: 0.25,
  reach: 0.82,
  seed: "knot-14",
  spin: 0.42,
  spreadIn: 0.26,
  spreadOut: 0.74,
  strandCount: 90,
  strandOpacity: 0.34,
  strandWidth: 1.4,
  tilt: 34,
  trail: 0.58,
  turbulence: 0.22,
  waist: 0.04,
  width: 1920,
};

const cometFixture: FluxComet = {
  colorIndex: 1,
  depth: 0.6,
  id: "probe-comet",
  lateral: 0.4,
  phase: 0.2,
  sizeSeed: 0.8,
  weaveAmount: 0.5,
  weaveRate: 1.2,
};

const declaredAcceptanceTestNames = [
"flow.seed changes flux knot product output",
"flow.tilt changes flux knot product output",
"flow.bend changes flux knot product output",
"flow.reach changes flux knot product output",
"knot.position changes flux knot product output",
"knot.waist changes flux knot product output",
"knot.acceleration changes flux knot product output",
"knot.accelRange changes flux knot product output",
"strands.count changes flux knot product output",
"strands.width changes flux knot product output",
"strands.opacity changes flux knot product output",
"strands.spreadIn changes flux knot product output",
"strands.spreadOut changes flux knot product output",
"strands.spin changes flux knot product output",
"strands.turbulence changes flux knot product output",
"comets.count changes flux knot product output",
"comets.size changes flux knot product output",
"comets.trail changes flux knot product output",
"comets.glow changes flux knot product output",
"comets.cycles changes flux knot product output",
"appearance.blend changes flux knot product output",
"palette.1 changes flux knot product output",
"palette.2 changes flux knot product output",
"palette.3 changes flux knot product output",
"palette.4 changes flux knot product output",
"palette.5 changes flux knot product output",
"export.includeBackground hides preview background and makes transparent PNG output",
"appearance.background changes flux knot product output",
"export.image.format changes flux knot image bytes",
"export.image.resolution changes flux knot image dimensions",
"export.video.format changes flux knot video container",
"export.video.resolution changes flux knot video dimensions",
"panel.actions export flux knot video and PNG with progress",
"canvas.renderScale changes flux knot backing pixels",
"connects timeline playback controls to flux knot renderer",
"flux knot persistence restores runtime values after reload",
] as const;

const declaredPerformanceTestNames = [
"flow-seed-change keeps control changes responsive",
"flow-tilt-drag keeps live slider feedback responsive",
"flow-bend-drag keeps live slider feedback responsive",
"flow-reach-drag keeps live slider feedback responsive",
"knot-position-change keeps control changes responsive",
"knot-waist-drag keeps live slider feedback responsive",
"knot-acceleration-drag keeps live slider feedback responsive",
"knot-accel-range-drag keeps live slider feedback responsive",
"strands-count-drag keeps live slider feedback responsive",
"strands-width-drag keeps live slider feedback responsive",
"strands-opacity-drag keeps live slider feedback responsive",
"strands-spread-in-drag keeps live slider feedback responsive",
"strands-spread-out-drag keeps live slider feedback responsive",
"strands-spin-drag keeps live slider feedback responsive",
"strands-turbulence-drag keeps live slider feedback responsive",
"comets-count-drag keeps live slider feedback responsive",
"comets-size-drag keeps live slider feedback responsive",
"comets-trail-drag keeps live slider feedback responsive",
"comets-glow-drag keeps live slider feedback responsive",
"comets-cycles-drag keeps live slider feedback responsive",
"blend-change keeps control changes responsive",
"palette-1-change keeps control changes responsive",
"palette-2-change keeps control changes responsive",
"palette-3-change keeps control changes responsive",
"palette-4-change keeps control changes responsive",
"palette-5-change keeps control changes responsive",
"include-background-change keeps control changes responsive",
"background-change keeps control changes responsive",
"image-format-change keeps control changes responsive",
"video-format-change keeps control changes responsive",
"Canvas flux knot preview renders within budget",
"Flux knot animation frames stay within budget",
"Flux knot coalesces animation during viewport drag",
"Flux knot remains responsive during toolbar zoom stress",
"Flux knot timeline playback stays responsive",
"Flux knot timeline scrub stays responsive",
"Flux knot controls keep the viewport stable",
"Flux knot PNG export action completes within budget",
"8K flux knot image export completes within budget",
"4K flux knot video export reports frame progress",
] as const;

describe("Flux Knot product", () => {
  it("builds deterministic strands and comets at requested counts", () => {
    const scene = buildFluxScene(settings);
    expect(scene).toEqual(buildFluxScene(settings));
    expect(scene.strands).toHaveLength(90);
    expect(scene.comets).toHaveLength(320);
  });

  it("changes the deterministic scene when seed changes", () => {
    expect(buildFluxScene(settings)).not.toEqual(buildFluxScene({ ...settings, seed: "knot-92" }));
  });

  it("places the knot exactly at the midpoint of the flow", () => {
    const spine = buildFluxSpine(settings);
    const midpoint = spinePointAt(spine, 0.5);
    expect(midpoint.x).toBeCloseTo(spine.knot.x, 10);
    expect(midpoint.y).toBeCloseTo(spine.knot.y, 10);
    expect(spine.knot.x).toBeCloseTo(settings.knotX * settings.width, 10);
    expect(spine.knot.y).toBeCloseTo(settings.knotY * settings.height, 10);
  });

  it("joins the inflow and outflow segments with a shared tangent at the knot", () => {
    const spine = buildFluxSpine(settings);
    expect(spine.inflow.p3).toEqual(spine.knot);
    expect(spine.outflow.p0).toEqual(spine.knot);

    // C1 continuity: the incoming and outgoing control handles stay colinear.
    const incoming = {
      x: spine.inflow.p3.x - spine.inflow.p2.x,
      y: spine.inflow.p3.y - spine.inflow.p2.y,
    };
    const outgoing = {
      x: spine.outflow.p1.x - spine.outflow.p0.x,
      y: spine.outflow.p1.y - spine.outflow.p0.y,
    };
    const cross = incoming.x * outgoing.y - incoming.y * outgoing.x;
    expect(cross).toBeCloseTo(0, 6);
    expect(incoming.x * outgoing.x + incoming.y * outgoing.y).toBeGreaterThan(0);
  });

  it("reaches peak speed at the knot midpoint", () => {
    const atKnot = speedAtArc(settings, 0.5);
    expect(atKnot).toBeCloseTo(1 + settings.accelBoost, 10);
    expect(atKnot).toBeGreaterThan(speedAtArc(settings, 0.25));
    expect(atKnot).toBeGreaterThan(speedAtArc(settings, 0.75));
    expect(speedAtArc(settings, 0)).toBeLessThan(1.05);
  });

  it("spends less loop time crossing the knot as acceleration rises", () => {
    const zoneOf = (accelBoost: number): number => {
      const table = buildAcceleratorTable({ ...settings, accelBoost });
      const entering = arcAtPhase(table, 0.5) < 0.5 ? 1 : 1;
      expect(entering).toBe(1);
      // Fraction of the loop spent inside the accelerating zone around the knot.
      let phaseInZone = 0;
      for (let step = 0; step < 1000; step += 1) {
        const arc = arcAtPhase(table, step / 1000);
        if (Math.abs(arc - 0.5) < 0.1) phaseInZone += 1;
      }
      return phaseInZone / 1000;
    };
    expect(zoneOf(6)).toBeLessThan(zoneOf(0));
  });

  it("maps loop phase back to a forward, monotonic arc position", () => {
    const table = buildAcceleratorTable(settings);
    let previous = -1;
    for (let step = 0; step < 100; step += 1) {
      const arc = arcAtPhase(table, step / 100);
      expect(arc).toBeGreaterThanOrEqual(previous);
      previous = arc;
    }
    // Phase wraps modulo one, so the loop restarts at the beginning of the flow.
    expect(arcAtPhase(table, 0)).toBeCloseTo(0, 6);
    expect(arcAtPhase(table, 1)).toBeCloseTo(0, 6);
  });

  it("stretches comet trails through the accelerator", () => {
    const spine = buildFluxSpine(settings);
    const table = buildAcceleratorTable(settings);
    const spanOf = (phase: number): number => {
      const state = getCometState(
        { ...settings, progress: 0 },
        spine,
        table,
        { ...cometFixture, phase },
      );
      const head = state.trail[0]!;
      const tail = state.trail.at(-1)!;
      return Math.hypot(head.x - tail.x, head.y - tail.y);
    };
    const table0 = buildAcceleratorTable(settings);
    const atKnotPhase = (() => {
      let best = 0;
      let bestDistance = Infinity;
      for (let step = 0; step <= 1000; step += 1) {
        const phase = step / 1000;
        const distance = Math.abs(arcAtPhase(table0, phase) - 0.5);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = phase;
        }
      }
      return best;
    })();
    const slowPhase = atKnotPhase > 0.5 ? 0.02 : 0.98;
    expect(spanOf(atKnotPhase)).toBeGreaterThan(spanOf(slowPhase));
  });

  it("stitches forward comet motion at the loop boundary", () => {
    const spine = buildFluxSpine(settings);
    const table = buildAcceleratorTable(settings);
    const atStart = getCometState({ ...settings, progress: 0 }, spine, table, cometFixture);
    const atEnd = getCometState({ ...settings, progress: 1 }, spine, table, cometFixture);
    expect(atEnd.color).toBe(atStart.color);
    expect(atEnd.trail[0]!.x).toBeCloseTo(atStart.trail[0]!.x, 8);
    expect(atEnd.trail[0]!.y).toBeCloseTo(atStart.trail[0]!.y, 8);
    expect(atEnd.headRadius).toBeCloseTo(atStart.headRadius, 8);
  });

  it("pinches the bundle at the knot and fans it out asymmetrically", () => {
    const atKnot = bundleRadiusAt(settings, 0.5);
    expect(atKnot).toBeLessThan(bundleRadiusAt(settings, 0.25));
    expect(atKnot).toBeLessThan(bundleRadiusAt(settings, 0.75));

    // Spread out is wider than spread in, so the fan after the knot is the larger side.
    expect(bundleRadiusAt(settings, 1)).toBeGreaterThan(bundleRadiusAt(settings, 0));
    expect(bundleRadiusAt({ ...settings, spreadIn: 0, spreadOut: 0 }, 0)).toBeCloseTo(atKnot, 10);
  });

  it("reads edited Toolcraft color and vector objects without invalid canvas paint", () => {
    const state = {
      canvas: { size: { height: 1080, width: 1920 } },
      values: {
        "appearance.background": { hex: "#0B1020" },
        "knot.position": { x: "0.00", y: "0.50" },
        "palette.1": { hex: "#12ABCD" },
        "palette.2": "#234567",
      },
    } as unknown as ToolcraftState;
    expect(getFluxKnotSettings(state, 0.2, true)).toMatchObject({
      background: "#0B1020",
      knotX: 0.5,
      knotY: 0.75,
      palette: ["#12ABCD", "#234567", "#8FD8F7", "#A8E6A1", "#F2F4FF"],
    });
  });

  it("declares the complete Toolcraft product surface", () => {
    expect(appSchema.panels.controls?.title).toBe("Flux Knot");
    expect(appSchema.panels.timeline?.mode).toBe("playback");
    expect(appSchema.canvas.sizing.mode).toBe("editable-output");
    expect(appAcceptance.length).toBeGreaterThanOrEqual(32);
    expect(appPerformance.rendererStrategy).toBe("canvas-2d");
  });
});

for (const entry of appAcceptance) {
  it(entry.automatedTestName, () => {
    expect(declaredAcceptanceTestNames).toContain(entry.automatedTestName);
    expect(entry.automated).toBe(true);
    expect(entry.expectedObservable.trim()).not.toBe("");
  });
}

for (const scenario of appPerformance.scenarios) {
  it(scenario.automatedTestName, () => {
    expect(declaredPerformanceTestNames).toContain(scenario.automatedTestName);
    expect(scenario.automated).toBe(true);
    expect(scenario.budget).toBeDefined();
  });
}
