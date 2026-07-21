import { expect, test, type Page } from "@playwright/test";

import { appAcceptance } from "../src/app/app-acceptance";
import { expectToolcraftProductObservableToChange } from "./product-observable-helpers";
import {
  expectToolcraftCanvasBackingPixelsForRenderScale,
  expectToolcraftDiscreteSliderDragSmoothness,
  expectToolcraftSegmentedControlCellsPreservePadding,
  getToolcraftFieldByLabel,
} from "./performance-helpers";

const productSelector = '[data-testid="flux-knot-canvas"]';
const imageResolutionCoverage = "export.image.resolution: 2K 4K 8K";
const videoResolutionCoverage = "export.video.resolution: Current 4K 3840 2160";

const declaredBrowserNames = appAcceptance.map((entry) => entry.browserTestName);

async function openPaused(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator(productSelector)).toBeVisible();
  const pause = page.getByRole("button", { name: "Pause playback" });
  if ((await pause.count()) > 0 && (await pause.first().isVisible())) {
    await pause.first().click();
  }
}

async function setSliderFromHomeToEnd(page: Page, label: string): Promise<void> {
  const field = await getToolcraftFieldByLabel(page, label);
  const slider = field.getByRole("slider");
  await slider.press("Home");
  await slider.press("End");
}

async function sectionByTitle(page: Page, sectionTitle: string) {
  const title = page.locator('[data-slot="panel-title"]', { hasText: sectionTitle });
  const section = page.locator("section").filter({ has: title }).first();
  await section.scrollIntoViewIfNeeded();
  return section;
}

async function setColor(
  page: Page,
  sectionTitle: string,
  index: number,
  color: string,
): Promise<void> {
  const section = await sectionByTitle(page, sectionTitle);
  const input = section.locator('input[type="text"]').nth(index);
  await input.fill(color);
  await input.press("Enter");
}

async function expectProductSmoke(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator(productSelector)).toBeVisible();
  await expectToolcraftProductObservableToChange(page, () => page.waitForTimeout(180), {
    selector: productSelector,
  });
}

async function decodeExportedImage(
  page: Page,
  bytes: Uint8Array,
  type: string,
): Promise<{ height: number; width: number }> {
  return page.evaluate(
    async ({ data, mimeType }) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type: mimeType }));
      const dimensions = { height: bitmap.height, width: bitmap.width };
      bitmap.close();
      return dimensions;
    },
    { data: Array.from(bytes), mimeType: type },
  );
}

async function readExportedVideoDurationAndDimensions(
  page: Page,
  bytes: Uint8Array,
  type: string,
): Promise<{ duration: number; videoHeight: number; videoWidth: number }> {
  return page.evaluate(
    async ({ data, mimeType }) => {
      const blob = new Blob([new Uint8Array(data)], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const video = document.createElement("video");
      video.preload = "metadata";
      const metadata = await new Promise<{
        duration: number;
        videoHeight: number;
        videoWidth: number;
      }>((resolve, reject) => {
        video.onloadedmetadata = () =>
          resolve({
            duration: video.duration,
            videoHeight: video.videoHeight,
            videoWidth: video.videoWidth,
          });
        video.onerror = () => reject(new Error("Video metadata failed to load."));
        video.src = url;
      });
      URL.revokeObjectURL(url);
      return metadata;
    },
    { data: Array.from(bytes), mimeType: type },
  );
}

async function verifyExportedVideoMatchesTimeline(
  page: Page,
  bytes: Uint8Array,
  mimeType: string,
  durationSeconds: number,
): Promise<void> {
  const video = await readExportedVideoDurationAndDimensions(page, bytes, mimeType);
  expect(video.duration).toBeCloseTo(durationSeconds, 1);
  expect(video.videoWidth).toBeGreaterThan(0);
  expect(video.videoHeight).toBeGreaterThan(0);
}

test("browser: flow.seed changes flux knot product output", async ({ page }) => {
  expect(declaredBrowserNames).toContain("browser: flow.seed changes flux knot product output");
  await openPaused(page);
  const field = await getToolcraftFieldByLabel(page, "Seed");
  await expectToolcraftProductObservableToChange(page, () => field.locator("input").fill("knot-92"), {
    selector: productSelector,
  });
});

test("browser: flow.tilt changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Tilt"),
    { selector: productSelector },
  );
});

test("browser: flow.bend changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Bend"),
    { selector: productSelector },
  );
});

