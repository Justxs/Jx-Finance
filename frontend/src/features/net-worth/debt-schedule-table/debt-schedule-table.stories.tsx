import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import {
  mortgageSchedule,
  mortgageScheduleWithExtra,
  zeroRateSchedule,
} from "@/storybook/fixtures";
import { DebtScheduleTable } from "./debt-schedule-table";

const meta = preview.meta({
  title: "Features/NetWorth/DebtScheduleTable",
  component: DebtScheduleTable,
  args: {
    plan: mortgageSchedule.plan,
    asOf: mortgageSchedule.asOf,
    currency: "eur",
  },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();

export const WithOverpayments = meta.story({
  args: { plan: mortgageScheduleWithExtra.withExtra ?? mortgageSchedule.plan },
});

export const ZeroRate = meta.story({
  args: { plan: zeroRateSchedule.plan, asOf: zeroRateSchedule.asOf },
});

export const NotStartedYet = meta.story({
  args: { asOf: "2020-01-01" },
});

export const PagingForward = meta.story({
  play: async ({ canvas }) => {
    const range = /^\d+–\d+ of \d+$/u;
    const before = canvas.getByText(range).textContent;
    const page = Number(canvas.getByRole<HTMLInputElement>("textbox", { name: "Page" }).value);
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(canvas.getByText(range).textContent).not.toBe(before);
    await expect(canvas.getByRole("textbox", { name: "Page" })).toHaveValue(String(page + 1));
    await expect(canvas.getAllByRole("row")).toHaveLength(13);
  },
});
