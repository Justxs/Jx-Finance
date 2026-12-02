import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { BreakdownList } from "./breakdown-list";

const meta = preview.meta({
  title: "Components/BreakdownList",
  component: BreakdownList,
  decorators: [withWidth("card")],
  parameters: { tanstack: { router: storyRouter("/reports") } },
  args: {
    dateFrom: "2026-09-01",
    dateTo: "2026-09-30",
    rows: [
      {
        key: "groceries",
        name: "Groceries",
        amount: 412.3,
        filter: { categoryId: "00000000-0000-4000-8000-000000000001" },
        icon: "shopping-cart",
      },
      {
        key: "transport",
        name: "Transport",
        amount: 128.9,
        filter: { categoryId: "00000000-0000-4000-8000-000000000002" },
        icon: "car",
      },
      { key: "other", name: "Other", amount: 64.5, icon: "shapes" },
    ],
  },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Groceries" })).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "Other" })).not.toBeInTheDocument();
  },
});

export const Compared = meta.story({
  args: {
    rows: [
      {
        key: "holiday",
        name: "Holiday",
        amount: 820,
        comparisonAmount: 400,
        filter: { tagIds: "00000000-0000-4000-8000-000000000003" },
      },
      {
        key: "untagged",
        name: "Untagged",
        amount: 120,
        comparisonAmount: 180,
        muted: true,
      },
    ],
  },
});

export const Income = meta.story({
  args: {
    type: "income",
    rows: [
      {
        key: "salary",
        name: "Salary",
        amount: 3200,
        comparisonAmount: 3000,
        icon: "banknote",
      },
      {
        key: "interest",
        name: "Interest",
        amount: 42.5,
        comparisonAmount: 50,
        icon: "piggy-bank",
      },
    ],
  },
});

export const CategoryBelowZero = meta.story({
  args: {
    rows: [
      {
        key: "groceries",
        name: "Groceries",
        amount: 100,
        icon: "shopping-cart",
      },
      { key: "clothes", name: "Clothes", amount: -60, icon: "shirt" },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("100%")).toBeInTheDocument();
    await expect(canvas.getByText("−€60.00")).toBeInTheDocument();
    await expect(canvas.queryByText("-60%")).not.toBeInTheDocument();
  },
});
