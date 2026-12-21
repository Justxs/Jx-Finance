import { useQueryClient } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";
import { getDashboardLayoutQueryKey } from "@/api/generated";
import type { DashboardCard, DashboardLayoutResponse } from "@/api/generated/model";
import { ChartSkeleton } from "@/components/chart/chart-skeleton";
import { PagePending } from "@/components/route-pending/route-pending";
import { ShareRowsSkeleton } from "@/components/share-row/share-row";
import { Section } from "@/components/ui/section/section";
import {
  ButtonSkeleton,
  IconButtonSkeleton,
  RowsSkeleton,
  SectionSkeleton,
  TextSkeleton,
} from "@/components/ui/skeleton/skeleton";
import { shownCards } from "@/features/dashboard/dashboard-layout";
import { MonthCloseLineSkeleton } from "@/features/month-close/month-close-line/month-close-line";
import { cn } from "@/lib/utils";

export const dashboardGrid = "flex flex-wrap items-stretch gap-4 xl:gap-5";
export const cardWidth: Record<DashboardCard, "full" | "third" | "wide" | "narrow"> = {
  gettingStarted: "full",
  summary: "full",
  monthlyTrend: "wide",
  spendingByCategory: "third",
  spendingPace: "third",
  budgets: "third",
  netWorth: "wide",
  accounts: "narrow",
  recentTransactions: "wide",
  upcomingBills: "third",
  cashFlow: "narrow",
  goals: "narrow",
};

const defaultSkeletonCards: DashboardCard[] = [
  "summary",
  "monthlyTrend",
  "spendingByCategory",
  "upcomingBills",
  "budgets",
  "spendingPace",
];

export function DashboardStatsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-5">
      {["balance", "income", "expense", "net"].map((item) => (
        <div key={item} className="space-y-1">
          <TextSkeleton size="sm" width="w-20" />
          <TextSkeleton
            size={item === "balance" ? "stat-lg" : "xl"}
            width={item === "balance" ? "w-52" : "w-28"}
          />
        </div>
      ))}
    </div>
  );
}

function ComparedShareRowsSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-3">
      <TextSkeleton size="xs" width="w-48" />
      <ShareRowsSkeleton rows={6} compared />
    </div>
  );
}

function NetWorthSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-3">
      <TextSkeleton size="sm" width="w-48" />
      <ChartSkeleton />
    </div>
  );
}

export const cardSkeletons: Record<
  Exclude<DashboardCard, "gettingStarted" | "summary" | "recentTransactions">,
  ReactNode
> = {
  monthlyTrend: <ChartSkeleton height={300} legend />,
  spendingByCategory: <ComparedShareRowsSkeleton />,
  spendingPace: <ChartSkeleton legend />,
  budgets: <ShareRowsSkeleton rows={5} share={false} />,
  netWorth: <NetWorthSkeleton />,
  accounts: <ShareRowsSkeleton rows={6} wideAmount />,
  upcomingBills: <RowsSkeleton rows={5} />,
  cashFlow: <RowsSkeleton rows={2} lines={2} />,
  goals: <ShareRowsSkeleton rows={3} share={false} />,
};

interface CardSkeletonProps {
  card: DashboardCard;
}

function CardSkeleton({ card }: Readonly<CardSkeletonProps>) {
  if (card === "gettingStarted") {
    return null;
  }
  if (card === "summary") {
    return (
      <Section className="basis-full">
        <DashboardStatsSkeleton />
      </Section>
    );
  }
  return (
    <SectionSkeleton
      className={cn(
        cardWidth[card] === "third" &&
          "grow basis-full lg:basis-[calc(50%-0.5rem)] xl:basis-[calc(33.333%-0.875rem)]",
        cardWidth[card] === "wide" && "grow basis-full xl:basis-[calc(66.666%-0.5rem)]",
        cardWidth[card] === "narrow" && "grow basis-full xl:basis-[calc(33.333%-0.875rem)]",
      )}
    >
      {card === "recentTransactions" ? <RowsSkeleton rows={6} lines={2} /> : cardSkeletons[card]}
    </SectionSkeleton>
  );
}

interface DashboardSkeletonProps {
  closeLine?: boolean;
}

export function DashboardSkeleton({ closeLine = false }: Readonly<DashboardSkeletonProps>) {
  const layout = useQueryClient().getQueryData<DashboardLayoutResponse>(
    getDashboardLayoutQueryKey(),
  );
  const cards = layout ? shownCards(layout) : defaultSkeletonCards;
  const line = closeLine ? (
    <div className="w-full">
      <MonthCloseLineSkeleton />
    </div>
  ) : null;

  return (
    <div className={dashboardGrid} aria-hidden="true">
      {cards.includes("summary") ? null : line}
      {cards.map((card) => (
        <Fragment key={card}>
          <CardSkeleton card={card} />
          {card === "summary" ? line : null}
        </Fragment>
      ))}
    </div>
  );
}

function MonthHeaderSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <TextSkeleton size="stat-lg" width="w-64" />
      <div className="flex items-center gap-1">
        <ButtonSkeleton className="invisible w-28" />
        <IconButtonSkeleton size="md" />
        <IconButtonSkeleton size="md" />
      </div>
    </div>
  );
}

export function DashboardPending() {
  const month = useSearch({ strict: false, select: (search) => search.month });
  const reviewing = month !== undefined;

  return (
    <PagePending className="space-y-6" header={<MonthHeaderSkeleton />}>
      <DashboardSkeleton closeLine={reviewing} />
    </PagePending>
  );
}