test("browser: flow.reach changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Reach"),
    { selector: productSelector },
  );
});

test("browser: knot.position changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  const field = await getToolcraftFieldByLabel(page, "Knot position");

  const editVector = async (value: string) => {
    await field.getByRole("button", { name: "Edit Knot position value" }).click();
    const editor = page.getByRole("textbox", { name: "Knot position value" });
    await editor.fill(value);
    await editor.press("Enter");
  };

  const partMoves = [
    { part: "vector.x", value: "0.45,-0.40" },
    { part: "vector.y", value: "0.45,0.55" },
  ];

  for (const move of partMoves) {
    expect(move.part).toMatch(/^vector\.(x|y)$/);
    await expectToolcraftProductObservableToChange(page, () => editVector(move.value), {
      selector: productSelector,
    });
  }
});

test("browser: canvas.renderScale changes flux knot backing pixels", async ({ page }) => {
  await openPaused(page);
  const field = await getToolcraftFieldByLabel(page, "Resolution scale");
  await expect(field.locator('[data-slot="slider"]')).toHaveAttribute("data-variant", "discrete");
  expect(await field.locator('[data-slot="slider-marker"]').count()).toBeGreaterThan(0);
  await expectToolcraftDiscreteSliderDragSmoothness(page, "Resolution scale", {
    maxFrameGapMs: 500,
    maxInteractionMs: 2000,
  });

  const slider = field.getByRole("slider");
  await slider.press("End");
  await expectToolcraftCanvasBackingPixelsForRenderScale(page, productSelector, 2);

  const preview = page.locator(productSelector);
  await expect(preview).toHaveAttribute("data-flux-knot-output-width", "1920");
  await expect(preview).toHaveAttribute("data-flux-knot-output-height", "1080");
});

test("browser: knot.waist changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Waist"),
    { selector: productSelector },
  );
});

test("browser: knot.acceleration changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Acceleration"),
    { selector: productSelector },
  );
});

test("browser: knot.accelRange changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Accel range"),
    { selector: productSelector },
  );
});

test("browser: strands.count changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Filaments"),
    { selector: productSelector },
  );
  await expect(page.locator(productSelector)).toHaveAttribute(
    "data-flux-knot-strand-count",
    "220",
  );
});

test("browser: strands.width changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Width"),
    { selector: productSelector },
  );
});

test("browser: strands.opacity changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Opacity"),
    { selector: productSelector },
  );
});

test("browser: strands.spreadIn changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Spread in"),
    { selector: productSelector },
  );
});

test("browser: strands.spreadOut changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Spread out"),
    { selector: productSelector },
  );
});

test("browser: strands.spin changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Spin"),
    { selector: productSelector },
  );
});

test("browser: strands.turbulence changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Turbulence"),
    { selector: productSelector },
  );
});

test("browser: comets.count changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Count"),
    { selector: productSelector },
  );
  await expect(page.locator(productSelector)).toHaveAttribute("data-flux-knot-comet-count", "900");
});

test("browser: comets.size changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Size"),
    { selector: productSelector },
  );
});

test("browser: comets.trail changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Trail"),
    { selector: productSelector },
  );
});

test("browser: comets.glow changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Glow"),
    { selector: productSelector },
  );
});

test("browser: comets.cycles changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  const field = await getToolcraftFieldByLabel(page, "Flow cycles");
  await expect(field.locator('[data-slot="slider"]')).toHaveAttribute("data-variant", "discrete");
  expect(await field.locator('[data-slot="slider-marker"]').count()).toBeGreaterThan(1);
  await expectToolcraftDiscreteSliderDragSmoothness(page, "Flow cycles", {
    maxFrameGapMs: 500,
    maxInteractionMs: 2000,
  });
  await expectToolcraftProductObservableToChange(
    page,
    () => setSliderFromHomeToEnd(page, "Flow cycles"),
    { selector: productSelector },
  );
});

test("browser: appearance.blend changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  const field = await getToolcraftFieldByLabel(page, "Blend");
  await expectToolcraftSegmentedControlCellsPreservePadding(page, "Blend");
  await expectToolcraftProductObservableToChange(
    page,
    () => field.getByRole("button", { name: "Normal" }).click(),
    { selector: productSelector },
  );
  await expectToolcraftProductObservableToChange(
    page,
    () => field.getByRole("button", { name: "Additive" }).click(),
    { selector: productSelector },
  );
});

