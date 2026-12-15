import type { LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { DashboardCard as DashboardCardId } from "@/api/generated/model";
import { QueryBoundary } from "@/components/query-boundary/query-boundary";
import { EmptyText } from "@/components/ui/empty-text/empty-text";
import { Section } from "@/components/ui/section/section";
import { AccountBalances } from "@/features/dashboard/account-balances/account-balances";
import { BudgetSnapshot } from "@/features/dashboard/budget-snapshot/budget-snapshot";
import { CashFlowCard } from "@/features/dashboard/cash-flow-card/cash-flow-card";
import { CategoryBreakdownChart } from "@/features/dashboard/category-breakdown-chart/category-breakdown-chart";
import {
  cardSkeletons,
  cardWidth,
  DashboardStatsSkeleton,
} from "@/features/dashboard/dashboard-page/dashboard-pending";
import { pastMonthEnd } from "@/features/dashboard/dashboard-queries";
import { DashboardSection } from "@/features/dashboard/dashboard-section/dashboard-section";
import { DashboardStats } from "@/features/dashboard/dashboard-stats/dashboard-stats";
import { GettingStartedCard } from "@/features/dashboard/getting-started-card/getting-started-card";
import { GoalsSnapshot } from "@/features/dashboard/goals-snapshot/goals-snapshot";
import { MonthlyTrendChart } from "@/features/dashboard/monthly-trend-chart/monthly-trend-chart";
import { NetWorthMonth } from "@/features/dashboard/net-worth-month/net-worth-month";
import { RecentTransactionsList } from "@/features/dashboard/recent-transactions-list/recent-transactions-list";
import { SpendingPaceChart } from "@/features/dashboard/spending-pace-chart";
import { UpcomingBills } from "@/features/dashboard/upcoming-bills/upcoming-bills";
import { useTodayDate } from "@/hooks/use-settings";
import type { Translate, TranslationKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const titleKeys = {
  gettingStarted: "dashboard.gettingStarted.title",
  summary: "dashboard.totalBalance",
  monthlyTrend: "dashboard.monthlyTrend",
  spendingByCategory: "dashboard.spendingByCategory",
  spendingPace: "dashboard.pace.title",
  budgets: "dashboard.budgets",
  netWorth: "charts.netWorthLabel",
  accounts: "dashboard.accounts",
  recentTransactions: "dashboard.recent",
  upcomingBills: "dashboard.upcomingBills",
  cashFlow: "dashboard.cashFlow",
  goals: "goals.title",
} as const satisfies Record<DashboardCardId, TranslationKey>;

interface CardView {
  month: string;
  until: string | undefined;
}

function CurrentMonthOnly({ text }: Readonly<{ text: TranslationKey }>) {
  const { t } = useTranslation();
  return <EmptyText>{t(text)}</EmptyText>;
}

interface SectionCard {
  link?: { to: LinkProps["to"]; label: TranslationKey };
  content: (view: CardView) => ReactNode;
}

const sectionCards: Record<
  Exclude<DashboardCardId, "gettingStarted" | "summary" | "recentTransactions">,
  SectionCard
> = {
  monthlyTrend: {
    link: { to: "/reports", label: "nav.reports" },
    content: ({ month }) => <MonthlyTrendChart month={month} />,
  },
  spendingByCategory: {
    content: ({ month }) => <CategoryBreakdownChart month={month} />,
  },
  spendingPace: {
    content: ({ month }) => <SpendingPaceChart month={month} />,
  },
  budgets: {
    link: { to: "/budgets", label: "nav.budgets" },
    content: ({ until }) => <BudgetSnapshot asOf={until} />,
  },
  netWorth: {
    link: { to: "/net-worth", label: "nav.netWorth" },
    content: ({ month, until }) => <NetWorthMonth month={month} until={until} />,
  },
  accounts: {
    link: { to: "/accounts", label: "nav.accounts" },
    content: ({ until }) => <AccountBalances asOf={until} />,
  },
  upcomingBills: {
    link: { to: "/recurring-bills", label: "nav.recurringBills" },
    content: ({ until }) =>
      until ? <CurrentMonthOnly text="dashboard.billsCurrentOnly" /> : <UpcomingBills />,
  },
  cashFlow: {
    link: { to: "/accounts", label: "nav.accounts" },
    content: ({ until }) =>
      until ? <CurrentMonthOnly text="dashboard.cashFlowCurrentOnly" /> : <CashFlowCard />,
  },
  goals: {
    link: { to: "/goals", label: "nav.goals" },
    content: ({ until }) =>
      until ? <CurrentMonthOnly text="dashboard.goalsCurrentOnly" /> : <GoalsSnapshot />,
  },
};

export function dashboardCardTitle(t: Translate, card: DashboardCardId): string {
  return t(titleKeys[card]);
}

interface Props {
  card: DashboardCardId;
  cards: readonly DashboardCardId[];
  month: string;
}

export function DashboardCard({ card, cards, month }: Readonly<Props>) {
  const { t } = useTranslation();
  const until = pastMonthEnd(month, useTodayDate());
  const title = dashboardCardTitle(t, card);

  if (card === "gettingStarted") {
    return (
      <QueryBoundary fallback={null} error={null}>
        <GettingStartedCard className="basis-full" />
      </QueryBoundary>
    );
  }

  if (card === "summary") {
    return (
      <Section className="basis-full" aria-label={title}>
        <QueryBoundary fallback={<DashboardStatsSkeleton />} errorSubject={title}>
          <DashboardStats month={month} cards={cards} />
        </QueryBoundary>
      </Section>
    );
  }

  if (card === "recentTransactions") {
    return (
      <RecentTransactionsList
        month={month}
        className="grow basis-full xl:basis-[calc(66.666%-0.5rem)]"
      />
    );
  }

  const section = sectionCards[card];
  return (
    <DashboardSection
      className={cn(
        cardWidth[card] === "third" &&
          "grow basis-full lg:basis-[calc(50%-0.5rem)] xl:basis-[calc(33.333%-0.875rem)]",
        cardWidth[card] === "wide" && "grow basis-full xl:basis-[calc(66.666%-0.5rem)]",
        cardWidth[card] === "narrow" && "grow basis-full xl:basis-[calc(33.333%-0.875rem)]",
      )}
      title={title}
      to={section.link?.to}
      linkLabel={section.link ? t(section.link.label) : undefined}
    >
      <QueryBoundary fallback={cardSkeletons[card]} errorSubject={title}>
        {section.content({ month, until })}
      </QueryBoundary>
    </DashboardSection>
  );
}
