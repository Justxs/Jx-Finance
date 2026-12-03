import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { storyRouter } from "@/storybook/decorators";
import { spreadTransaction } from "@/storybook/fixtures";
import { SpreadMark } from "./spread-mark";

const meta = preview.meta({
  title: "Features/Transactions/SpreadMark",
  component: SpreadMark,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/transactions") } },
  args: { transaction: spreadTransaction },
});

export const TwelveMonths = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Spread · 12 months")).toBeInTheDocument();
    await expect(
      canvas.getByText(
        ". Counts €30.00 a month in reports and budgets, January 2026 to December 2026",
      ),
    ).toBeInTheDocument();
  },
});

export const ThreeMonths = meta.story({
  args: {
    transaction: {
      ...spreadTransaction,
      reportingAmount: "100.00",
      spreadMonths: 3,
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Spread · 3 months")).toBeInTheDocument();
    await expect(
      canvas.getByText(
        ". Counts €33.34 a month in reports and budgets, January 2026 to March 2026",
      ),
    ).toBeInTheDocument();
  },
});

export const ThirtySixMonths = meta.story({
  args: {
    transaction: {
      ...spreadTransaction,
      reportingAmount: "1800.00",
      spreadMonths: 36,
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Spread · 36 months")).toBeInTheDocument();
    await expect(canvas.getByText(/December 2028$/u)).toBeInTheDocument();
  },
});

export const PaidInArrears = meta.story({
  args: { transaction: { ...spreadTransaction, spreadDirection: "backward" } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Spread · 12 months")).toBeInTheDocument();
    await expect(canvas.getByText(/February 2025 to January 2026$/u)).toBeInTheDocument();
  },
});

export const RefundSpread = meta.story({
  args: { transaction: { ...spreadTransaction, reportingAmount: "-120.00" } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Spread · 12 months")).toBeInTheDocument();
    await expect(canvas.getByText(/10\.00 a month in reports and budgets/u)).toBeInTheDocument();
  },
});

export const InsideADateRange = meta.story({
  parameters: {
    tanstack: {
      router: storyRouter("/transactions", {
        dateFrom: "2026-03-01",
        dateTo: "2026-05-31",
        spreadOverlap: true,
      }),
    },
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/€90\.00 of it falls in the dates shown\.$/u),
    ).toBeInTheDocument();
  },
});

export const NotSpread = meta.story({
  args: { transaction: { ...spreadTransaction, spreadMonths: null } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/Spread/u)).toBeNull();
  },
});
