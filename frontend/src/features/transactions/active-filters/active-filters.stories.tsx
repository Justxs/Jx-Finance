import preview from "#.storybook/preview";
import { expect, userEvent, waitFor } from "storybook/test";
import { getSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { useTransactionFilters } from "@/features/transactions/use-transaction-filters";
import { storyRouter } from "@/storybook/decorators";
import { accounts, categories, ids, settingsWith, tags } from "@/storybook/fixtures";
import { withHandlers } from "@/storybook/handlers";
import { ActiveFilters } from "./active-filters";

function ActiveFiltersHarness() {
  const filters = useTransactionFilters({ accounts, categories });
  return <ActiveFilters filters={filters} tags={tags} />;
}

const meta = preview.meta({
  title: "Features/Transactions/ActiveFilters",
  component: ActiveFiltersHarness,
  parameters: {
    tanstack: {
      router: storyRouter("/transactions", {
        dateFrom: "2026-09-01",
        dateTo: "2026-09-30",
        accountId: ids.accounts.checking,
        uncategorized: true,
      }),
    },
  },
});

export const MonthAccountAndUncategorized = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("September 2026")).toBeVisible();
    await expect(canvas.getByText("Swedbank einamoji")).toBeVisible();
    await expect(canvas.getByText("Uncategorized")).toBeVisible();
  },
});

export const DateRangeSince = meta.story({
  parameters: { tanstack: { router: storyRouter("/transactions", { dateFrom: "2026-09-14" }) } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^From /)).toBeVisible();
  },
});

export const PayeeFromTheReport = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/transactions", { payee: "maxima lt uab", type: "expense" }) },
  },
  play: async ({ canvas }) => {
    const chip = await canvas.findByRole("button", {
      name: "Remove filter Payee: maxima lt uab",
    });
    await userEvent.click(chip);
    await waitFor(() => expect(chip).not.toBeInTheDocument());
    await expect(canvas.getByText("Expense")).toBeVisible();
  },
});

export const PlaceFromTheReport = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/transactions", { place: "Ozo g.", type: "expense" }) },
    ...withHandlers(getSettingsMockHandler(settingsWith({ features: { locations: true } }))),
  },
  play: async ({ canvas }) => {
    const chip = await canvas.findByRole("button", {
      name: "Remove filter Place: “Ozo g.”",
    });
    await userEvent.click(chip);
    await waitFor(() => expect(chip).not.toBeInTheDocument());
    await expect(canvas.getByText("Expense")).toBeVisible();
  },
});

export const PlaceIgnoredWhileTheSwitchIsOff = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/transactions", { place: "Ozo g.", type: "expense" }) },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Expense")).toBeVisible();
    await expect(canvas.queryByText(/Ozo g\./u)).toBeNull();
  },
});

export const AmountRange = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/transactions", { amountMin: 45, amountMax: 50 }) },
  },
  play: async ({ canvas }) => {
    const chip = await canvas.findByRole("button", {
      name: "Remove filter Amount range: 45.00 – 50.00",
    });
    await userEvent.click(chip);
    await waitFor(() => expect(chip).not.toBeInTheDocument());
  },
});

export const AmountAtLeast = meta.story({
  parameters: { tanstack: { router: storyRouter("/transactions", { amountMin: 100 }) } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("At least 100.00")).toBeVisible();
  },
});

export const NoFilters = meta.story({
  parameters: { tanstack: { router: storyRouter("/transactions") } },
});

export const ClearingAll = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Clear filters" }));
    await waitFor(() =>
      expect(canvas.queryByRole("list", { name: "Active filters" })).not.toBeInTheDocument(),
    );
  },
});
