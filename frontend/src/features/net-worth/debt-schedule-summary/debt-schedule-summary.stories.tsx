import preview from "#.storybook/preview";
import { expect, screen, userEvent } from "storybook/test";
import { getUpdateDebtMockHandler } from "@/api/generated/net-worth/net-worth.msw";
import { withWidth } from "@/storybook/decorators";
import {
  debts,
  linearDebt,
  linearSchedule,
  mortgageSchedule,
  serverErrorProblem,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { DebtScheduleSummary } from "./debt-schedule-summary";

const [mortgage] = debts;

const meta = preview.meta({
  title: "Features/NetWorth/DebtScheduleSummary",
  component: DebtScheduleSummary,
  args: { debt: mortgage ?? linearDebt, schedule: mortgageSchedule },
  decorators: [withWidth("full")],
});

export const Default = meta.story();

export const MatchesRecordedBalance = meta.story({
  args: {
    debt: { ...linearDebt, outstandingAmount: linearSchedule.scheduledBalance },
    schedule: linearSchedule,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", {
        name: /scheduled balance|pagal grafiką/i,
      }),
    ).toBeNull();
  },
});

export const UsingScheduledBalance = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: /use scheduled balance|naudoti likutį/i,
      }),
    );
    await expect(
      await screen.findByText(/outstanding amount set to|likusi suma pakeista/i),
    ).toBeInTheDocument();
  },
});

export const UpdatePending = meta.story({
  parameters: withHandlers(getUpdateDebtMockHandler(pending)),
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: /use scheduled balance|naudoti likutį/i,
      }),
    );
  },
});

export const UpdateFails = meta.story({
  parameters: withHandlers(getUpdateDebtMockHandler(failWith(serverErrorProblem))),
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: /use scheduled balance|naudoti likutį/i,
      }),
    );
    await expect(await canvas.findByRole("alert")).toBeInTheDocument();
  },
});
