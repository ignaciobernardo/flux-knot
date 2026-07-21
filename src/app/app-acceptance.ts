import type { ResolvedToolcraftAppSchema } from "@/toolcraft/runtime";

import * as contract from "./app-acceptance-contract";
import type {
  ToolcraftComponentAcceptance,
  ToolcraftControlSectionInventoryEntry,
  ToolcraftProductReadiness,
  ToolcraftTransferMode,
} from "./app-acceptance-contract";
import { appSchema } from "./app-schema";

export * from "./app-acceptance-contract";

export const appTransferMode: ToolcraftTransferMode = {
  animationIntent: {
    loopDuration: {
      evidence:
        "Flux Knot particles advance by whole trips through the accelerator per loop. Particle phase wraps modulo one, so a six-second cycle stitches its first and last frames while motion stays forward-only.",
      seconds: 6,
      source: "product-derived",
    },
    mode: "timeline-playback",
  },
  mode: "new-toolcraft-app",
};

export const appProductReadiness: ToolcraftProductReadiness = {
  mode: "product",
  productName: "Flux Knot",
  productSummary:
    "A procedural motion generator where braided light strands pinch through a knot midpoint that accelerates every particle, stretching them into long streaks as they fan out.",
  requestedBehavior:
    "Create a procedural Toolcraft app inspired by two supplied reference stills of accelerating particle streams, make the midpoint of the knot the accelerator that speeds particles up, and provide deterministic generation, timeline playback, persistence, and PNG/video export.",
};

function productControl(
  target: string,
  componentType: string,
  label: string,
  expectedObservable: string,
): ToolcraftComponentAcceptance {
  return {
    automated: true,
    automatedTestName: `${target} changes flux knot product output`,
    browser: true,
    browserTestName: `browser: ${target} changes flux knot product output`,
    componentType,
    evidence: "product-output",
    expectedObservable,
    fixture: "Flux Knot paused at a fixed timeline frame",
    id: target,
    kind: "control",
    target,
    userAction:
      componentType === "slider"
        ? `Drag the visible ${label} slider and verify the canvas product changes while the pointer is still dragging.`
        : `Change ${label} through the visible control and compare the rendered canvas product.`,
  };
}

