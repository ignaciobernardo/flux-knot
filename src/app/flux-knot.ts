import type { ToolcraftState } from "@/toolcraft/runtime";

export type Point = { x: number; y: number };

export type FluxKnotSettings = {
  accelBoost: number;
  accelRange: number;
  background: string;
  bend: number;
  blend: "add" | "normal";
  cometCount: number;
  cometGlow: number;
  cometSize: number;
  cycles: number;
  height: number;
  includeBackground: boolean;
  knotX: number;
  knotY: number;
  palette: string[];
  progress: number;
  reach: number;
  seed: string;
  spin: number;
  spreadIn: number;
  spreadOut: number;
  strandCount: number;
  strandOpacity: number;
  strandWidth: number;
  tilt: number;
  trail: number;
  turbulence: number;
  waist: number;
  width: number;
};

export type FluxStrand = {
  colorIndex: number;
  depth: number;
  id: string;
  lateral: number;
  phase: number;
  weaveAmount: number;
  weaveRate: number;
  widthSeed: number;
};

export type FluxComet = {
  colorIndex: number;
  depth: number;
  id: string;
  lateral: number;
  phase: number;
  sizeSeed: number;
  weaveAmount: number;
  weaveRate: number;
};

export type FluxScene = {
  comets: FluxComet[];
  strands: FluxStrand[];
};

export type CubicSegment = {
  p0: Point;
  p1: Point;
  p2: Point;
  p3: Point;
};

/** Two cubic segments joined at the knot with a shared tangent, so arc 0.5 is exactly the knot. */
export type FluxSpine = {
  inflow: CubicSegment;
  knot: Point;
  outflow: CubicSegment;
};

export type CometState = {
  color: string;
  headRadius: number;
  opacity: number;
  speed: number;
  trail: Point[];
};

const TAU = Math.PI * 2;
const ACCELERATOR_SAMPLES = 256;
const STRAND_SAMPLES = 96;
const COMET_TRAIL_SAMPLES = 12;

