import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMonthReviewSuspense } from "@/api/generated";
import type { MonthReviewResponse } from "@/api/generated/model";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog/confirm-delete-dialog";
import { FormError } from "@/components/form-error/form-error";
import { QueryBoundary } from "@/components/query-boundary/query-boundary";
import { SignedAmount } from "@/components/signed-amount/signed-amount";
import { Button, buttonVariants } from "@/components/ui/button/button";
import { Section, SectionTitle } from "@/components/ui/section/section";
import { CloseChecklist } from "@/features/month-close/close-checklist/close-checklist";
import { useMonthCloser } from "@/features/month-close/close-form/use-month-closer";
import { keptShare } from "@/features/month-close/kept-share";
import { monthTitleKey, statusMarkers } from "@/features/month-close/status-markers";
import { useMonthName, usePercent } from "@/hooks/use-formatters";
import { useTodayDate } from "@/hooks/use-settings";
import { latestEndedMonth } from "@/lib/calendar";
import { attentionCount, openItemCount } from "@/lib/month-close";
import { cn } from "@/lib/utils";
import { hideMonthClosePrompt, useMonthClosePromptHidden } from "@/stores/month-close-prompt-store";

interface PanelProps {
  month: string;
  review: MonthReviewResponse;
}

function PromptPanel({ month, review }: Readonly<PanelProps>) {
  const { t } = useTranslation();
  const titleId = useId();
  const percent = usePercent();
  const monthName = useMonthName()(month);
  const closer = useMonthCloser(month, review);
  const [confirming, setConfirming] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const bodyId = useId();
  const changed = review.status === "closedChanged";
  const attention = attentionCount(review.checklist);
  const openItems = openItemCount(review.checklist);
  const marker = statusMarkers[review.status];
  const share = keptShare(review.figures.totalIncome, review.figures.net);

  let summary = t("monthClose.prompt.ready");
  if (changed) {
    summary = t("monthClose.prompt.changed");
  } else if (attention > 0) {
    summary = t("monthClose.panel.attention", { count: attention });
  }

  function close() {
    setConfirming(false);
    closer.mutate({ month, data: { note: "" } });
  }

  const reviewFirst = changed || attention > 0;
  const reviewLink = (
    <Link
      to="/reports/month"
      search={{ month }}
      className={buttonVariants({ variant: reviewFirst ? "default" : "outline" })}
    >
      {t("monthClose.prompt.review")}
    </Link>
  );

  return (
    <Section aria-labelledby={titleId} className="py-4 sm:py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          <marker.icon aria-hidden="true" className={cn("size-5 shrink-0", marker.tone)} />
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <SectionTitle id={titleId}>
              {t(`monthClose.panel.title.${monthTitleKey(review.status, attention)}`, {
                month: monthName,
              })}
            </SectionTitle>
            <p className="text-sm text-muted-foreground">{summary}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={expanded}
            aria-controls={expanded ? bodyId : undefined}
            onClick={() => setExpanded(!expanded)}
          >
            <ChevronDown
              aria-hidden="true"
              className={cn("transition-transform duration-base", expanded && "rotate-180")}
            />
            {expanded ? t("monthClose.prompt.showLess") : t("monthClose.prompt.showMore")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            tooltip={t("monthClose.prompt.hideLabel")}
            onClick={() => hideMonthClosePrompt(month)}
          >
            {t("monthClose.prompt.hide")}
          </Button>
        </div>
      </div>

      {expanded ? (
        <div id={bodyId} className="mt-4">
          {changed || attention === 0 ? null : (
            <CloseChecklist month={month} checklist={review.checklist} openOnly />
          )}

          <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t pt-4">
            <dl className="flex gap-x-8">
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t("monthClose.prompt.net", { month: monthName })}
                </dt>
                <dd className="text-xl font-bold">
                  <SignedAmount value={Number(review.figures.net)} />
                </dd>
              </div>
              {share === null ? null : (
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t(share.kept ? "monthClose.prompt.kept" : "monthClose.prompt.spent", {
                      month: monthName,
                    })}
                  </dt>
                  <dd className="text-xl font-bold tabular-nums">{percent.format(share.share)}</dd>
                </div>
              )}
            </dl>
            <div className="flex flex-wrap gap-2">
              {reviewLink}
              {changed ? null : (
                <Button
                  variant={reviewFirst ? "outline" : "default"}
                  pending={closer.isPending}
                  onClick={() => (openItems > 0 ? setConfirming(true) : close())}
                >
                  {t("monthClose.form.closeMonth", { month: monthName })}
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <FormError error={closer.error} />
      <ConfirmDeleteDialog
        target={confirming ? true : null}
        title={t("monthClose.form.confirmTitle")}
        description={t("monthClose.form.confirmDescription", { count: openItems })}
        confirmLabel={t("monthClose.form.closeAnyway")}
        destructive={false}
        onCancel={() => setConfirming(false)}
        onConfirm={close}
      />
    </Section>
  );
}

function Prompt({ month }: Readonly<{ month: string }>) {
  const review = useMonthReviewSuspense(month).data;
  if (review.status !== "open" && review.status !== "closedChanged") {
    return null;
  }
  return <PromptPanel month={month} review={review} />;
}

export function MonthClosePrompt() {
  const month = latestEndedMonth(useTodayDate());
  const hidden = useMonthClosePromptHidden(month);

  if (hidden) {
    return null;
  }

  return (
    <QueryBoundary fallback={null} error={null}>
      <Prompt month={month} />
    </QueryBoundary>
  );
}
