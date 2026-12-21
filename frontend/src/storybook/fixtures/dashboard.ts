import {
  type CategoryBreakdownItem,
  type CategoryBreakdownResponse,
  DashboardCard,
  type DashboardLayoutResponse,
  type DashboardSummaryResponse,
  type GettingStartedStepResponse,
  type MonthlyTrendItem,
  type MonthlyTrendResponse,
  type TransactionResponse,
} from "@/api/generated/model";
import { fromCents } from "@/lib/money";
import { FIXTURE_MONTH_END, FIXTURE_MONTH_START } from "./base";
import { categories } from "./categories";
import { netWorth } from "./net-worth";
import {
  categorisedParts,
  countedBetween,
  monthExpenseCents,
  monthIncomeCents,
} from "./transactions";

export const INVESTMENT_INCOME_CENTS = 3816;
export const INVESTMENT_TAXES_AND_FEES_CENTS = 572;

export function investmentIncomeGroup(cents: number): CategoryBreakdownItem {
  return {
    categoryId: null,
    categoryName: "Investment income",
    categoryIcon: "coins",
    amount: fromCents(cents),
    syntheticGroup: "investmentIncome",
  };
}

export function investmentTaxesAndFeesGroup(cents: number): CategoryBreakdownItem {
  return {
    categoryId: null,
    categoryName: "Investment taxes and fees",
    categoryIcon: "banknote",
    amount: fromCents(cents),
    syntheticGroup: "investmentTaxesAndFees",
  };
}

export function buildCategoryBreakdownItems(
  items: TransactionResponse[],
  type: TransactionResponse["type"] = "expense",
): CategoryBreakdownItem[] {
  const totals = new Map<string | null, number>();
  for (const part of categorisedParts(items, type)) {
    totals.set(part.categoryId, (totals.get(part.categoryId) ?? 0) + part.cents);
  }
  return [...totals.entries()]
    .toSorted((a, b) => b[1] - a[1])
    .map(([categoryId, cents]) => {
      const match = categories.find((item) => item.id === categoryId);
      return {
        categoryId,
        categoryName: match?.name ?? "Uncategorized",
        categoryIcon: match?.icon ?? null,
        amount: fromCents(cents),
      };
    });
}

export const dashboardSummary: DashboardSummaryResponse = {
  totalBalance: netWorth.accounts,
  monthIncome: fromCents(monthIncomeCents + INVESTMENT_INCOME_CENTS),
  monthExpense: fromCents(monthExpenseCents + INVESTMENT_TAXES_AND_FEES_CENTS),
  monthStart: FIXTURE_MONTH_START,
  monthEnd: FIXTURE_MONTH_END,
  isComplete: true,
};

export const emptyDashboardSummary: DashboardSummaryResponse = {
  totalBalance: "0.00",
  monthIncome: "0.00",
  monthExpense: "0.00",
  monthStart: FIXTURE_MONTH_START,
  monthEnd: FIXTURE_MONTH_END,
  isComplete: true,
};

export const monthlyTrendItems: MonthlyTrendItem[] = [
  { year: 2026, month: 4, income: "5010.00", expense: "3120.45" },
  { year: 2026, month: 5, income: "4990.00", expense: "2876.10" },
  { year: 2026, month: 6, income: "6240.00", expense: "3954.72" },
  { year: 2026, month: 7, income: "4990.00", expense: "4410.38" },
  { year: 2026, month: 8, income: "5090.00", expense: "3287.91" },
  {
    year: 2026,
    month: 9,
    income: fromCents(monthIncomeCents + INVESTMENT_INCOME_CENTS),
    expense: fromCents(monthExpenseCents + INVESTMENT_TAXES_AND_FEES_CENTS),
  },
];

export const monthlyTrend: MonthlyTrendResponse = { items: monthlyTrendItems };

export const categoryBreakdownItems: CategoryBreakdownItem[] = [
  ...buildCategoryBreakdownItems(countedBetween(FIXTURE_MONTH_START, FIXTURE_MONTH_END)),
  investmentTaxesAndFeesGroup(INVESTMENT_TAXES_AND_FEES_CENTS),
];

export const categoryBreakdown: CategoryBreakdownResponse = {
  items: categoryBreakdownItems,
  periodStart: FIXTURE_MONTH_START,
  periodEnd: FIXTURE_MONTH_END,
  comparisonStart: "2026-08-01",
  comparisonEnd: "2026-08-18",
};

export const emptyCategoryBreakdown: CategoryBreakdownResponse = {
  ...categoryBreakdown,
  items: [],
};

export const defaultDashboardLayout: DashboardLayoutResponse = {
  order: Object.values(DashboardCard),
  hidden: [],
  isDefault: true,
};

export const customDashboardLayout: DashboardLayoutResponse = {
  order: [
    "accounts",
    "upcomingBills",
    "summary",
    "recentTransactions",
    "monthlyTrend",
    "spendingByCategory",
    "spendingPace",
    "budgets",
    "netWorth",
    "cashFlow",
  ],
  hidden: [],
  isDefault: false,
};

export const hiddenCardsDashboardLayout: DashboardLayoutResponse = {
  order: Object.values(DashboardCard),
  hidden: ["monthlyTrend", "spendingPace", "netWorth", "recentTransactions"],
  isDefault: false,
};

export const allHiddenDashboardLayout: DashboardLayoutResponse = {
  order: Object.values(DashboardCard),
  hidden: Object.values(DashboardCard),
  isDefault: false,
};

export const gettingStarted: GettingStartedStepResponse[] = [
  { step: "addAccount", done: true },
  { step: "addTransaction", done: true },
  { step: "sortSpending", done: false },
  { step: "planAhead", done: true },
  { step: "addRecurring", done: true },
  { step: "secureSignIn", done: false },
  { step: "inviteMember", done: true },
  { step: "setUpEmail", done: false },
  { step: "takeBackup", done: false },
  { step: "closeMonth", done: false },
];

export const gettingStartedFresh: GettingStartedStepResponse[] = gettingStarted.map((entry) => ({
  ...entry,
  done: false,
}));

export const gettingStartedDone: GettingStartedStepResponse[] = gettingStarted.map((entry) => ({
  ...entry,
  done: true,
}));
