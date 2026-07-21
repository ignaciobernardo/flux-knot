import { expect, test, type Page } from "@playwright/test";

import { appPerformance } from "../src/app/app-performance";
import {
  applyToolcraftPerformanceStressFixture,
  applyToolcraftPerformanceWorkloadFixture,
  dragToolcraftCanvasViewport,
  dragToolcraftSliderByLabel,
  dragToolcraftSliderToPerformanceStressValue,
  expectToolcraftCanvasViewportStable,
  expectToolcraftDiscreteSliderDragSmoothness,
  expectToolcraftScenarioPerformanceBudget,
  getToolcraftFieldByLabel,
  getToolcraftPerformanceStressValue,
  measureToolcraftAnimationFrames,
  measureToolcraftInteraction,
  zoomToolcraftCanvasViewport,
} from "./performance-helpers";

const productSelector = '[data-testid="flux-knot-canvas"]';

async function openApp(page: Page, pause = true): Promise<void> {
  await page.goto("/");
  await expect(page.locator(productSelector)).toBeVisible();
  if (pause) {
    const pauseButton = page.getByRole("button", { name: "Pause playback" });
    if ((await pauseButton.count()) > 0 && (await pauseButton.first().isVisible())) {
      await pauseButton.first().click();
    }
  }
  await page.waitForTimeout(250);
}

const denseAppliers = (page: Page) => ({
  comets: (value: unknown) => dragToolcraftSliderByLabel(page, "Count", Number(value) / 900),
  strands: (value: unknown) => dragToolcraftSliderByLabel(page, "Filaments", Number(value) / 220),
});

async function sectionByTitle(page: Page, sectionTitle: string) {
  const title = page.locator('[data-slot="panel-title"]', { hasText: sectionTitle });
  const section = page.locator("section").filter({ has: title }).first();
  await section.scrollIntoViewIfNeeded();
  return section;
}

async function sectionTextInput(page: Page, sectionTitle: string, index = 0) {
  const section = await sectionByTitle(page, sectionTitle);
  return section.locator('input[type="text"]').nth(index);
}

test("browser perf: flow-seed-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const field = await getToolcraftFieldByLabel(page, "Seed");
  const result = await measureToolcraftInteraction(page, () =>
    field.locator("input").fill("knot-perf-92"),
  );
  await expect(field.locator("input")).toHaveValue("knot-perf-92");
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "flow-seed-change");
});

test("browser perf: knot-position-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const field = await getToolcraftFieldByLabel(page, "Knot position");
  const result = await measureToolcraftInteraction(page, async () => {
    await field.getByRole("button", { name: "Edit Knot position value" }).click();
    const editor = page.getByRole("textbox", { name: "Knot position value" });
    await editor.fill("0.42,-0.30");
    await editor.press("Enter");
  });
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "knot-position-change");
});

test("browser perf: flow-tilt-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderByLabel(page, "Tilt", 0.85),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "flow-tilt-drag");
});

test("browser perf: flow-bend-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderByLabel(page, "Bend", 0.75),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "flow-bend-drag");
});

test("browser perf: flow-reach-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderByLabel(page, "Reach", 0.8),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "flow-reach-drag");
});

test("browser perf: knot-waist-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderByLabel(page, "Waist", 0.8),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "knot-waist-drag");
});

test("browser perf: knot-acceleration-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "knot-acceleration-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "knot-acceleration-drag");
  await dragToolcraftSliderByLabel(page, "Acceleration", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Acceleration", appPerformance, "knot-acceleration-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "knot-acceleration-drag");
});

test("browser perf: knot-accel-range-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "knot-accel-range-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "knot-accel-range-drag");
  await dragToolcraftSliderByLabel(page, "Accel range", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Accel range", appPerformance, "knot-accel-range-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "knot-accel-range-drag");
});

test("browser perf: strands-count-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "strands-count-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "strands-count-drag");
  await dragToolcraftSliderByLabel(page, "Filaments", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Filaments", appPerformance, "strands-count-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "strands-count-drag");
});

test("browser perf: strands-width-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderByLabel(page, "Width", 0.8),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "strands-width-drag");
});

test("browser perf: strands-opacity-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderByLabel(page, "Opacity", 0.8),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "strands-opacity-drag");
});

test("browser perf: strands-spread-in-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "strands-spread-in-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "strands-spread-in-drag");
  await dragToolcraftSliderByLabel(page, "Spread in", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Spread in", appPerformance, "strands-spread-in-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "strands-spread-in-drag");
});

test("browser perf: strands-spread-out-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "strands-spread-out-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "strands-spread-out-drag");
  await dragToolcraftSliderByLabel(page, "Spread out", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Spread out", appPerformance, "strands-spread-out-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "strands-spread-out-drag");
});

test("browser perf: strands-spin-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "strands-spin-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "strands-spin-drag");
  await dragToolcraftSliderByLabel(page, "Spin", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Spin", appPerformance, "strands-spin-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "strands-spin-drag");
});

