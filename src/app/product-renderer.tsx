"use client";

import * as React from "react";

import {
  getToolcraftTimelineLoopProgress,
  shouldIncludeToolcraftPreviewBackground,
} from "@/toolcraft/runtime";
import { useToolcraft } from "@/toolcraft/runtime/react";

import { drawFluxKnot, getFluxKnotSettings } from "./flux-knot";

export function FluxKnotCanvas(): React.JSX.Element {
  const { state } = useToolcraft();
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const frameRef = React.useRef<number | null>(null);
  const isInteractingRef = React.useRef(false);
  const frozenSettingsRef = React.useRef<ReturnType<typeof getFluxKnotSettings> | null>(null);
  const zoomReleaseTimerRef = React.useRef<number | null>(null);

  const includeBackground = shouldIncludeToolcraftPreviewBackground({ state });
  const progress = getToolcraftTimelineLoopProgress(state.timeline);
  const settings = React.useMemo(
    () => getFluxKnotSettings(state, progress, includeBackground),
    [includeBackground, progress, state.canvas.size.height, state.canvas.size.width, state.values],
  );
  const renderScale = Math.max(1, Number(state.values["canvas.renderScale"] ?? 2));
  const renderSignature = React.useMemo(
    () =>
      [
        settings.accelBoost,
        settings.accelRange,
        settings.background,
        settings.bend,
        settings.blend,
        settings.cometCount,
        settings.cometGlow,
        settings.cometSize,
        settings.cycles,
        settings.includeBackground,
        settings.knotX,
        settings.knotY,
        settings.palette.join(","),
        settings.reach,
        settings.seed,
        settings.spin,
        settings.spreadIn,
        settings.spreadOut,
        settings.strandCount,
        settings.strandOpacity,
        settings.strandWidth,
        settings.tilt,
        settings.trail,
        settings.turbulence,
        settings.waist,
      ].join("|"),
    [settings],
  );

  const settingsRef = React.useRef(settings);
  settingsRef.current = settings;

  // Keyed on the render signature, not the settings object, so export-only settings
  // changes invalidate the export composite without repainting the preview.
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const settings = settingsRef.current;

    // Viewport gestures must not queue renderer work; the last frame stays on screen.
    if (isInteractingRef.current) {
      frozenSettingsRef.current = settings;
      return;
    }

    // Rapid control drags and timeline ticks coalesce into one frame of real work.
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      if (isInteractingRef.current) return;
      const settings = settingsRef.current;

      const devicePixelRatio =
        typeof window !== "undefined" && Number.isFinite(window.devicePixelRatio)
          ? Math.max(1, window.devicePixelRatio)
          : 1;
      const pixelRatio = devicePixelRatio * renderScale;
      const width = Math.max(1, Math.round(settings.width * pixelRatio));
      const height = Math.max(1, Math.round(settings.height * pixelRatio));

      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;

      const context = canvas.getContext("2d");
      if (!context) return;

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      drawFluxKnot(context, settings);
      frozenSettingsRef.current = settings;
    });

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [progress, renderScale, renderSignature]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const viewport = canvas?.closest<HTMLElement>('[data-slot="toolcraft-runtime-canvas"]');
    if (!viewport) return;

    const beginInteraction = () => {
      isInteractingRef.current = true;
    };
    const endInteraction = () => {
      isInteractingRef.current = false;
    };

    viewport.addEventListener("pointerdown", beginInteraction);
    viewport.addEventListener("pointercancel", endInteraction);
    viewport.addEventListener("pointerup", endInteraction);
    return () => {
      viewport.removeEventListener("pointerdown", beginInteraction);
      viewport.removeEventListener("pointercancel", endInteraction);
      viewport.removeEventListener("pointerup", endInteraction);
    };
  }, []);

  React.useEffect(() => {
    const isZoomButton = (event: PointerEvent): boolean => {
      const target = event.target;
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest<HTMLButtonElement>("button")?.getAttribute("aria-label")?.startsWith("Zoom "),
      );
    };
    const beginZoomInteraction = (event: PointerEvent) => {
      if (!isZoomButton(event)) return;
      if (zoomReleaseTimerRef.current !== null) {
        window.clearTimeout(zoomReleaseTimerRef.current);
      }
      isInteractingRef.current = true;
    };
    const endZoomInteraction = (event: PointerEvent) => {
      if (!isZoomButton(event)) return;
      zoomReleaseTimerRef.current = window.setTimeout(() => {
        isInteractingRef.current = false;
        zoomReleaseTimerRef.current = null;
      }, 80);
    };

    document.addEventListener("pointerdown", beginZoomInteraction, true);
    document.addEventListener("pointerup", endZoomInteraction, true);
    return () => {
      document.removeEventListener("pointerdown", beginZoomInteraction, true);
      document.removeEventListener("pointerup", endZoomInteraction, true);
      if (zoomReleaseTimerRef.current !== null) {
        window.clearTimeout(zoomReleaseTimerRef.current);
      }
    };
  }, []);

  return (
    <canvas
      aria-label="Procedural flux knot accelerator"
      className="block size-full"
      data-flux-knot-comet-count={settings.cometCount}
      data-flux-knot-frame={progress.toFixed(4)}
      data-flux-knot-output-height={settings.height}
      data-flux-knot-output-width={settings.width}
      data-flux-knot-signature={renderSignature}
      data-flux-knot-strand-count={settings.strandCount}
      data-testid="flux-knot-canvas"
      data-toolcraft-product-output="flux-knot"
      ref={canvasRef}
      role="img"
      style={{ height: "100%", width: "100%" }}
    />
  );
}
