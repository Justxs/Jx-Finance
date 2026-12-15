import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { AppAt } from "./decorators";
import { ids } from "./fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers } from "./handlers";

const meta = preview.meta({
  title: "Pages/App",
  component: AppAt,
  parameters: { layout: "fullscreen", providers: "none" },
});

export const Dashboard = meta.story({
  args: { path: "/dashboard" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1 })).toBeVisible();
  },
});

export const Transactions = meta.story({
  args: { path: "/transactions" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1 })).toBeVisible();
  },
});

export const Accounts = meta.story({ args: { path: "/accounts" } });

export const Categories = meta.story({ args: { path: "/categories" } });

export const Tags = meta.story({ args: { path: "/tags" } });

export const CategorizationRules = meta.story({
  args: { path: "/categorization-rules" },
});

export const Budgets = meta.story({ args: { path: "/budgets" } });

export const Goals = meta.story({ args: { path: "/goals" } });

export const RecurringBills = meta.story({
  args: { path: "/recurring-bills" },
});

export const NetWorth = meta.story({ args: { path: "/net-worth" } });

export const DebtSchedule = meta.story({
  args: { path: `/net-worth/debts/${ids.debts.mortgage}` },
});

export const Investments = meta.story({ args: { path: "/investments" } });

export const Reports = meta.story({ args: { path: "/reports" } });

export const MonthClose = meta.story({
  args: { path: "/reports/month?month=2026-08" },
});

export const Households = meta.story({ args: { path: "/households" } });

export const Users = meta.story({ args: { path: "/users" } });

export const Profile = meta.story({ args: { path: "/profile" } });

export const Login = meta.story({
  args: { path: "/login", authenticated: false },
});

export const Setup = meta.story({
  args: { path: "/setup", authenticated: false, needsSetup: true },
});

export const DashboardEmpty = meta.story({
  args: { path: "/dashboard" },
  parameters: { msw: { handlers: emptyHandlers } },
});

export const DashboardLoading = meta.story({
  args: { path: "/dashboard" },
  parameters: { msw: { handlers: loadingHandlers } },
});

export const DashboardError = meta.story({
  args: { path: "/dashboard" },
  parameters: { msw: { handlers: errorHandlers } },
});

export const TransactionsEmpty = meta.story({
  args: { path: "/transactions" },
  parameters: { msw: { handlers: emptyHandlers } },
});

export const TransactionsError = meta.story({
  args: { path: "/transactions" },
  parameters: { msw: { handlers: errorHandlers } },
});
