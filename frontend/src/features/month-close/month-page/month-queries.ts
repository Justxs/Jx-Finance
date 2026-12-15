import { type QueryClient, noop } from "@tanstack/react-query";
import {
  getAccountsSuspenseQueryOptions,
  getCategoriesSuspenseQueryOptions,
  getMonthCloseYearSuspenseQueryOptions,
  getMonthReviewSuspenseQueryOptions,
  getRecurringBillsSuspenseQueryOptions,
  getTransactionsSuspenseQueryOptions,
} from "@/api/generated";
import type { MonthCloseMonthStatus, TransactionsParams } from "@/api/generated/model";
import {
  latestEndedMonth,
  monthBounds,
  monthDate,
  monthKeyOfIso,
  todayDate,
  yearOf,
} from "@/lib/calendar";
import { warm } from "@/lib/route-prefetch";

const UNCATEGORIZED_SHOWN = 20;

export function uncategorizedParams(month: string): TransactionsParams {
  return {
    page: 1,
    pageSize: UNCATEGORIZED_SHOWN,
    sort: "date",
    direction: "asc",
    ...monthBounds(monthDate(month)),
    uncategorized: true,
  };
}

export function latestYearParams(latest: string) {
  return { year: yearOf(latest) };
}

export function defaultMonth(months: readonly MonthCloseMonthStatus[], latest: string) {
  const waiting = months
    .filter((entry) => entry.status === "open" || entry.status === "closedChanged")
    .map((entry) => monthKeyOfIso(entry.month))
    .filter((key) => key <= latest)
    .toSorted((left, right) => left.localeCompare(right));
  return waiting.at(-1) ?? latest;
}

function warmMonth(queryClient: QueryClient, month: string) {
  warm(queryClient, getMonthReviewSuspenseQueryOptions(month));
  warm(queryClient, getAccountsSuspenseQueryOptions());
  warm(queryClient, getCategoriesSuspenseQueryOptions());
  warm(queryClient, getTransactionsSuspenseQueryOptions(uncategorizedParams(month)));
  warm(queryClient, getRecurringBillsSuspenseQueryOptions());
}

export function warmMonthPage(queryClient: QueryClient, month: string | undefined) {
  if (month) {
    warmMonth(queryClient, month);
    return;
  }
  const latest = latestEndedMonth(todayDate());
  void queryClient
    .query({
      ...getMonthCloseYearSuspenseQueryOptions(latestYearParams(latest)),
      staleTime: Infinity,
    })
    .then((year) => warmMonth(queryClient, defaultMonth(year.months, latest)), noop);
}