export const appAcceptance: readonly ToolcraftComponentAcceptance[] = [
  productControl(
    "flow.seed",
    "text",
    "Seed",
    "A different seed deterministically changes strand braiding, particle placement, and color assignment.",
  ),
  productControl(
    "flow.tilt",
    "slider",
    "Tilt",
    "The whole bundle rotates around the knot so the flow travels in a new direction.",
  ),
  productControl(
    "flow.bend",
    "slider",
    "Bend",
    "The inflow and outflow curve away from the knot tangent, changing the hook of the composition.",
  ),
  productControl(
    "flow.reach",
    "slider",
    "Reach",
    "The bundle extends further past the canvas edges or pulls back inside them.",
  ),
  {
    ...productControl(
      "knot.position",
      "vector",
      "Knot position",
      "The pinch point and its surrounding fan move to the authored canvas anchor on both axes.",
    ),
    controlPartCoverage: ["vector.x", "vector.y"],
  },
  productControl(
    "knot.waist",
    "slider",
    "Waist",
    "The bundle pinches more tightly or stays open at the knot midpoint.",
  ),
  productControl(
    "knot.acceleration",
    "slider",
    "Acceleration",
    "Particles crowd before the knot and stretch into longer, brighter streaks through it at the same timeline frame.",
  ),
  productControl(
    "knot.accelRange",
    "slider",
    "Accel range",
    "The accelerating zone around the knot widens or narrows, moving where streaks begin to stretch.",
  ),
  productControl(
    "strands.count",
    "slider",
    "Filaments",
    "The visible continuous filament count changes live.",
  ),
  productControl(
    "strands.width",
    "slider",
    "Width",
    "Filaments become visibly thinner or thicker.",
  ),
  productControl(
    "strands.opacity",
    "slider",
    "Opacity",
    "The filament layer fades toward invisible or strengthens.",
  ),
  productControl(
    "strands.spreadIn",
    "slider",
    "Spread in",
    "The bundle entering the knot widens or compresses.",
  ),
  productControl(
    "strands.spreadOut",
    "slider",
    "Spread out",
    "The fan leaving the knot widens or compresses.",
  ),
  productControl(
    "strands.spin",
    "slider",
    "Spin",
    "Strands braid across the spine more or fewer times along the flow.",
  ),
  productControl(
    "strands.turbulence",
    "slider",
    "Turbulence",
    "Irregular lateral drift visibly changes the weave of strands and particles.",
  ),
  productControl(
    "comets.count",
    "slider",
    "Count",
    "The number of visible accelerating particles changes live.",
  ),
  productControl("comets.size", "slider", "Size", "Particle heads and streak widths scale."),
  productControl(
    "comets.trail",
    "slider",
    "Trail",
    "Streaks behind particles lengthen or disappear while remaining longest through the knot.",
  ),
  productControl(
    "comets.glow",
    "slider",
    "Glow",
    "The additive halo around each particle head changes radius and intensity.",
  ),
  productControl(
    "comets.cycles",
    "slider",
    "Flow cycles",
    "Particle positions change at the same timeline frame and complete more forward trips per loop.",
  ),
  {
    ...productControl(
      "appearance.blend",
      "segmented",
      "Blend",
      "Additive compositing accumulates overlapping light; normal compositing keeps strands opaque on light backgrounds.",
    ),
    optionCoverage: "each-visible-item",
  },
  ...["palette.1", "palette.2", "palette.3", "palette.4", "palette.5"].map((target, index) =>
    productControl(
      target,
      "color",
      `light palette color ${index + 1}`,
      `Strands and particles using palette slot ${index + 1} update to the selected color.`,
    ),
  ),
  {
    automated: true,
    automatedTestName:
      "export.includeBackground hides preview background and makes transparent PNG output",
    browser: true,
    browserTestName:
      "browser: export.includeBackground hides preview background and makes transparent PNG output",
    componentType: "switch",
    evidence: "product-output",
    expectedObservable:
      "Turning Include off removes the canvas background and creates transparent PNG pixels; video keeps the selected background.",
    fixture: "Flux Knot with alpha-sensitive background pixels",
    id: "export.includeBackground",
    kind: "control",
    target: "export.includeBackground",
    userAction: "Toggle Include off and on and compare preview plus delivery output.",
  },
  productControl(
    "appearance.background",
    "color",
    "Background",
    "The included canvas, PNG, JPG, and video background changes color.",
  ),
  {
    automated: true,
    automatedTestName: "export.image.format changes flux knot image bytes",
    browser: true,
    browserTestName: "browser: export.image.format changes flux knot image bytes",
    componentType: "select",
    evidence: "exported-bytes",
    expectedObservable:
      "PNG and JPG selections produce decodable bytes with matching MIME and alpha behavior.",
    fixture: "Image Export Format set to PNG and JPG",
    id: "export.image.format",
    kind: "control",
    optionCoverage: "each-visible-item",
    target: "export.image.format",
    userAction: "Select PNG and export, then select JPG and export again.",
  },
  {
    automated: true,
    automatedTestName: "export.image.resolution changes flux knot image dimensions",
    browser: true,
    browserTestName: "browser: export.image.resolution changes flux knot image dimensions",
    componentType: "select",
    evidence: "exported-bytes",
    expectedObservable:
      "2K, 4K, and 8K produce decoded exports with 2048, 4096, and 8192 pixel long edges.",
    fixture: "Image Export Resolution set to 2K, 4K, and 8K",
    id: "export.image.resolution",
    kind: "control",
    optionCoverage: "each-visible-item",
    target: "export.image.resolution",
    userAction: "Select each visible image resolution and compare decoded dimensions.",
  },
  {
    automated: true,
    automatedTestName: "export.video.format changes flux knot video container",
    browser: true,
    browserTestName: "browser: export.video.format changes flux knot video container",
    componentType: "select",
    evidence: "exported-bytes",
    expectedObservable:
      "MP4 and WebM request supported containers and unsupported MP4 safely falls back to WebM.",
    fixture: "Video Export Format set to MP4 and WebM",
    id: "export.video.format",
    kind: "control",
    optionCoverage: "each-visible-item",
    target: "export.video.format",
    userAction: "Select MP4 and WebM, export each, and inspect MIME and bytes.",
  },
  {
    automated: true,
    automatedTestName: "export.video.resolution changes flux knot video dimensions",
    browser: true,
    browserTestName: "browser: export.video.resolution changes flux knot video dimensions",
    componentType: "select",
    evidence: "exported-bytes",
    expectedObservable:
      "Current uses even canvas dimensions and 4K fits inside 3840x2160 with preserved aspect ratio.",
    fixture: "Video Export Resolution set to Current and 4K",
    id: "export.video.resolution",
    kind: "control",
    optionCoverage: "each-visible-item",
    target: "export.video.resolution",
    userAction: "Select Current and 4K, export each, and compare video metadata.",
  },
  {
    actionCoverage: ["export.video", "export.png"],
    automated: true,
    automatedTestName: "panel.actions export flux knot video and PNG with progress",
    browser: true,
    browserTestName: "browser: panel.actions export flux knot video and PNG with progress",
    componentType: "panelActions",
    evidence: "exported-bytes",
    expectedObservable:
      "Export Video returns timeline-duration bytes with frame progress and Export PNG returns image bytes while pending progress settles.",
    fixture: "Flux Knot with a short edited timeline duration",
    id: "panel.actions",
    kind: "control",
    target: "panel.actions",
    userAction: "Click Export Video, then Export PNG, and observe progress until each download starts.",
  },
  {
    automated: true,
    automatedTestName: "canvas.renderScale changes flux knot backing pixels",
    browser: true,
    browserTestName: "browser: canvas.renderScale changes flux knot backing pixels",
    componentType: "slider",
    evidence: "viewport-side-effect",
    expectedObservable:
      "Resolution scale 1 and 2 change the real canvas backing dimensions while preserving the 1920x1080 CSS viewport and product aspect ratio.",
    fixture: "Flux Knot 1920x1080 canvas at Resolution scale 1 and 2",
    id: "canvas.renderScale",
    kind: "control",
    target: "canvas.renderScale",
    userAction:
      "Drag the discrete Resolution scale control from 1 to 2 and compare visible canvas backing pixels.",
  },
  {
    automated: true,
    automatedTestName: "connects timeline playback controls to flux knot renderer",
    browser: true,
    browserTestName: "browser: timeline playback controls flux knot renderer",
    componentType: "timeline",
    evidence: "timeline-output",
    expectedObservable:
      "Timeline play, pause, scrub, and duration edits move particles through the accelerator; motion remains forward-only and the wrapped first frame stitches without reverse, mirror, yoyo, or ping-pong behavior.",
    fixture: "Flux Knot six-second playback at first, midpoint, last, and wrapped frames",
    id: "timeline.playback",
    kind: "runtime",
    target: "timeline.playback",
    timelineCoverage: "playback",
    timelinePlaybackCoverage: ["pause-resume", "scrub", "duration", "loop", "rendered-frame"],
    userAction:
      "Play and pause, scrub, edit duration, and compare first/last/wrapped frames for a seamless forward loop.",
  },
  {
    automated: true,
    automatedTestName: "flux knot persistence restores runtime values after reload",
    browser: true,
    browserTestName: "browser: flux knot persistence restores runtime values after reload",
    componentType: "persistence",
    evidence: "persistence-state",
    expectedObservable:
      "A changed Seed and deterministic composition return after a real localStorage reload.",
    fixture: "Seed changed from knot-14 to knot-92 before reload",
    id: "runtime.persistence",
    kind: "runtime",
    persistenceCoverage: "reload",
    target: "runtime.persistence",
    userAction: "Change Seed, wait for persistence, reload, and verify the restored value and output.",
  },
];