export function hashFluxSeed(value: unknown): number {
  const text = String(value ?? "");
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function createRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let result = Math.imul(state ^ (state >>> 15), 1 | state);
    result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result;
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function numberValue(state: ToolcraftState, target: string, fallback: number): number {
  const value = Number(state.values[target]);
  return Number.isFinite(value) ? value : fallback;
}

function colorValue(state: ToolcraftState, target: string, fallback: string): string {
  const value = state.values[target];
  const candidate =
    typeof value === "string"
      ? value
      : value && typeof value === "object" && "hex" in value && typeof value.hex === "string"
        ? value.hex
        : "";
  return /^#[0-9a-f]{6}$/i.test(candidate) ? candidate : fallback;
}

/**
 * Vector pads store screen-space coordinates as `-1..1` strings. The knot anchor is
 * kept in that runtime shape and converted to a `0..1` canvas fraction here.
 */
function vectorFraction(
  state: ToolcraftState,
  target: string,
  fallback: { x: number; y: number },
): { x: number; y: number } {
  const value = state.values[target];
  const read = (axis: "x" | "y"): number => {
    if (!value || typeof value !== "object" || !(axis in value)) return fallback[axis];
    const parsed = Number.parseFloat(String((value as Record<string, unknown>)[axis]));
    if (!Number.isFinite(parsed)) return fallback[axis];
    return (Math.max(-1, Math.min(1, parsed)) + 1) / 2;
  };
  return { x: read("x"), y: read("y") };
}

export function hexToRgb(hex: string): [number, number, number] {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return [255, 255, 255];
  const value = Number.parseInt(match[1]!, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(4)})`;
}

export function getFluxKnotSettings(
  state: ToolcraftState,
  progress: number,
  includeBackground: boolean,
): FluxKnotSettings {
  const blend = String(state.values["appearance.blend"] ?? "add");
  const knot = vectorFraction(state, "knot.position", { x: 0.38, y: 0.3 });
  return {
    accelBoost: numberValue(state, "knot.acceleration", 340) / 100,
    accelRange: Math.max(0.01, numberValue(state, "knot.accelRange", 14) / 100),
    background: colorValue(state, "appearance.background", "#0E1A18"),
    bend: numberValue(state, "flow.bend", 46),
    blend: blend === "normal" ? "normal" : "add",
    cometCount: Math.round(numberValue(state, "comets.count", 320)),
    cometGlow: numberValue(state, "comets.glow", 62) / 100,
    cometSize: numberValue(state, "comets.size", 5),
    cycles: Math.round(numberValue(state, "comets.cycles", 1)),
    height: Math.max(1, state.canvas.size.height),
    includeBackground,
    knotX: knot.x,
    knotY: knot.y,
    palette: [
      colorValue(state, "palette.1", "#6C4BE8"),
      colorValue(state, "palette.2", "#3C6BF0"),
      colorValue(state, "palette.3", "#8FD8F7"),
      colorValue(state, "palette.4", "#A8E6A1"),
      colorValue(state, "palette.5", "#F2F4FF"),
    ],
    progress,
    reach: numberValue(state, "flow.reach", 82) / 100,
    seed: String(state.values["flow.seed"] ?? "knot-14"),
    spin: numberValue(state, "strands.spin", 42) / 100,
    spreadIn: numberValue(state, "strands.spreadIn", 26) / 100,
    spreadOut: numberValue(state, "strands.spreadOut", 74) / 100,
    strandCount: Math.round(numberValue(state, "strands.count", 90)),
    strandOpacity: numberValue(state, "strands.opacity", 34) / 100,
    strandWidth: numberValue(state, "strands.width", 1.4),
    tilt: numberValue(state, "flow.tilt", 34),
    trail: numberValue(state, "comets.trail", 58) / 100,
    turbulence: numberValue(state, "strands.turbulence", 22) / 100,
    waist: numberValue(state, "knot.waist", 4) / 100,
    width: Math.max(1, state.canvas.size.width),
  };
}

export function buildFluxScene(settings: FluxKnotSettings): FluxScene {
  const random = createRandom(hashFluxSeed(settings.seed));
  const paletteSize = Math.max(1, settings.palette.length);
  const strands: FluxStrand[] = [];
  const comets: FluxComet[] = [];

  for (let index = 0; index < settings.strandCount; index += 1) {
    // Bias lateral placement toward the bundle edges so the core stays readable.
    const uniform = random() * 2 - 1;
    strands.push({
      colorIndex: Math.floor(random() * paletteSize) % paletteSize,
      depth: random(),
      id: `strand-${index}`,
      lateral: Math.sign(uniform) * Math.pow(Math.abs(uniform), 0.72),
      phase: random() * TAU,
      weaveAmount: 0.25 + random() * 0.75,
      weaveRate: 0.6 + random() * 1.8,
      widthSeed: 0.45 + random() * 1.1,
    });
  }

  for (let index = 0; index < settings.cometCount; index += 1) {
    const uniform = random() * 2 - 1;
    comets.push({
      colorIndex: Math.floor(random() * paletteSize) % paletteSize,
      depth: random(),
      id: `comet-${index}`,
      lateral: Math.sign(uniform) * Math.pow(Math.abs(uniform), 0.65),
      phase: random(),
      sizeSeed: 0.35 + random() * 1.3,
      weaveAmount: 0.25 + random() * 0.75,
      weaveRate: 0.6 + random() * 1.8,
    });
  }

  return { comets, strands };
}

let cachedScene: { key: string; scene: FluxScene } | null = null;

/**
 * Scene-model pass. Keyed on seed and counts only, so timeline frames and every
 * geometry or light control reuse the same procedural population.
 */
export function getFluxScene(settings: FluxKnotSettings): FluxScene {
  const key = `${settings.seed}|${settings.strandCount}|${settings.cometCount}`;
  if (cachedScene?.key === key) return cachedScene.scene;
  const scene = buildFluxScene(settings);
  cachedScene = { key, scene };
  return scene;
}

let cachedTable: { key: string; table: Float64Array } | null = null;

/** Accelerator pass. Keyed on the speed profile so playback never rebuilds it. */
export function getAcceleratorTable(settings: FluxKnotSettings): Float64Array {
  const key = `${settings.accelBoost}|${settings.accelRange}`;
  if (cachedTable?.key === key) return cachedTable.table;
  const table = buildAcceleratorTable(settings);
  cachedTable = { key, table };
  return table;
}

function rotate(vector: Point, radians: number): Point {
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return {
    x: vector.x * cos - vector.y * sin,
    y: vector.x * sin + vector.y * cos,
  };
}

export function buildFluxSpine(settings: FluxKnotSettings): FluxSpine {
  const knot: Point = {
    x: settings.knotX * settings.width,
    y: settings.knotY * settings.height,
  };
  const diagonal = Math.hypot(settings.width, settings.height);
  const tiltRadians = (settings.tilt * Math.PI) / 180;
  const bendRadians = (settings.bend * Math.PI) / 180;
  const tangent = rotate({ x: 1, y: 0 }, tiltRadians);

  // The inflow arrives short and steep; the outflow runs long so the fan fills the frame.
  const inflowLength = diagonal * settings.reach * 0.52;
  const outflowLength = diagonal * settings.reach * 0.95;
  const entryDirection = rotate(tangent, -bendRadians);
  const exitDirection = rotate(tangent, bendRadians * 0.34);
  const entry: Point = {
    x: knot.x - entryDirection.x * inflowLength,
    y: knot.y - entryDirection.y * inflowLength,
  };
  const exit: Point = {
    x: knot.x + exitDirection.x * outflowLength,
    y: knot.y + exitDirection.y * outflowLength,
  };

  return {
    inflow: {
      p0: entry,
      p1: {
        x: entry.x + entryDirection.x * inflowLength * 0.45,
        y: entry.y + entryDirection.y * inflowLength * 0.45,
      },
      p2: {
        x: knot.x - tangent.x * inflowLength * 0.42,
        y: knot.y - tangent.y * inflowLength * 0.42,
      },
      p3: knot,
    },
    knot,
    outflow: {
      p0: knot,
      p1: {
        x: knot.x + tangent.x * outflowLength * 0.42,
        y: knot.y + tangent.y * outflowLength * 0.42,
      },
      p2: {
        x: exit.x - exitDirection.x * outflowLength * 0.45,
        y: exit.y - exitDirection.y * outflowLength * 0.45,
      },
      p3: exit,
    },
  };
}

function cubicPoint(segment: CubicSegment, t: number): Point {
  const inverse = 1 - t;
  const a = inverse * inverse * inverse;
  const b = 3 * inverse * inverse * t;
  const c = 3 * inverse * t * t;
  const d = t * t * t;
  return {
    x: a * segment.p0.x + b * segment.p1.x + c * segment.p2.x + d * segment.p3.x,
    y: a * segment.p0.y + b * segment.p1.y + c * segment.p2.y + d * segment.p3.y,
  };
}

function cubicTangent(segment: CubicSegment, t: number): Point {
  const inverse = 1 - t;
  const a = 3 * inverse * inverse;
  const b = 6 * inverse * t;
  const c = 3 * t * t;
  return {
    x:
      a * (segment.p1.x - segment.p0.x) +
      b * (segment.p2.x - segment.p1.x) +
      c * (segment.p3.x - segment.p2.x),
    y:
      a * (segment.p1.y - segment.p0.y) +
      b * (segment.p2.y - segment.p1.y) +
      c * (segment.p3.y - segment.p2.y),
  };
}

export function spinePointAt(spine: FluxSpine, arc: number): Point {
  const clamped = Math.max(0, Math.min(1, arc));
  return clamped < 0.5
    ? cubicPoint(spine.inflow, clamped * 2)
    : cubicPoint(spine.outflow, (clamped - 0.5) * 2);
}

export function spineNormalAt(spine: FluxSpine, arc: number): Point {
  const clamped = Math.max(0, Math.min(1, arc));
  const tangent =
    clamped < 0.5
      ? cubicTangent(spine.inflow, clamped * 2)
      : cubicTangent(spine.outflow, (clamped - 0.5) * 2);
  const length = Math.hypot(tangent.x, tangent.y) || 1;
  return { x: -tangent.y / length, y: tangent.x / length };
}

/** Hourglass profile: tightest at the knot, opening asymmetrically toward both ends. */
export function bundleRadiusAt(settings: FluxKnotSettings, arc: number): number {
  const reference = Math.min(settings.width, settings.height);
  const distance = Math.abs(arc - 0.5) * 2;
  const spread =
    arc < 0.5
      ? settings.spreadIn * Math.pow(distance, 1.65)
      : settings.spreadOut * Math.pow(distance, 1.55);
  return reference * (settings.waist + spread) * 0.5;
}

/**
 * Speed profile of the accelerator. The knot midpoint is the fastest point of the
 * flow, so particles compress on approach and stretch as they are flung out.
 */
export function speedAtArc(settings: FluxKnotSettings, arc: number): number {
  const offset = arc - 0.5;
  const falloff = Math.exp(-(offset * offset) / (2 * settings.accelRange * settings.accelRange));
  return 1 + settings.accelBoost * falloff;
}

/**
 * Cumulative normalized travel time along the spine. Because time accumulates as
 * ds / speed, the accelerated zone consumes very little of the loop.
 */
export function buildAcceleratorTable(settings: FluxKnotSettings): Float64Array {
  const table = new Float64Array(ACCELERATOR_SAMPLES + 1);
  const step = 1 / ACCELERATOR_SAMPLES;
  let total = 0;
  for (let index = 1; index <= ACCELERATOR_SAMPLES; index += 1) {
    const midpoint = (index - 0.5) * step;
    total += step / speedAtArc(settings, midpoint);
    table[index] = total;
  }
  if (total > 0) {
    for (let index = 1; index <= ACCELERATOR_SAMPLES; index += 1) {
      table[index]! /= total;
    }
  }
  return table;
}

/** Inverts the accelerator table: given loop phase, return the arc position. */
export function arcAtPhase(table: Float64Array, phase: number): number {
  const target = phase - Math.floor(phase);
  let low = 0;
  let high = table.length - 1;
  while (low < high - 1) {
    const middle = (low + high) >> 1;
    if (table[middle]! <= target) low = middle;
    else high = middle;
  }
  const spanStart = table[low]!;
  const spanEnd = table[high]!;
  const span = spanEnd - spanStart;
  const fraction = span > 0 ? (target - spanStart) / span : 0;
  return (low + fraction) / (table.length - 1);
}

function lateralOffsetAt(
  settings: FluxKnotSettings,
  item: { lateral: number; phase: number; weaveAmount: number; weaveRate: number },
  arc: number,
): number {
  const weave = Math.cos(item.phase * TAU + item.weaveRate * settings.spin * arc * TAU * 2);
  const braided = item.lateral * (1 - item.weaveAmount + item.weaveAmount * weave);
  const wobble =
    Math.sin(item.phase * TAU * 1.7 + arc * TAU * (2 + item.weaveRate * 2)) *
    settings.turbulence *
    0.35;
  return braided + wobble;
}

export function flowPointAt(
  settings: FluxKnotSettings,
  spine: FluxSpine,
  item: { lateral: number; phase: number; weaveAmount: number; weaveRate: number },
  arc: number,
): Point {
  const center = spinePointAt(spine, arc);
  const normal = spineNormalAt(spine, arc);
  const offset = lateralOffsetAt(settings, item, arc) * bundleRadiusAt(settings, arc);
  return { x: center.x + normal.x * offset, y: center.y + normal.y * offset };
}

export function getStrandPoints(
  settings: FluxKnotSettings,
  spine: FluxSpine,
  strand: FluxStrand,
): Point[] {
  const points: Point[] = [];
  for (let index = 0; index <= STRAND_SAMPLES; index += 1) {
    const arc = index / STRAND_SAMPLES;
    points.push(flowPointAt(settings, spine, strand, arc));
  }
  return points;
}

export function getCometState(
  settings: FluxKnotSettings,
  spine: FluxSpine,
  table: Float64Array,
  comet: FluxComet,
): CometState {
  const phase = comet.phase + settings.progress * settings.cycles;
  const arc = arcAtPhase(table, phase);
  const speed = speedAtArc(settings, arc);
  const normalizedSpeed = speed / (1 + settings.accelBoost);

  // Trail length follows instantaneous speed, so streaks stretch through the knot.
  const trailArc = settings.trail * 0.16 * (0.25 + normalizedSpeed * 1.75);
  const trail: Point[] = [];
  for (let index = 0; index < COMET_TRAIL_SAMPLES; index += 1) {
    const sampleArc = arc - (trailArc * index) / (COMET_TRAIL_SAMPLES - 1);
    if (sampleArc < 0) break;
    trail.push(flowPointAt(settings, spine, comet, sampleArc));
  }
  if (trail.length === 0) trail.push(flowPointAt(settings, spine, comet, arc));

  const reference = Math.min(settings.width, settings.height) / 900;
  const depthScale = 0.45 + comet.depth * 0.55;
  return {
    color: settings.palette[comet.colorIndex] ?? "#FFFFFF",
    headRadius: Math.max(
      0.4,
      settings.cometSize * comet.sizeSeed * depthScale * reference * (0.7 + normalizedSpeed * 0.6),
    ),
    opacity: Math.min(1, (0.35 + comet.depth * 0.65) * (0.55 + normalizedSpeed * 0.75)),
    speed: normalizedSpeed,
    trail,
  };
}

type GlowSpriteCanvas = {
  getContext(id: "2d"): CanvasRenderingContext2D | null;
  height: number;
  width: number;
};

const glowSpriteCache = new Map<string, GlowSpriteCanvas>();
const GLOW_SPRITE_SIZE = 64;

function getGlowSprite(color: string): GlowSpriteCanvas | null {
  const cached = glowSpriteCache.get(color);
  if (cached) return cached;
  if (typeof document === "undefined") return null;

  const sprite = document.createElement("canvas");
  sprite.width = GLOW_SPRITE_SIZE;
  sprite.height = GLOW_SPRITE_SIZE;
  const context = sprite.getContext("2d");
  if (!context) return null;

  const center = GLOW_SPRITE_SIZE / 2;
  const gradient = context.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, rgba("#FFFFFF", 0.55));
  gradient.addColorStop(0.12, rgba(color, 0.75));
  gradient.addColorStop(0.38, rgba(color, 0.22));
  gradient.addColorStop(1, rgba(color, 0));
  context.fillStyle = gradient;
  context.fillRect(0, 0, GLOW_SPRITE_SIZE, GLOW_SPRITE_SIZE);

  glowSpriteCache.set(color, sprite);
  return sprite;
}

function tracePolyline(context: CanvasRenderingContext2D, points: readonly Point[]): void {
  if (points.length === 0) return;
  context.beginPath();
  context.moveTo(points[0]!.x, points[0]!.y);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index]!.x, points[index]!.y);
  }
  context.stroke();
}

type FlowItem = { lateral: number; phase: number; weaveAmount: number; weaveRate: number };

// Reused across the draw loop so a dense frame does not allocate per sample.
const scratchPoint: Point = { x: 0, y: 0 };

function flowPointInto(
  settings: FluxKnotSettings,
  spine: FluxSpine,
  item: FlowItem,
  arc: number,
  out: Point,
): void {
  const clamped = arc < 0 ? 0 : arc > 1 ? 1 : arc;
  const segment = clamped < 0.5 ? spine.inflow : spine.outflow;
  const t = clamped < 0.5 ? clamped * 2 : (clamped - 0.5) * 2;

  const inverse = 1 - t;
  const a = inverse * inverse * inverse;
  const b = 3 * inverse * inverse * t;
  const c = 3 * inverse * t * t;
  const d = t * t * t;
  const centerX = a * segment.p0.x + b * segment.p1.x + c * segment.p2.x + d * segment.p3.x;
  const centerY = a * segment.p0.y + b * segment.p1.y + c * segment.p2.y + d * segment.p3.y;

  const ta = 3 * inverse * inverse;
  const tb = 6 * inverse * t;
  const tc = 3 * t * t;
  const tangentX =
    ta * (segment.p1.x - segment.p0.x) +
    tb * (segment.p2.x - segment.p1.x) +
    tc * (segment.p3.x - segment.p2.x);
  const tangentY =
    ta * (segment.p1.y - segment.p0.y) +
    tb * (segment.p2.y - segment.p1.y) +
    tc * (segment.p3.y - segment.p2.y);
  const length = Math.hypot(tangentX, tangentY) || 1;

  const offset = lateralOffsetAt(settings, item, clamped) * bundleRadiusAt(settings, clamped);
  out.x = centerX + (-tangentY / length) * offset;
  out.y = centerY + (tangentX / length) * offset;
}

function traceFlowSpan(
  context: CanvasRenderingContext2D,
  settings: FluxKnotSettings,
  spine: FluxSpine,
  item: FlowItem,
  fromArc: number,
  toArc: number,
  samples: number,
): void {
  context.beginPath();
  for (let index = 0; index <= samples; index += 1) {
    const arc = fromArc + ((toArc - fromArc) * index) / samples;
    flowPointInto(settings, spine, item, arc, scratchPoint);
    if (index === 0) context.moveTo(scratchPoint.x, scratchPoint.y);
    else context.lineTo(scratchPoint.x, scratchPoint.y);
  }
  context.stroke();
}

function drawStrands(
  context: CanvasRenderingContext2D,
  settings: FluxKnotSettings,
  spine: FluxSpine,
  scene: FluxScene,
): void {
  context.lineCap = "round";
  context.lineJoin = "round";
  if (settings.blend === "add") context.globalCompositeOperation = "lighter";
  for (const strand of scene.strands) {
    context.strokeStyle = rgba(
      settings.palette[strand.colorIndex] ?? "#FFFFFF",
      settings.strandOpacity * (0.35 + strand.depth * 0.65),
    );
    context.lineWidth = settings.strandWidth * strand.widthSeed;
    traceFlowSpan(context, settings, spine, strand, 0, 1, STRAND_SAMPLES);
  }
}

/**
 * Draws the whole composition in logical canvas units. Callers own the transform:
 * the preview scales by render scale, PNG export is pre-scaled by the runtime helper,
 * and video export scales to the recorded frame size.
 */
export function drawFluxKnot(
  context: CanvasRenderingContext2D,
  settings: FluxKnotSettings,
): void {
  const scene = getFluxScene(settings);
  const spine = buildFluxSpine(settings);
  const table = getAcceleratorTable(settings);

  context.save();
  context.clearRect(0, 0, settings.width, settings.height);

  if (settings.includeBackground) {
    context.fillStyle = settings.background;
    context.fillRect(0, 0, settings.width, settings.height);
  }

  drawStrands(context, settings, spine, scene);

  context.lineCap = "round";
  context.lineJoin = "round";
  if (settings.blend === "add") context.globalCompositeOperation = "lighter";

  const reference = Math.min(settings.width, settings.height) / 900;
  const peakSpeed = 1 + settings.accelBoost;

  for (const comet of scene.comets) {
    const arc = arcAtPhase(table, comet.phase + settings.progress * settings.cycles);
    const normalizedSpeed = speedAtArc(settings, arc) / peakSpeed;
    const depthScale = 0.45 + comet.depth * 0.55;
    const headRadius = Math.max(
      0.4,
      settings.cometSize * comet.sizeSeed * depthScale * reference * (0.7 + normalizedSpeed * 0.6),
    );
    const opacity = Math.min(1, (0.35 + comet.depth * 0.65) * (0.55 + normalizedSpeed * 0.75));
    const trailArc = settings.trail * 0.16 * (0.25 + normalizedSpeed * 1.75);

    context.strokeStyle = rgba(settings.palette[comet.colorIndex] ?? "#FFFFFF", opacity * 0.5);
    context.lineWidth = Math.max(0.4, headRadius * 0.7);
    traceFlowSpan(
      context,
      settings,
      spine,
      comet,
      arc,
      Math.max(0, arc - trailArc),
      COMET_TRAIL_SAMPLES - 1,
    );

    flowPointInto(settings, spine, comet, arc, scratchPoint);
    const headX = scratchPoint.x;
    const headY = scratchPoint.y;

    const sprite =
      settings.cometGlow > 0
        ? getGlowSprite(settings.palette[comet.colorIndex] ?? "#FFFFFF")
        : null;
    if (sprite) {
      const radius = headRadius * (2.6 + settings.cometGlow * 5.5);
      context.globalAlpha = Math.min(1, opacity * (0.3 + settings.cometGlow * 0.9));
      context.drawImage(
        sprite as unknown as CanvasImageSource,
        headX - radius,
        headY - radius,
        radius * 2,
        radius * 2,
      );
      context.globalAlpha = 1;
    }

    context.fillStyle = rgba("#FFFFFF", Math.min(1, opacity * 0.55));
    context.beginPath();
    context.arc(headX, headY, headRadius * 0.62, 0, TAU);
    context.fill();
  }

  context.restore();
}
