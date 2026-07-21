import {
  createToolcraftPngExportCanvas,
  getToolcraftTimelineLoopProgress,
  getToolcraftVideoExportSize,
  shouldIncludeToolcraftExportBackground,
} from "@/toolcraft/runtime";
import type { ToolcraftState } from "@/toolcraft/runtime";

import { drawFluxKnot, getFluxKnotSettings } from "./flux-knot";

export type FluxKnotImageExportResult = {
  blob: Blob;
  extension: "jpg" | "png";
  mimeType: "image/jpeg" | "image/png";
};

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: "image/jpeg" | "image/png",
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Flux Knot could not encode the image export."))),
      mimeType,
      quality,
    );
  });
}

export async function exportFluxKnotImage(
  state: ToolcraftState,
): Promise<FluxKnotImageExportResult> {
  const requestedFormat = String(state.values["export.image.format"] ?? "png").toLowerCase();
  const isJpg = requestedFormat === "jpg" || requestedFormat === "jpeg";
  const includeBackground =
    isJpg ||
    (shouldIncludeToolcraftExportBackground({ format: "png", schema: state.schema }) &&
      Boolean(state.values["export.includeBackground"] ?? true));
  const imageResolution = state.values["export.image.resolution"] as string | undefined;
  const progress = getToolcraftTimelineLoopProgress(state.timeline);
  const settings = getFluxKnotSettings(state, progress, includeBackground);
  const canvas = createToolcraftPngExportCanvas({
    background: settings.background,
    includeBackground,
    // The helper pre-scales the context to logical units, so the shared draw runs unchanged.
    render: ({ context }) => drawFluxKnot(context, settings),
    resolution: imageResolution,
    state,
  });
  const mimeType = isJpg ? "image/jpeg" : "image/png";
  const blob = await canvasToBlob(canvas, mimeType, isJpg ? 0.94 : undefined);
  return { blob, extension: isJpg ? "jpg" : "png", mimeType };
}

const preferredVideoMimeTypes: Record<string, readonly string[]> = {
  mp4: [
    "video/mp4;codecs=avc1",
    "video/mp4",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ],
  webm: ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"],
};

export function getFluxKnotVideoMimeType(format: string): string {
  const candidates = preferredVideoMimeTypes[format.toLowerCase()] ?? preferredVideoMimeTypes.webm!;
  for (const candidate of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return "video/webm";
}

export type FluxKnotVideoExportResult = {
  blob: Blob;
  height: number;
  mimeType: string;
  width: number;
};

type VideoTrackGenerator = MediaStreamTrack & {
  writable: WritableStream<VideoFrame>;
};

type VideoTrackGeneratorConstructor = new (options: { kind: "video" }) => VideoTrackGenerator;

export async function exportFluxKnotVideo(
  state: ToolcraftState,
  onProgress?: (progress: number) => void,
): Promise<FluxKnotVideoExportResult> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Flux Knot video export requires MediaRecorder support.");
  }

  const { height, width } = getToolcraftVideoExportSize({
    resolution: state.values["export.video.resolution"] as string | undefined,
    state,
  });
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Flux Knot could not create a video surface.");

  const mimeType = getFluxKnotVideoMimeType(String(state.values["export.video.format"] ?? "mp4"));
  const durationSeconds = Math.max(0.1, state.timeline.durationSeconds);
  const framesPerSecond = 30;
  const totalFrames = Math.max(1, Math.round(durationSeconds * framesPerSecond));
  const frameDurationMs = 1000 / framesPerSecond;
  const Generator = (
    globalThis as typeof globalThis & {
      MediaStreamTrackGenerator?: VideoTrackGeneratorConstructor;
    }
  ).MediaStreamTrackGenerator;
  const generatedTrack =
    typeof Generator === "function" && typeof VideoFrame !== "undefined"
      ? new Generator({ kind: "video" })
      : null;
  const stream = generatedTrack
    ? new MediaStream([generatedTrack])
    : canvas.captureStream(framesPerSecond);
  const [videoTrack] = stream.getVideoTracks();
  const requestFrame = generatedTrack
    ? undefined
    : (videoTrack as MediaStreamTrack & { requestFrame?: () => void })?.requestFrame;
  if (!videoTrack || (!generatedTrack && typeof requestFrame !== "function")) {
    throw new Error(
      "Flux Knot video export requires timestamped frames or canvas requestFrame support.",
    );
  }

  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: BlobPart[] = [];
  const recordingDone = new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = (event) =>
      reject(
        event instanceof ErrorEvent ? event.error : new Error("Flux Knot video recorder failed."),
      );
    recorder.onstop = () =>
      chunks.length > 0
        ? resolve(new Blob(chunks, { type: mimeType }))
        : reject(new Error("Flux Knot video export produced no encoded data."));
  });

  recorder.start();
  await new Promise((resolve) => window.setTimeout(resolve, 100));
  let writer: WritableStreamDefaultWriter<VideoFrame> | null = null;
  try {
    if (generatedTrack) writer = generatedTrack.writable.getWriter();
    const startedAt = performance.now();
    for (let frameIndex = 0; frameIndex < totalFrames; frameIndex += 1) {
      const targetTime = startedAt + frameIndex * frameDurationMs;
      const waitMs = targetTime - performance.now();
      if (waitMs > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, waitMs));
      }

      const settings = getFluxKnotSettings(state, frameIndex / totalFrames, true);
      context.setTransform(width / settings.width, 0, 0, height / settings.height, 0, 0);
      drawFluxKnot(context, settings);

      if (writer) {
        const frame = new VideoFrame(canvas, {
          duration: Math.round(frameDurationMs * 1000),
          timestamp: Math.round(frameIndex * frameDurationMs * 1000),
        });
        try {
          await writer.write(frame);
        } finally {
          frame.close();
        }
      } else {
        requestFrame!.call(videoTrack);
      }
      onProgress?.((frameIndex + 1) / totalFrames);
    }
    const remaining = startedAt + durationSeconds * 1000 - performance.now();
    if (remaining > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, remaining));
    }
  } finally {
    if (recorder.state !== "inactive") recorder.stop();
  }

  const blob = await recordingDone;
  await writer?.close().catch(() => undefined);
  videoTrack.stop();
  onProgress?.(1);
  return { blob, height, mimeType, width };
}