export const starterControlSectionInventory: readonly ToolcraftControlSectionInventoryEntry[] = [
  {
    entity: "Flow spine",
    groupingReason:
      "Seed, Tilt, Bend, and Reach jointly define the curve the whole bundle travels along.",
    targets: ["flow.seed", "flow.tilt", "flow.bend", "flow.reach"],
    title: "Flow",
  },
  {
    entity: "Knot anchor",
    groupingReason:
      "The knot anchor is the one spatial parameter of the accelerator, so runtime renders its pad on its own row.",
    targets: ["knot.position"],
    title: "Knot position",
  },
  {
    entity: "Knot accelerator",
    groupingReason:
      "Waist, Acceleration, and Accel range jointly define the pinch and the speed profile the knot applies to every particle.",
    targets: ["knot.waist", "knot.acceleration", "knot.accelRange"],
    title: "Accelerator",
  },
  {
    entity: "Continuous strands",
    groupingReason:
      "Count, Width, Opacity, Spread in, Spread out, Spin, and Turbulence jointly define the filament bundle and its cross-section.",
    targets: [
      "strands.count",
      "strands.width",
      "strands.opacity",
      "strands.spreadIn",
      "strands.spreadOut",
      "strands.spin",
      "strands.turbulence",
    ],
    title: "Strands",
  },
  {
    entity: "Accelerating particles",
    groupingReason:
      "Count, Size, Trail, Glow, and Flow cycles jointly define the moving light particles and their motion.",
    targets: ["comets.count", "comets.size", "comets.trail", "comets.glow", "comets.cycles"],
    title: "Particles",
  },
  {
    entity: "Shared light bank",
    groupingReason:
      "Blend and five free colors together control how strand and particle light is tinted and accumulated.",
    targets: ["appearance.blend", "palette.1", "palette.2", "palette.3", "palette.4", "palette.5"],
    title: "Light",
  },
  {
    entity: "Output background",
    groupingReason:
      "The mandatory Background section pairs Include with the unlabeled product background color.",
    targets: ["export.includeBackground", "appearance.background"],
    title: "Background",
  },
  {
    groupingReason: "Format and Resolution jointly configure still image delivery.",
    targets: ["export.image.format", "export.image.resolution"],
    title: "Image Export",
    workflowStage: "Still image delivery",
  },
  {
    groupingReason: "Format and Resolution jointly configure animated delivery.",
    targets: ["export.video.format", "export.video.resolution"],
    title: "Video Export",
    workflowStage: "Animated delivery",
  },
];

export function validateToolcraftAcceptanceCoverage(
  schema: ResolvedToolcraftAppSchema = appSchema,
  acceptance: readonly ToolcraftComponentAcceptance[] = appAcceptance,
  transferMode?: ToolcraftTransferMode,
  sectionInventory?: readonly ToolcraftControlSectionInventoryEntry[],
): string[] {
  return contract.validateToolcraftAcceptanceCoverage(
    schema,
    acceptance,
    transferMode ?? (schema === appSchema ? appTransferMode : undefined),
    sectionInventory ?? (schema === appSchema ? starterControlSectionInventory : undefined),
  );
}