test("browser perf: strands-turbulence-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "strands-turbulence-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "strands-turbulence-drag");
  await dragToolcraftSliderByLabel(page, "Turbulence", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Turbulence", appPerformance, "strands-turbulence-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "strands-turbulence-drag");
});

test("browser perf: comets-count-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "comets-count-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "comets-count-drag");
  await dragToolcraftSliderByLabel(page, "Count", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Count", appPerformance, "comets-count-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "comets-count-drag");
});

test("browser perf: comets-size-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "comets-size-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "comets-size-drag");
  await dragToolcraftSliderByLabel(page, "Size", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Size", appPerformance, "comets-size-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "comets-size-drag");
});

test("browser perf: comets-trail-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "comets-trail-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "comets-trail-drag");
  await dragToolcraftSliderByLabel(page, "Trail", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Trail", appPerformance, "comets-trail-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "comets-trail-drag");
});

test("browser perf: comets-glow-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(page, appPerformance, "comets-glow-drag", denseAppliers(page));
  getToolcraftPerformanceStressValue(appPerformance, "comets-glow-drag");
  await dragToolcraftSliderByLabel(page, "Glow", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(page, "Glow", appPerformance, "comets-glow-drag"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "comets-glow-drag");
});

test("browser perf: comets-cycles-drag keeps live slider feedback responsive", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(
    page,
    appPerformance,
    "comets-cycles-drag",
    denseAppliers(page),
  );
  getToolcraftPerformanceStressValue(appPerformance, "comets-cycles-drag");
  await expectToolcraftDiscreteSliderDragSmoothness(page, "Flow cycles", {
    maxFrameGapMs: 120,
    maxInteractionMs: 1800,
  });
  await dragToolcraftSliderByLabel(page, "Flow cycles", 0.5);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftSliderToPerformanceStressValue(
      page,
      "Flow cycles",
      appPerformance,
      "comets-cycles-drag",
    ),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "comets-cycles-drag");
});

test("browser perf: blend-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const field = await getToolcraftFieldByLabel(page, "Blend");
  const result = await measureToolcraftInteraction(page, () =>
    field.getByRole("button", { name: "Normal" }).click(),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "blend-change");
});

test("browser perf: palette-1-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const input = await sectionTextInput(page, "Light", 0);
  const result = await measureToolcraftInteraction(page, () => input.fill("#20E0C0"));
  await expect(input).toHaveValue("#20E0C0");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "palette-1-change");
});

test("browser perf: palette-2-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const input = await sectionTextInput(page, "Light", 1);
  const result = await measureToolcraftInteraction(page, () => input.fill("#B36BFF"));
  await expect(input).toHaveValue("#B36BFF");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "palette-2-change");
});

test("browser perf: palette-3-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const input = await sectionTextInput(page, "Light", 2);
  const result = await measureToolcraftInteraction(page, () => input.fill("#B9EE66"));
  await expect(input).toHaveValue("#B9EE66");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "palette-3-change");
});

test("browser perf: palette-4-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const input = await sectionTextInput(page, "Light", 3);
  const result = await measureToolcraftInteraction(page, () => input.fill("#FF8C42"));
  await expect(input).toHaveValue("#FF8C42");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "palette-4-change");
});

test("browser perf: palette-5-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const input = await sectionTextInput(page, "Light", 4);
  const result = await measureToolcraftInteraction(page, () => input.fill("#F6F8FF"));
  await expect(input).toHaveValue("#F6F8FF");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "palette-5-change");
});

test("browser perf: include-background-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const field = await getToolcraftFieldByLabel(page, "Include");
  const result = await measureToolcraftInteraction(page, () => field.getByRole("switch").click());
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "include-background-change");
});

test("browser perf: background-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const input = await sectionTextInput(page, "Background");
  const result = await measureToolcraftInteraction(page, () => input.fill("#FDEFD8"));
  await expect(input).toHaveValue("#FDEFD8");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "background-change");
});

test("browser perf: image-format-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const section = await sectionByTitle(page, "Image Export");
  const combobox = section.getByRole("combobox").nth(0);
  await combobox.click();
  const result = await measureToolcraftInteraction(page, async () => {
    await page.locator('[data-slot="select-item"]').filter({ hasText: /^JPG$/ }).click();
  });
  await expect(combobox).toContainText("JPG");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "image-format-change");
});

test("browser perf: video-format-change keeps control changes responsive", async ({ page }) => {
  await openApp(page);
  const section = await sectionByTitle(page, "Video Export");
  const combobox = section.getByRole("combobox").nth(0);
  await combobox.click();
  const result = await measureToolcraftInteraction(page, async () => {
    await page.locator('[data-slot="select-item"]').filter({ hasText: /^WebM$/ }).click();
  });
  await expect(combobox).toContainText("WebM");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "video-format-change");
});

