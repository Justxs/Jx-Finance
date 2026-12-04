import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  getNetWorthHistorySuspenseQueryOptions,
  getReportSummarySuspenseQueryOptions,
} from "@/api/generated";
import { ReportComparisonMode } from "@/api/generated/model";
import { reportParams } from "@/features/reports/report-queries";
import { ReportsPage } from "@/features/reports/reports-page/reports-page";
import { ReportsPending } from "@/features/reports/reports-page/reports-page-pending";
import { todayDate } from "@/lib/calendar";
import { warm } from "@/lib/route-prefetch";
import { optionalParam } from "@/lib/search-schema";
import { readShare, withShare } from "@/stores/my-share-store";

export const reportsSearchSchema = z.object({
  dateFrom: optionalParam(z.string()),
  dateTo: optionalParam(z.string()),
  comparison: optionalParam(z.enum(ReportComparisonMode)),
});

export const Route = createFileRoute("/reports")({
  validateSearch: reportsSearchSchema,
  loaderDeps: ({ search }) => ({
    dateFrom: search.dateFrom,
    dateTo: search.dateTo,
    comparison: search.comparison,
  }),
  loader: ({ context: { queryClient }, deps }) => {
    warm(
      queryClient,
      getReportSummarySuspenseQueryOptions(withShare(reportParams(deps, todayDate()), readShare())),
    );
    warm(queryClient, getNetWorthHistorySuspenseQueryOptions());
  },
  component: ReportsPage,
  pendingComponent: ReportsPending,
});
