import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { SlidersHorizontal } from "lucide-react";
import { Fragment, type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  getDashboardLayoutSuspenseQueryOptions,
  getGettingStartedSuspenseQueryOptions,
} from "@/api/generated";
import {
  DashboardCard as DashboardCardKey,
  type DashboardLayoutResponse,
} from "@/api/generated/model";
import { MonthStepButtons } from "@/components/month-step-buttons/month-step-buttons";
import { DocumentTitle } from "@/components/page-header/page-header";
import { QueryBoundary } from "@/components/query-boundary/query-boundary";
import { Button, buttonVariants } from "@/components/ui/button/button";
import { EmptyText } from "@/components/ui/empty-text/empty-text";
import { Section } from "@/components/ui/section/section";
import { StaleRegion } from "@/components/ui/stale-region/stale-region";
import { DashboardCard } from "@/features/dashboard/dashboard-card/dashboard-card";
import { shownCards } from "@/features/dashboard/dashboard-layout";
import { MonthCloseLine } from "@/features/month-close/month-close-line/month-close-line";
import { MonthClosePrompt } from "@/features/month-close/month-close-prompt/month-close-prompt";
import { useDebouncedDraft } from "@/hooks/use-debounced-draft";
import { useDeferredParams } from "@/hooks/use-deferred-params";
import { useMonthName } from "@/hooks/use-formatters";
import { useTodayDate } from "@/hooks/use-settings";
import { currentMonthKey } from "@/lib/calendar";
import { silentQuery } from "@/lib/query-client";
import { cn } from "@/lib/utils";
import { DashboardSkeleton, dashboardGrid } from "./dashboard-pending";

const MONTH_STEP_WAIT = 300;

interface ContentProps {
  month: string;
  monthClose: ReactNode;
}

const defaultLayout: DashboardLayoutResponse = {
  order: Object.values(DashboardCardKey),
  hidden: [],
  isDefault: true,
};

function LayoutFallbackNotice({ onRetry }: Readonly<{ onRetry: () => void }>) {
  const { t } = useTranslation();

  return (
    <p
      role="status"
      className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground"
    >
      {t("dashboard.layout.fallback")}
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        {t("errors.retry")}
      </Button>
    </p>
  );
}

function setupAfterSummary(cards: DashboardCardKey[]) {
  if (!cards.includes("summary") || !cards.includes("gettingStarted")) {
    return cards;
  }
  const rest = cards.filter((card) => card !== "gettingStarted");
  const after = rest.indexOf("summary") + 1;
  return [...rest.slice(0, after), "gettingStarted" as const, ...rest.slice(after)];
}

function DashboardContent({ month, monthClose }: Readonly<ContentProps>) {
  const { t } = useTranslation();
  const layoutQuery = useQuery({ ...getDashboardLayoutSuspenseQueryOptions(), ...silentQuery });
  const layout = layoutQuery.data ?? defaultLayout;
  const current = month === currentMonthKey(useTodayDate());
  const ordered = shownCards(layout);
  const setup = useQuery({
    ...getGettingStartedSuspenseQueryOptions(),
    enabled:
      !layoutQuery.isPending && layout.isDefault && current && ordered.includes("gettingStarted"),
  });
  const firstAccount =
    layout.isDefault &&
    current &&
    setup.data?.some((item) => item.step === "addAccount" && !item.done);
  let cards = ordered;
  if (firstAccount) {
    cards = ordered.filter((card) => card === "gettingStarted" || card === "summary");
  } else if (layout.isDefault) {
    cards = setupAfterSummary(ordered);
  }

  if (layoutQuery.isPending) {
    return <DashboardSkeleton />;
  }

  const fallback = layoutQuery.isError ? (
    <LayoutFallbackNotice onRetry={() => void layoutQuery.refetch()} />
  ) : null;
  const closeStrip = firstAccount ? null : <div className="w-full empty:hidden">{monthClose}</div>;

  if (cards.length === 0) {
    return (
      <div className={dashboardGrid}>
        {fallback}
        {closeStrip}
        <Section as="div" className="flex w-full flex-wrap items-center justify-between gap-3">
          <EmptyText>{t("dashboard.layout.allHidden")}</EmptyText>
        </Section>
      </div>
    );
  }

  const closeAfter = cards.includes("summary") ? "summary" : undefined;

  return (
    <div className={dashboardGrid}>
      {fallback}
      {closeAfter ? null : closeStrip}
      {cards.map((card) => (
        <Fragment key={card}>
          <DashboardCard card={card} cards={cards} month={month} />
          {card === closeAfter ? closeStrip : null}
        </Fragment>
      ))}
    </div>
  );
}

interface MonthHeaderProps {
  month: string;
  current: string;
  onChange: (month: string) => void;
}

function MonthHeader({ month, current, onChange }: Readonly<MonthHeaderProps>) {
  const { t } = useTranslation();
  const monthName = useMonthName();
  const previousRef = useRef<HTMLButtonElement>(null);

  function showCurrent() {
    onChange(current);
    previousRef.current?.focus();
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h1
        aria-live="polite"
        className="min-w-0 font-serif text-stat-lg font-display wrap-break-word lining-nums first-letter:uppercase"
      >
        {monthName(month)}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label={t("dashboard.month.label")}
          className="flex items-center gap-1"
        >
          <span
            className={cn(
              "transition-reveal duration-base ease-out-expo motion-reduce:transition-none",
              month === current && "invisible translate-x-2 opacity-0",
            )}
          >
            <Button type="button" variant="outline" onClick={showCurrent}>
              {t("dashboard.month.current")}
            </Button>
          </span>
          <MonthStepButtons
            month={month}
            latest={current}
            previousLabel={t("dashboard.month.previous")}
            nextLabel={t("dashboard.month.next")}
            previousRef={previousRef}
            focusableWhenDisabled
            onChange={onChange}
          />
        </div>
        <Link
          to="/profile"
          search={{ section: "dashboard" }}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <SlidersHorizontal />
          {t("dashboard.layout.chooseCards")}
        </Link>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate({ from: "/dashboard" });
  const search = useSearch({ from: "/dashboard" });
  const current = currentMonthKey(useTodayDate());
  const month = search.month ?? current;
  const [shown, stale] = useDeferredParams({ month });

  function choose(next: string) {
    void navigate({ search: { month: next === current ? undefined : next } });
  }

  const stepped = useDebouncedDraft(month, choose, MONTH_STEP_WAIT);

  return (
    <div className="space-y-6">
      <DocumentTitle title={t("nav.dashboard")} />
      <MonthHeader month={stepped.draft} current={current} onChange={stepped.change} />

      <StaleRegion stale={stale} className="space-y-6">
        <QueryBoundary
          fallback={<DashboardSkeleton />}
          errorSubject={t("dashboard.layout.subject")}
        >
          <DashboardContent
            month={shown.month}
            monthClose={
              shown.month === current ? (
                <MonthClosePrompt />
              ) : (
                <MonthCloseLine month={shown.month} />
              )
            }
          />
        </QueryBoundary>
      </StaleRegion>
    </div>
  );
}