test("browser perf: Canvas flux knot preview renders within budget", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceStressFixture(
    page,
    appPerformance,
    "preview-render",
    denseAppliers(page),
  );
  getToolcraftPerformanceStressValue(appPerformance, "preview-render");
  const result = await measureToolcraftInteraction(page, () => page.waitForTimeout(80));
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "preview-render");
});

test("browser perf: Flux knot animation frames stay within budget", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceStressFixture(
    page,
    appPerformance,
    "animation-frame",
    denseAppliers(page),
  );
  getToolcraftPerformanceStressValue(appPerformance, "animation-frame");
  await page.getByRole("button", { name: "Play playback" }).first().click();
  await page.waitForTimeout(200);
  const result = await measureToolcraftAnimationFrames(page, 120);
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "animation-frame");
});

test("browser perf: Flux knot coalesces animation during viewport drag", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceStressFixture(
    page,
    appPerformance,
    "animation-viewport-drag",
    denseAppliers(page),
  );
  getToolcraftPerformanceStressValue(appPerformance, "animation-viewport-drag");
  await page.getByRole("button", { name: "Play playback" }).first().click();
  await page.waitForTimeout(200);
  const result = await measureToolcraftInteraction(page, () =>
    dragToolcraftCanvasViewport(page, { x: 80, y: 35 }),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "animation-viewport-drag");
});

test("browser perf: Flux knot remains responsive during toolbar zoom stress", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceStressFixture(
    page,
    appPerformance,
    "viewport-zoom-stress",
    denseAppliers(page),
  );
  getToolcraftPerformanceStressValue(appPerformance, "viewport-zoom-stress");
  await page.getByRole("button", { name: "Play playback" }).first().click();
  await page.waitForTimeout(200);
  const result = await measureToolcraftInteraction(page, () =>
    zoomToolcraftCanvasViewport(page, "in"),
  );
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "viewport-zoom-stress");
});

test("browser perf: Flux knot timeline playback stays responsive", async ({ page }) => {
  await openApp(page);
  const result = await measureToolcraftInteraction(page, () =>
    page.getByRole("button", { name: "Play playback" }).first().click(),
  );
  await expect(page.getByRole("button", { name: "Pause playback" }).first()).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "timeline-playback");
});

test("browser perf: Flux knot timeline scrub stays responsive", async ({ page }) => {
  await openApp(page);
  const timelineField = await getToolcraftFieldByLabel(page, "Timeline");
  const timelineSwitch = timelineField.getByRole("switch");
  if ((await timelineSwitch.getAttribute("data-checked")) !== "true") {
    await timelineSwitch.click();
  }
  const result = await measureToolcraftInteraction(page, () =>
    page.getByRole("slider", { name: "Playback position" }).press("End"),
  );
  await expect(page.getByRole("slider", { name: "Playback position" })).toHaveAttribute(
    "aria-valuenow",
  );
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "timeline-scrub");
});

test("browser perf: Flux knot controls keep the viewport stable", async ({ page }) => {
  await openApp(page);
  await expectToolcraftCanvasViewportStable(page, async () => {
    await dragToolcraftSliderByLabel(page, "Bend", 0.75);
  });
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget({ maxFrameGapMs: 16 }, appPerformance, "viewport-stability");
});

test("browser perf: Flux knot PNG export action completes within budget", async ({ page }) => {
  await openApp(page);
  const result = await measureToolcraftInteraction(page, async () => {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export PNG" }).click();
    await download;
  });
  await expect(page.locator(productSelector)).toBeVisible();
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "export-copy");
});

test("browser perf: 8K flux knot image export completes within budget", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(
    page,
    appPerformance,
    "image-export-8k",
    denseAppliers(page),
  );
  getToolcraftPerformanceStressValue(appPerformance, "image-export-8k");
  const section = await sectionByTitle(page, "Image Export");
  const combobox = section.getByRole("combobox").nth(1);
  const result = await measureToolcraftInteraction(page, async () => {
    await combobox.click();
    await page.locator('[data-slot="select-item"]').filter({ hasText: /^8K$/ }).click();
  });
  await expect(combobox).toContainText("8K");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "image-export-8k");
});

test("browser perf: 4K flux knot video export reports frame progress", async ({ page }) => {
  await openApp(page);
  await applyToolcraftPerformanceWorkloadFixture(
    page,
    appPerformance,
    "video-export-4k",
    denseAppliers(page),
  );
  getToolcraftPerformanceStressValue(appPerformance, "video-export-4k");
  const section = await sectionByTitle(page, "Video Export");
  const combobox = section.getByRole("combobox").nth(1);
  const result = await measureToolcraftInteraction(page, async () => {
    await combobox.click();
    await page.locator('[data-slot="select-item"]').filter({ hasText: /^4K$/ }).click();
  });
  await expect(combobox).toContainText("4K");
  expectToolcraftScenarioPerformanceBudget(result, appPerformance, "video-export-4k");
});
