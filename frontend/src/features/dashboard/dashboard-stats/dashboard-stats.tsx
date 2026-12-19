import { useQuery } from "@tanstack/react-query";
import { ClockAlert, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  useDashboardSummarySuspense,
  getTransactionsSummarySuspenseQueryOptions,
  getRecurringBillsSuspenseQueryOptions,
  getBudgetsSuspenseQueryOptions,
} from "@/api/generated";
import type { DashboardCard } from "@/api/generated/model";
import { SignedAmount } from "@/components/signed-amount/signed-amount";
import { TextLink } from "@/components/ui/text-link/text-link";
import { useMoney, usePercent } from "@/hooks/use-formatters";
import { useTodayDate } from "@/hooks/use-settings";
import { budgetOverview } from "@/lib/budgets";
import { currentMonthKey, monthBounds, monthDate, toIso } from "@/lib/calendar";
import { useShare, withShare } from "@/stores/my-share-store";

const RING_RADIUS = 44;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

interface RingProps {
  share: number;
  overspent: boolean;
  value: string;
  caption: string;
  label: string;
}

function IncomeRing({ share, overspent, value, caption, label }: Readonly<RingProps>) {
  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 100 100" role="img" aria-label={label} className="size-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="8"
          className="stroke-border"
        />
        {share > 0 ? (
          <circle
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="8"
            strokeDasharray={`${RING_LENGTH * share} ${RING_LENGTH}`}
            strokeLinecap="round"
            className={overspent ? "stroke-(--chart-3)" : "stroke-(--chart-2)"}
          />
        ) : null}
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center"
      >
        <span className="text-base font-bold tabular-nums">{value}</span>
        <span className="max-w-18 text-center text-xs leading-tight text-muted-foreground">
          {caption}
        </span>
      </div>
    </div>
  );
}

interface Props {
  month: string;
  cards?: readonly DashboardCard[];
}

export function DashboardStats({ month, cards }: Readonly<Props>) {
  const { t } = useTranslation();
  const money = useMoney();
  const percent = usePercent();
  const spendingShare = useShare();
  const summary = useDashboardSummarySuspense(withShare({ month }, spendingShare));
  const today = useTodayDate();
  const isCurrent = month === currentMonthKey(today);
  const showBills = isCurrent && cards?.includes("upcomingBills") === true;
  const showBudgets = isCurrent && cards?.includes("budgets") === true;
  const bills = useQuery({ ...getRecurringBillsSuspenseQueryOptions(), enabled: showBills });
  const budgets = useQuery({
    ...getBudgetsSuspenseQueryOptions(withShare(undefined, spendingShare)),
    enabled: showBudgets,
  });
  const overdue = showBills
    ? (bills.data?.filter((bill) => bill.isActive && bill.nextDueDate < toIso(today)).length ?? 0)
    : 0;
  const over = showBudgets && budgets.data ? budgetOverview(budgets.data).over.length : 0;

  const range = monthBounds(monthDate(month));
  const { data: uncategorized } = useQuery(
    getTransactionsSummarySuspenseQueryOptions({ ...range, uncategorized: true }),
  );
  const income = Number(summary.data.monthIncome);
  const expense = Number(summary.data.monthExpense);
  const net = income - expense;
  const spent = income > 0 ? expense / income : 0;
  const overspent = net < 0;
  const kept = Math.max(0, 1 - spent);

  function keptCaption() {
    if (overspent) {
      return t("dashboard.ring.spent");
    }
    return isCurrent ? t("dashboard.ring.keptSoFar") : t("dashboard.ring.kept");
  }

  function keptLabel() {
    if (overspent) {
      return t("dashboard.overspent");
    }
    const share = { percent: percent.format(kept) };
    return isCurrent ? t("dashboard.keptShareSoFar", share) : t("dashboard.keptShare", share);
  }

  const rows = [
    { label: t("dashboard.monthIncome"), value: income, sign: "+" },
    { label: t("dashboard.monthExpense"), value: -expense, sign: "auto" },
    { label: t("dashboard.monthNet"), value: net, sign: "auto" },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <dl>
        <dt className="text-sm text-muted-foreground">
          {isCurrent ? t("dashboard.totalBalance") : t("dashboard.balanceAtMonthEnd")}
        </dt>
        <dd className="mt-1 max-w-full font-serif text-stat font-display whitespace-nowrap lining-nums tabular-nums sm:text-stat-lg">
          {money.format(Number(summary.data.totalBalance))}
        </dd>
      </dl>
      <dl className="flex flex-1 flex-wrap justify-between gap-x-6 gap-y-2">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-sm text-muted-foreground">{row.label}</dt>
            <dd className="mt-1 text-xl font-semibold whitespace-nowrap">
              <SignedAmount value={row.value} sign={row.sign} />
            </dd>
          </div>
        ))}
      </dl>
      {income > 0 ? (
        <IncomeRing
          share={overspent ? 1 : kept}
          overspent={overspent}
          value={percent.format(overspent ? spent : kept)}
          caption={keptCaption()}
          label={keptLabel()}
        />
      ) : null}
      {overdue > 0 || over > 0 || (uncategorized?.count ?? 0) > 0 ? (
        <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 border-t pt-3 text-sm">
          {overdue > 0 ? (
            <TextLink to="/recurring-bills" tone="warning">
              <ClockAlert aria-hidden="true" className="size-4 shrink-0" />
              {t("dashboard.upcomingBills")} · {t("dashboard.overdue")} ({overdue})
            </TextLink>
          ) : null}
          {over > 0 ? (
            <TextLink to="/budgets" tone="warning">
              <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
              {t("budgets.summary.over", { count: over, total: budgets.data?.length })}
            </TextLink>
          ) : null}
          {uncategorized && uncategorized.count > 0 ? (
            <TextLink to="/transactions" search={{ page: 1, ...range, uncategorized: true }}>
              {t("monthClose.checklist.uncategorized", { count: uncategorized.count })}
            </TextLink>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
