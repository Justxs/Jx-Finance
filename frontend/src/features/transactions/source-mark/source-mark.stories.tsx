import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { SourceMark } from "./source-mark";

const meta = preview.meta({
  title: "Features/Transactions/SourceMark",
  component: SourceMark,
  parameters: { layout: "padded" },
  args: { transaction: { source: "api" } },
});

export const AddedThroughTheApi = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Added through the API")).toBeVisible();
  },
});

export const Lithuanian = meta.story({
  globals: { locale: "lt" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Pridėta per API")).toBeVisible();
  },
});

export const HandEntered = meta.story({
  args: { transaction: { source: "manual" } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Added through the API")).toBeNull();
  },
});

export const Imported = meta.story({
  args: { transaction: { source: "imported" } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Added through the API")).toBeNull();
  },
});
