import type { ReactNode } from "react";
import { Section } from "@/components/ui/section/section";
import { TextSkeleton } from "@/components/ui/skeleton/skeleton";
import { SplitColumns } from "@/components/ui/split-columns/split-columns";
import { EMPTY_VALUE, type MoneySign, useMoney } from "@/hooks/use-formatters";
import { gainTone } from "@/lib/tone";
import { cn } from "@/lib/utils";

interface SummaryStat {
  label: string;
  value: string | undefined;
  text?: string;
  tone?: string;
  lead?: boolean;
  sign?: MoneySign;
  detail?: string;
  note?: ReactNode;
}

interface Props {
  items: readonly SummaryStat[];
  currency?: string;
  className?: string;
}

function restGrid(count: number) {
  return cn(
    "grid min-w-0 gap-y-4",
    count === 4
      ? "grid-cols-1 gap-x-4 sm:gap-x-8 @min-[17rem]:grid-cols-2"
      : "grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-x-8",
  );
}

function toneOf(item: SummaryStat) {
  if (item.tone !== undefined || item.sign !== "auto" || item.value === undefined) {
    return item.tone;
  }
  return gainTone(Number(item.value));
}

export function SummaryStats({ items, currency, className }: Readonly<Props>) {
  const money = useMoney();
  const lead = items.find((item) => item.lead) ?? items[0];
  const rest = items.filter((item) => item !== lead);

  function formatValue(item: SummaryStat) {
    if (item.text !== undefined) {
      return item.text;
    }
    if (item.value === undefined) {
      return EMPTY_VALUE;
    }

    const amount = Number(item.value);
    return item.sign
      ? money.formatSigned(amount, item.sign, currency)
      : money.format(amount, currency);
  }

  return (
    <Section
      as={SplitColumns}
      className={cn(
        "@container gap-y-6",
        rest.length === 4 ? "lg:items-start" : "lg:items-end",
        className,
      )}
    >
      {lead ? (
        <dl className="min-w-0">
          <dt className="text-sm text-muted-foreground">{lead.label}</dt>
          <dd
            className={cn(
              "mt-1 max-w-full font-serif text-page-title font-display lining-nums tabular-nums sm:text-stat",
              lead.text === undefined ? "whitespace-nowrap" : "wrap-break-word",
              toneOf(lead),
            )}
          >
            {formatValue(lead)}
          </dd>
          {lead.detail ? (
            <dd className="mt-1.5 text-sm text-muted-foreground">{lead.detail}</dd>
          ) : null}
          {lead.note ? <dd className="mt-1.5">{lead.note}</dd> : null}
        </dl>
      ) : null}
      <dl className={restGrid(rest.length)}>
        {rest.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-sm text-muted-foreground">{item.label}</dt>
            <dd
              className={cn(
                "mt-0.5 text-xl font-bold tabular-nums",
                item.text === undefined ? "whitespace-nowrap" : "wrap-break-word",
                toneOf(item),
              )}
            >
              {formatValue(item)}
            </dd>
            {item.detail ? (
              <dd className="mt-0.5 text-xs text-muted-foreground tabular-nums">{item.detail}</dd>
            ) : null}
            {item.note ? <dd className="mt-1">{item.note}</dd> : null}
          </div>
        ))}
      </dl>
    </Section>
  );
}

export function SummaryStatsSkeleton({
  items = 2,
  className,
}: Readonly<{ items?: number; className?: string }>) {
  return (
    <Section
      as={SplitColumns}
      data-slot="summary-stats-skeleton"
      aria-hidden="true"
      className={cn("@container gap-y-6 lg:items-end", className)}
    >
      <div className="min-w-0">
        <TextSkeleton size="sm" />
        <TextSkeleton size="stat" className="mt-1" width="w-52" />
      </div>
      <div className={restGrid(items)}>
        {Array.from({ length: items }, (_, index) => (
          <div key={index} className="min-w-0">
            <TextSkeleton size="sm" width="w-28" />
            <TextSkeleton size="xl" className="mt-0.5" />
          </div>
        ))}
      </div>
    </Section>
  );
}
