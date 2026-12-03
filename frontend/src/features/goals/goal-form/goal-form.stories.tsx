import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import {
  getCreateGoalMockHandler,
  getUpdateGoalMockHandler,
} from "@/api/generated/goals/goals.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  goalStaleProblem,
  goalWithTargetDate,
  sharedFundedGoal,
  unavailableFundedGoal,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { chooseOption } from "@/storybook/interactions";
import { GoalForm } from "./goal-form";

const meta = preview.meta({
  title: "Features/Goals/GoalForm",
  component: GoalForm,
  args: { accounts, onClose: fn() },
  decorators: [withWidth("form")],
});

export const Default = meta.story();

export const Filled = meta.story({
  play: async ({ canvas }) => {
    const [name, target, current] = canvas.getAllByRole("textbox");
    await userEvent.type(name!, "Summer holiday in Madeira for the whole family");
    await userEvent.type(target!, "3200.00");
    await userEvent.type(current!, "1875.50");
  },
});

export const ValidationErrors = meta.story({
  play: async ({ canvas }) => {
    const [name, target, current] = canvas.getAllByRole("textbox");
    await userEvent.type(name!, "x");
    await userEvent.clear(name!);
    await userEvent.type(target!, "0");
    await userEvent.type(current!, "abc");
  },
});

export const FundedFromAccount = meta.story({
  play: async ({ canvas }) => {
    await chooseOption(
      canvas.getByRole("combobox", { name: /progress comes from|pažanga/i }),
      /an account balance|sąskaitos likučio/i,
    );

    await expect(
      await canvas.findByRole("combobox", {
        name: /funding account|finansuojanti/i,
      }),
    ).toBeVisible();
    await expect(canvas.queryByLabelText(/current amount|dabartinė suma/i)).toBeNull();
    await expect(canvas.getByLabelText(/share of the balance|likučio dalis/i)).toHaveValue(100);
  },
});

export const FundingAccountMissing = meta.story({
  play: async ({ canvas, args }) => {
    const [name, target] = canvas.getAllByRole("textbox");
    await fireEvent.change(name!, { target: { value: "House deposit" } });
    await fireEvent.change(target!, { target: { value: "25000" } });
    await chooseOption(
      canvas.getByRole("combobox", { name: /progress comes from|pažanga/i }),
      /an account balance|sąskaitos likučio/i,
    );
    await userEvent.click(canvas.getByRole("button", { name: /add goal|pridėti tikslą/i }));

    await expect(await canvas.findByText(/this field is required|privalomas/i)).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const NoAccounts = meta.story({
  args: { accounts: [] },
  play: async ({ canvas }) => {
    await chooseOption(
      canvas.getByRole("combobox", { name: /progress comes from|pažanga/i }),
      /an account balance|sąskaitos likučio/i,
    );

    await expect(await canvas.findByText(/add an account first|pirma sukurkite/i)).toBeVisible();
  },
});

export const EditFundedGoal = meta.story({
  args: { initial: sharedFundedGoal },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText(/share of the balance|likučio dalis/i)).toHaveValue(40);
    await expect(canvas.queryByLabelText(/current amount|dabartinė suma/i)).toBeNull();
  },
});

export const EditGoalWithUnavailableAccount = meta.story({
  args: { initial: unavailableFundedGoal },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: /funding account|finansuojanti/i }),
    ).toHaveTextContent(/unavailable account|nepasiekiama sąskaita/i);
  },
});

export const BackToManualKeepsTheStoredAmount = meta.story({
  args: { initial: sharedFundedGoal },
  play: async ({ canvas }) => {
    await chooseOption(
      canvas.getByRole("combobox", { name: /progress comes from|pažanga/i }),
      /an amount i type|mano įvedamos/i,
    );

    await waitFor(async () =>
      expect(await canvas.findByLabelText(/current amount|dabartinė suma/i)).toHaveValue("450.00"),
    );
  },
});

export const SubmitPending = meta.story({
  parameters: withHandlers(getCreateGoalMockHandler(pending)),
  play: async ({ canvas }) => {
    const [name, target] = canvas.getAllByRole("textbox");
    await fireEvent.change(name!, { target: { value: "New bicycle" } });
    await fireEvent.change(target!, { target: { value: "900" } });
    await userEvent.click(canvas.getByRole("button", { name: /add goal|pridėti tikslą/i }));
  },
});

export const ChangedElsewhere = meta.story({
  args: { initial: goalWithTargetDate },
  parameters: withHandlers(getUpdateGoalMockHandler(failWith(goalStaleProblem))),
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^save$|^išsaugoti$/i }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      /changed elsewhere|pakeista kitur/i,
    );
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});
