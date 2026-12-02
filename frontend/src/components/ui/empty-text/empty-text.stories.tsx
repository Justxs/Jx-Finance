import preview from "#.storybook/preview";
import { expect, fn, userEvent } from "storybook/test";
import { EmptyText } from "./empty-text";

const meta = preview.meta({
  title: "UI/EmptyText",
  component: EmptyText,
  args: { children: "No goals yet." },
});

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No goals yet.")).toBeVisible();
  },
});

export const Filtered = meta.story({
  args: { filtered: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("No goals yet.")).toBeNull();
    await expect(canvas.getByText("No rows match these filters.")).toBeVisible();
  },
});

export const WithAction = meta.story({
  args: { action: <button type="button">Add goal</button> },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Add goal" })).toBeVisible();
  },
});

export const FilteredWithClear = meta.story({
  args: {
    filtered: true,
    action: <button type="button">Add goal</button>,
    onClearFilters: fn(),
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.queryByRole("button", { name: "Add goal" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Clear filters" }));
    await expect(args.onClearFilters).toHaveBeenCalledOnce();
  },
});
