import preview from "#.storybook/preview";
import { expect, fn, userEvent } from "storybook/test";
import { Rows } from "@/components/ui/rows/rows";
import { nameById } from "@/lib/options";
import {
  accountFundedGoal,
  accounts,
  completedGoal,
  familyHousehold,
  goalWithTargetDate,
  openEndedGoal,
  sharedFundedGoal,
  unavailableFundedGoal,
} from "@/storybook/fixtures";
import { GoalRow } from "./goal-row";

const meta = preview.meta({
  title: "Features/Goals/GoalRow",
  component: GoalRow,
  args: {
    goal: goalWithTargetDate,
    accountNames: nameById(accounts),
    onEdit: fn(),
    onDelete: fn(),
    deletePending: false,
    deleteDisabled: false,
  },
  decorators: [
    function withList(Story) {
      return (
        <Rows className="w-[min(48rem,calc(100vw-3rem))]">
          <Story />
        </Rows>
      );
    },
  ],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/1,324\.50 left/u)).toBeVisible();
    await expect(canvas.getByText(/estimated .* a month/iu)).toBeVisible();
  },
});

export const OpenEndedLongName = meta.story({ args: { goal: openEndedGoal } });

export const Completed = meta.story({
  args: { goal: completedGoal },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/ left$/u)).toBeNull();
  },
});

export const OverAchieved = meta.story({
  args: {
    goal: {
      ...completedGoal,
      currentAmount: "1250.00",
      progressAmount: "1250.00",
    },
  },
});

export const NotStarted = meta.story({
  args: {
    goal: {
      ...goalWithTargetDate,
      currentAmount: "0.00",
      progressAmount: "0.00",
    },
  },
});

export const FundedFromAccount = meta.story({
  args: { goal: accountFundedGoal },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/from taupomoji sąskaita/i)).toBeVisible();
  },
});

export const FundedFromAShareOfAnAccount = meta.story({
  args: { goal: sharedFundedGoal },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/40%/u)).toBeVisible();
  },
});

export const ProgressUnavailable = meta.story({
  args: { goal: unavailableFundedGoal },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/progress unavailable|pažanga nepasiekiama/i)).toBeVisible();
    await expect(canvas.queryByRole("meter")).toBeNull();
  },
});

export const DeletePending = meta.story({
  args: { deletePending: true, deleteDisabled: true },
});

export const DeleteDisabled = meta.story({ args: { deleteDisabled: true } });

export const EditRequested = meta.story({
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^(edit|redaguoti):/i }));
    await expect(args.onEdit).toHaveBeenCalledOnce();
  },
});

export const SharedWithHousehold = meta.story({
  args: {
    goal: {
      ...goalWithTargetDate,
      scope: "shared",
      householdId: familyHousehold.id,
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Shared · Kazlauskų šeima")).toBeVisible();
  },
});

export const HugeAmountsLongName = meta.story({
  args: {
    goal: {
      ...goalWithTargetDate,
      name: "Sodyba prie Platelių ežero su pirtimi, prieplauka ir sodu vaikams bei anūkams vasaroti",
      targetAmount: "1234567890.12",
      currentAmount: "987654321.09",
      progressAmount: "987654321.09",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("€987,654,321.09")).toHaveClass("whitespace-nowrap");
    await expect(canvas.getByText("of €1,234,567,890.12")).toHaveClass("whitespace-nowrap");
  },
});
