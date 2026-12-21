import preview from "#.storybook/preview";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  getDashboardLayoutMockHandler,
  getMonthlyTrendMockHandler,
} from "@/api/generated/dashboard/dashboard.msw";
import { savePreferences } from "@/stores/preferences";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import {
  allHiddenDashboardLayout,
  customDashboardLayout,
  hiddenCardsDashboardLayout,
  MONTH_CLOSE_MONTH,
  serverErrorProblem,
} from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  loadingHandlers,
  withHandlers,
} from "@/storybook/handlers";
import type { Canvas } from "@/storybook/interactions";
import { DashboardPage } from "./dashboard-page";

const meta = preview.meta({
  title: "Features/Dashboard/DashboardPage",
  component: DashboardPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/dashboard") } },
  decorators: [withPageFrame],
  beforeEach: () => {
    savePreferences({ monthClosePromptHidden: MONTH_CLOSE_MONTH });
  },
});

const trendTitle = /^(income vs\. expenses|pajamos ir išlaidos)$/i;
const accountsTitle = /^(balance by account|likutis pagal sąskaitą)$/i;

async function cardHeadings(canvas: Canvas) {
  await canvas.findAllByRole("heading", { level: 2 });
  return canvas.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
}

export const Default = meta.story();

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const PartialFailure = meta.story({
  parameters: withHandlers(getMonthlyTrendMockHandler(failWith(serverErrorProblem))),
});

export const AllSectionsLoad = meta.story({
  play: async ({ canvas }) => {
    const heading = await canvas.findByRole("heading", {
      name: /recent transactions|paskutinės operacijos/i,
    });
    const recent = within(heading.closest("section")!);

    await expect((await recent.findAllByRole("listitem")).length).toBeGreaterThan(0);
    await expect(canvas.queryAllByRole("alert")).toHaveLength(0);
  },
});

export const RetryRecoversFailedSection = meta.story({
  parameters: withHandlers(
    getMonthlyTrendMockHandler(failWith(serverErrorProblem), { once: true }),
  ),
  play: async ({ canvas }) => {
    const failed = await canvas.findByRole("alert");
    await expect(failed).toHaveTextContent(/income vs\. expenses|pajamos ir išlaidos/i);

    await userEvent.click(
      within(failed).getByRole("button", {
        name: /try again|bandyti dar kartą/i,
      }),
    );

    await waitFor(() => expect(canvas.queryAllByRole("alert")).toHaveLength(0));
  },
});

export const CustomOrder = meta.story({
  parameters: withHandlers(getDashboardLayoutMockHandler(customDashboardLayout)),
  play: async ({ canvas }) => {
    const headings = await cardHeadings(canvas);
    await expect(headings[0]).toMatch(accountsTitle);
  },
});

export const HiddenCards = meta.story({
  parameters: withHandlers(getDashboardLayoutMockHandler(hiddenCardsDashboardLayout)),
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { level: 2, name: accountsTitle });
    await expect(canvas.queryByRole("heading", { name: trendTitle })).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole("heading", {
        name: /recent transactions|paskutinės operacijos/i,
      }),
    ).not.toBeInTheDocument();
  },
});

export const AllHidden = meta.story({
  parameters: withHandlers(getDashboardLayoutMockHandler(allHiddenDashboardLayout)),
  play: async ({ canvas }) => {
    await canvas.findByText(/every card is hidden|visos kortelės paslėptos/i);
    await expect(canvas.queryAllByRole("heading", { level: 2 })).toHaveLength(0);

    await expect(
      canvas.getByRole("link", { name: /choose cards|pasirinkti korteles/i }),
    ).toHaveAttribute("href", "/profile?section=dashboard");
  },
});

export const LayoutUnavailable = meta.story({
  parameters: withHandlers(getDashboardLayoutMockHandler(failWith(serverErrorProblem))),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/default cards|numatytosios kortelės/i)).toBeVisible();
    await expect(await cardHeadings(canvas)).toContainEqual(expect.stringMatching(trendTitle));
  },
});

export const MonthReadyToClose = meta.story({
  beforeEach: () => {
    savePreferences({ monthClosePromptHidden: undefined });
  },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole("heading", {
        level: 2,
        name: /has ended|mėnuo baigėsi/i,
      }),
    ).toBeVisible();
  },
});

export const StepsBetweenMonths = meta.story({
  play: async ({ canvas }) => {
    const previous = await canvas.findByRole("button", {
      name: /previous month|ankstesnis mėnuo/i,
    });
    const next = canvas.getByRole("button", {
      name: /next month|kitas mėnuo/i,
    });
    const thisMonth = canvas.getByRole("button", {
      name: /^(this month|šis mėnuo)$/i,
      hidden: true,
    });
    const title = canvas.getByRole("heading", { level: 1 }).textContent;
    await expect(next).toHaveAttribute("aria-disabled", "true");
    await expect(thisMonth.parentElement).toHaveClass("invisible");

    await userEvent.click(previous);

    await waitFor(() =>
      expect(canvas.getByRole("heading", { level: 1 }).textContent).not.toBe(title),
    );
    await expect(next).toHaveAttribute("aria-disabled", "false");
    await expect(thisMonth.parentElement).not.toHaveClass("invisible");
    await userEvent.click(thisMonth);

    await waitFor(() => expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(title));
    await expect(thisMonth.parentElement).toHaveClass("invisible");
  },
});

export const EndedMonthLinksToTheMonthPage = meta.story({
  parameters: { tanstack: { router: storyRouter("/dashboard", { month: "2026-08" }) } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/august 2026 has ended|mėnuo baigėsi/i)).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: /review month|peržiūrėti mėnesį/i }),
    ).toHaveAttribute("href", expect.stringContaining("/reports/month?month=2026-08"));
    await expect(canvas.queryByRole("button", { name: /^(close|uždaryti)/i })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /not now|ne dabar/i })).toBeNull();
  },
});
