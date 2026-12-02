import preview from "#.storybook/preview";
import { expect, waitFor, within } from "storybook/test";
import { presetRange } from "@/features/reports/report-filters/date-range-presets";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { chooseOption } from "@/storybook/interactions";
import { ReportsPage } from "./reports-page";

const today = new Date();

function reportsAt(range: { dateFrom: string; dateTo: string }, comparison?: string) {
  return storyRouter("/reports", comparison ? { ...range, comparison } : range);
}

const meta = preview.meta({
  title: "Features/Reports/ReportsPage",
  component: ReportsPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/reports") } },
  decorators: [withPageFrame],
});

export const ThisMonth = meta.story();

function columnOf(heading: HTMLElement) {
  return heading.closest('[data-slot="split-columns"] > div');
}

export const ListsBesideTheTrendAndTables = meta.story({
  play: async ({ canvas }) => {
    const trend = columnOf(await canvas.findByRole("heading", { name: "Trend" }));
    const lists = columnOf(canvas.getByRole("heading", { name: "Expense by category" }));
    await expect(lists?.nextElementSibling).toBe(trend);
    await canvas.findByRole("heading", { name: "Receipt items" });
    const columns = [
      "Income by category",
      "Expense by tag",
      "Expense by payee",
      "Receipt items",
    ].map((name) => columnOf(canvas.getByRole("heading", { name })));
    await expect(columns.map((column) => column === lists)).toEqual([true, true, false, false]);
    await expect(columns.map((column) => column === trend)).toEqual([false, false, true, true]);
  },
});

export const LastMonth = meta.story({
  parameters: { tanstack: { router: reportsAt(presetRange("lastMonth", today)) } },
});

export const ThisYearWithMonthBuckets = meta.story({
  parameters: { tanstack: { router: reportsAt(presetRange("thisYear", today)) } },
});

export const LastYear = meta.story({
  parameters: { tanstack: { router: reportsAt(presetRange("lastYear", today)) } },
});

export const CustomRange = meta.story({
  parameters: {
    tanstack: { router: reportsAt({ dateFrom: "2026-08-10", dateTo: "2026-09-12" }) },
  },
});

export const ComparedWithThePreviousPeriod = meta.story({
  parameters: {
    tanstack: {
      router: reportsAt({ dateFrom: "2026-09-01", dateTo: "2026-09-30" }, "previousPeriod"),
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/compared with|palyginta su/i)).toBeVisible();
    await expect(
      canvas.getByRole("combobox", { name: /compare with|palyginti su/i }),
    ).toHaveTextContent(/previous period|ankstesniu laikotarpiu/i);
    await expect((await canvas.findAllByText(/^(was|buvo) /i)).length).toBeGreaterThan(0);
  },
});

export const ComparedWithTheSamePeriodLastYear = meta.story({
  parameters: {
    tanstack: { router: reportsAt(presetRange("thisYear", today), "previousYear") },
  },
});

export const ChoosesAComparison = meta.story({
  play: async ({ canvas }) => {
    const select = await canvas.findByRole("combobox", {
      name: /compare with|palyginti su/i,
    });

    await chooseOption(select, /same period last year|tuo pačiu laikotarpiu pernai/i);

    await waitFor(() =>
      expect(select).toHaveTextContent(/same period last year|tuo pačiu laikotarpiu pernai/i),
    );
    await expect(await canvas.findByText(/compared with|palyginta su/i)).toBeVisible();
  },
});

export const ShowsTheMoneyFlow = meta.story({
  play: async ({ canvas }) => {
    const heading = await canvas.findByRole("heading", {
      name: /^(money flow|pinigų srautas)$/i,
    });
    const section = within(heading.closest("section")!);

    await expect(section.getByRole("img", { name: /saved|sutaupyta/i })).toBeInTheDocument();
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const EmptyYearWithoutNetWorthHistory = meta.story({
  parameters: {
    tanstack: { router: reportsAt(presetRange("thisYear", today)) },
    msw: { handlers: emptyHandlers },
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const ChangesPreset = meta.story({
  play: async ({ canvas }) => {
    const preset = await canvas.findByRole("combobox", {
      name: /^(range|laikotarpis)$/i,
    });
    await expect(preset).toHaveTextContent(/this month|šis mėnuo/i);

    await chooseOption(preset, /last year|praėję metai/i);

    await waitFor(() => expect(preset).toHaveTextContent(/last year|praėję metai/i));
    await expect(
      await canvas.findByRole("heading", {
        name: /net worth change|grynosios vertės pokytis/i,
      }),
    ).toBeVisible();
  },
});

export const InvestmentIncomeIsAGroupWithoutALink = meta.story({
  play: async ({ canvas }) => {
    const heading = await canvas.findByRole("heading", {
      name: /income by category|pajamos pagal kategoriją/i,
    });
    const section = within(heading.closest("section")!);

    await expect(section.getByText(/^(investment income|investicijų pajamos)$/i)).toBeVisible();
    await expect(
      section.queryByRole("link", {
        name: /investment income|investicijų pajamos/i,
      }),
    ).toBeNull();
    const links = section.getAllByRole("link").map((link) => link.getAttribute("href") ?? "");
    await expect(links.filter((href) => !href.includes("type=income"))).toEqual([]);
  },
});

export const CategoryLinksCarryTheRange = meta.story({
  parameters: {
    tanstack: { router: reportsAt({ dateFrom: "2026-08-10", dateTo: "2026-09-12" }) },
  },
  play: async ({ canvas }) => {
    const section = await canvas.findByRole("heading", {
      name: /expense by category|išlaidos pagal kategoriją/i,
    });
    const links = within(section.closest("section")!).getAllByRole("link");

    const targets = links.map((link) => link.getAttribute("href") ?? "");

    await expect(targets.length).toBeGreaterThan(0);
    await expect(
      targets.filter(
        (href) => !href.includes("dateFrom=2026-08-10") || !href.includes("dateTo=2026-09-12"),
      ),
    ).toEqual([]);
  },
});

export const PayeeLinksOpenTheLedgerForThatPayee = meta.story({
  parameters: {
    tanstack: { router: reportsAt({ dateFrom: "2026-08-10", dateTo: "2026-09-12" }) },
  },
  play: async ({ canvas }) => {
    const section = await canvas.findByRole("heading", {
      name: /expense by payee|išlaidos pagal gavėją/i,
    });
    const targets = within(section.closest("section")!)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href") ?? "");

    await expect(targets.length).toBeGreaterThan(0);
    await expect(
      targets.filter(
        (href) =>
          !href.includes("payee=") ||
          !href.includes("type=expense") ||
          !href.includes("dateFrom=2026-08-10"),
      ),
    ).toEqual([]);
  },
});
