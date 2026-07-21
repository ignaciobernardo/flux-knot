import { expect, test } from "@playwright/test";

const productSelector = '[data-testid="flux-knot-canvas"]';

test("browser: Flux Knot opens as a product Toolcraft shell", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator('[data-slot="toolcraft-runtime-app"]')).toBeVisible();
  await expect(page.getByRole("application", { name: "Canvas viewport" })).toBeVisible();
  await expect(page.locator(productSelector)).toBeVisible();
  await expect(page.getByText("Flow", { exact: true })).toBeVisible();
  await expect(page.getByText("Accelerator", { exact: true })).toBeVisible();
  await expect(page.getByText("Strands", { exact: true })).toBeVisible();
  await expect(page.getByText("Particles", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Play playback|Pause playback/ })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Export PNG" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export Video" })).toBeVisible();
});

test("browser: Flux Knot canvas preserves native output dimensions", async ({ page }) => {
  await page.goto("/");

  const outputWidth = 1920;
  const outputHeight = 1080;
  const preview = page.locator(productSelector);
  const editableCanvas = page.locator("[data-toolcraft-editable-canvas]");
  await expect(preview).toBeVisible();

  const { previewHeight, previewWidth, canvasHeight, canvasWidth } = await preview.evaluate(
    (canvasElement, editable) => {
      const container = editable as HTMLElement;
      return {
        canvasHeight: container.clientHeight,
        canvasWidth: container.clientWidth,
        previewHeight: canvasElement.clientHeight,
        previewWidth: canvasElement.clientWidth,
      };
    },
    await editableCanvas.elementHandle(),
  );

  expect(previewWidth).toBe(outputWidth);
  expect(previewHeight).toBe(outputHeight);
  expect(canvasWidth).toBe(outputWidth);
  expect(canvasHeight).toBe(outputHeight);
  await expect(preview).toHaveAttribute("data-flux-knot-output-width", String(outputWidth));
  await expect(preview).toHaveAttribute("data-flux-knot-output-height", String(outputHeight));
});