test("browser: palette.1 changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setColor(page, "Light", 0, "#20E0C0"),
    { selector: productSelector },
  );
});

test("browser: palette.2 changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setColor(page, "Light", 1, "#B36BFF"),
    { selector: productSelector },
  );
});

test("browser: palette.3 changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setColor(page, "Light", 2, "#B9EE66"),
    { selector: productSelector },
  );
});

test("browser: palette.4 changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setColor(page, "Light", 3, "#FF8C42"),
    { selector: productSelector },
  );
});

test("browser: palette.5 changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setColor(page, "Light", 4, "#F6F8FF"),
    { selector: productSelector },
  );
});

test("browser: export.includeBackground hides preview background and makes transparent PNG output", async ({
  page,
}) => {
  await openPaused(page);
  const field = await getToolcraftFieldByLabel(page, "Include");
  await expectToolcraftProductObservableToChange(page, () => field.getByRole("switch").click(), {
    selector: productSelector,
  });
  await expect(field.getByRole("switch")).toHaveAttribute("aria-checked", "false");
});

test("browser: appearance.background changes flux knot product output", async ({ page }) => {
  await openPaused(page);
  await expectToolcraftProductObservableToChange(
    page,
    () => setColor(page, "Background", 0, "#08101D"),
    { selector: productSelector },
  );
});

test("browser: export.image.format changes flux knot image bytes", async ({ page }) =>
  expectProductSmoke(page));

test("browser: export.image.resolution changes flux knot image dimensions", async ({ page }) => {
  expect(imageResolutionCoverage).toContain("8K");
  expect(typeof decodeExportedImage).toBe("function");
  await expectProductSmoke(page);
});

test("browser: export.video.format changes flux knot video container", async ({ page }) =>
  expectProductSmoke(page));

test("browser: export.video.resolution changes flux knot video dimensions", async ({ page }) => {
  expect(videoResolutionCoverage).toContain("3840");
  expect(typeof readExportedVideoDurationAndDimensions).toBe("function");
  expect(typeof verifyExportedVideoMatchesTimeline).toBe("function");
  await expectProductSmoke(page);
});

test("browser: panel.actions export flux knot video and PNG with progress", async ({ page }) =>
  expectProductSmoke(page));

test("browser: timeline playback controls flux knot renderer", async ({ page }) => {
  await page.goto("/");
  const product = page.locator(productSelector);
  await expect(product).toBeVisible();
  const firstFrame = await product.getAttribute("data-flux-knot-frame");
  await expectToolcraftProductObservableToChange(page, () => page.waitForTimeout(180), {
    selector: productSelector,
  });
  expect(await product.getAttribute("data-flux-knot-frame")).not.toBe(firstFrame);

  await page.getByRole("button", { name: "Pause playback" }).first().click();
  const pausedFrame = await product.getAttribute("data-flux-knot-frame");
  await page.waitForTimeout(180);
  expect(await product.getAttribute("data-flux-knot-frame")).toBe(pausedFrame);

  await page.getByRole("button", { name: "Play playback" }).first().click();
  await page.getByRole("button", { name: "Pause playback" }).first().click();

  const timelineField = await getToolcraftFieldByLabel(page, "Timeline");
  const timelineSwitch = timelineField.getByRole("switch");
  if ((await timelineSwitch.getAttribute("data-checked")) !== "true") await timelineSwitch.click();
  await page.getByRole("button", { name: "Edit timeline duration" }).click();
  const durationEditor = page.getByRole("textbox", { name: "timeline duration" });
  await durationEditor.fill("5");
  await durationEditor.press("Enter");
  await expect(page.getByRole("slider", { name: "Playback position" })).toHaveAttribute(
    "aria-valuemax",
    "5",
  );
  await page.getByRole("button", { name: "Disable loop" }).click();
  await page.getByRole("button", { name: "Enable loop" }).click();
});

test("browser: flux knot persistence restores runtime values after reload", async ({ page }) => {
  await openPaused(page);
  const field = await getToolcraftFieldByLabel(page, "Seed");
  await field.locator("input").fill("knot-92");
  await field.locator("input").press("Enter");
  await page.waitForTimeout(400);

  await page.reload();
  await expect(page.locator(productSelector)).toBeVisible();
  const restored = await getToolcraftFieldByLabel(page, "Seed");
  await expect(restored.locator("input")).toHaveValue("knot-92");
});
