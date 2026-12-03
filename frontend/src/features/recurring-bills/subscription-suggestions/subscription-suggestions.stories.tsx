import preview from "#.storybook/preview";
import { expect, userEvent, within } from "storybook/test";
import { getDismissSubscriptionCandidateMockHandler } from "@/api/generated/recurring-bills/recurring-bills.msw";
import {
  accounts,
  categories,
  spotifyCandidate,
  subscriptionCandidates,
} from "@/storybook/fixtures";
import { failWithStatus, pending, withHandlers } from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { SubscriptionSuggestions } from "./subscription-suggestions";

const meta = preview.meta({
  title: "Features/RecurringBills/SubscriptionSuggestions",
  component: SubscriptionSuggestions,
  args: { candidates: subscriptionCandidates, accounts, categories },
});

export const Default = meta.story();

export const Empty = meta.story({ args: { candidates: [] } });

export const OneCandidate = meta.story({
  args: { candidates: [spotifyCandidate] },
});

export const CreateDialogIsPrefilled = meta.story({
  args: { candidates: [spotifyCandidate] },
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /create entry|sukurti įrašą/i,
      }),
    );
    const dialog = await openedDialog();
    await expect(within(dialog).getByLabelText(/^(name|pavadinimas)$/i)).toHaveValue("Spotify ab");
    await expect(within(dialog).getByLabelText(/^(amount|suma)$/i)).toHaveValue("10.99");
  },
});

export const DismissPending = meta.story({
  parameters: withHandlers(getDismissSubscriptionCandidateMockHandler(pending)),
  play: async ({ canvas }) => {
    const buttons = await canvas.findAllByRole("button", {
      name: /^(dismiss|atmesti):/i,
    });
    await userEvent.click(buttons[0]!);
    await expect(buttons[1]!).toBeDisabled();
  },
});

export const DismissFails = meta.story({
  parameters: withHandlers(getDismissSubscriptionCandidateMockHandler(failWithStatus(500))),
  play: async ({ canvas }) => {
    const buttons = await canvas.findAllByRole("button", {
      name: /^(dismiss|atmesti):/i,
    });
    await userEvent.click(buttons[0]!);
    await expect(
      await canvas.findAllByRole("button", { name: /^(dismiss|atmesti):/i }),
    ).toHaveLength(subscriptionCandidates.length);
  },
});
