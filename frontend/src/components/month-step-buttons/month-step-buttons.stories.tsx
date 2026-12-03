import preview from "#.storybook/preview";
import { expect, fn, userEvent, within } from "storybook/test";
import { MonthStepButtons } from "./month-step-buttons";

const meta = preview.meta({
  title: "Components/MonthStepButtons",
  component: MonthStepButtons,
  args: {
    month: "2026-10",
    latest: "2026-11",
    previousLabel: "Previous month",
    nextLabel: "Next month",
    onChange: fn(),
  },
});

export const Default = meta.story({
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Previous month" }));
    await expect(args.onChange).toHaveBeenCalledWith("2026-09");
    await userEvent.click(canvas.getByRole("button", { name: "Next month" }));
    await expect(args.onChange).toHaveBeenCalledWith("2026-11");
  },
});

export const AtTheLatestMonth = meta.story({
  args: { month: "2026-11" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Next month" })).toBeDisabled();
  },
});

export const AtTheEarliestMonth = meta.story({
  args: { month: "2026-10", earliest: "2026-10" },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("button", { name: "Previous month" }),
    ).toBeDisabled();
  },
});

export const WithTheMonthBetween = meta.story({
  args: {
    children: <span className="min-w-32 text-center text-sm font-medium">October 2026</span>,
  },
});
