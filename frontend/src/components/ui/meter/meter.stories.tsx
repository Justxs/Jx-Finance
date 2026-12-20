import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import type { Canvas } from "@/storybook/interactions";
import { Meter } from "./meter";

const meta = preview.meta({
  title: "UI/Meter",
  component: Meter,
  args: { value: 68.75, max: 120, label: "Transportas" },
  decorators: [withWidth("card")],
});

function fill(canvas: Canvas) {
  const element = canvas.getByRole("meter").querySelector("[data-slot=meter-fill]");
  if (!(element instanceof HTMLElement)) {
    throw new TypeError("expected the meter fill");
  }
  return element;
}

async function expectFill(canvas: Canvas, width: string) {
  await expect(fill(canvas).style.getPropertyValue("--meter-fill")).toBe(width);
}

export const Primary = meta.story({
  play: async ({ canvas, args }) => {
    const meter = canvas.getByRole("meter", { name: "Transportas" });
    await expect(meter).toHaveAttribute("aria-valuemin", "0");
    await expect(meter).toHaveAttribute("aria-valuemax", "120");
    await expect(meter).toHaveAttribute("aria-valuenow", "68.75");
    await expectFill(canvas, `${(args.value / args.max) * 100}%`);
  },
});

export const Positive = meta.story({
  args: { tone: "positive", value: 1875.5, max: 3200 },
});

export const OverLimit = meta.story({
  args: { tone: "negative", value: 204.11, max: 150 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("meter")).toHaveAttribute("aria-valuenow", "150");
    await expectFill(canvas, "100%");
    await expect(fill(canvas)).toHaveClass("bg-destructive");
  },
});

export const Empty = meta.story({
  args: { value: 0 },
  play: async ({ canvas }) => {
    await expectFill(canvas, "0%");
  },
});

export const NegativeValue = meta.story({
  args: { value: -5 },
  play: async ({ canvas }) => {
    await expectFill(canvas, "0%");
  },
});

export const ZeroMax = meta.story({
  args: { value: 10, max: 0 },
  play: async ({ canvas }) => {
    await expectFill(canvas, "0%");
  },
});

export const Decorative = meta.story({
  args: { label: undefined },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByRole("meter")).toBeNull();
    await expect(canvasElement.querySelector("[aria-hidden]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  },
});
