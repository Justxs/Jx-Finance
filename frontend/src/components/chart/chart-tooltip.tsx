import { type MoneySign, useMoney } from "@/hooks/use-formatters";
import { cn } from "@/lib/utils";

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  sign?: MoneySign;
  tone?: string;
  shape?: "bar" | "dot" | "line" | "dashed" | "dotted";
}

interface TooltipEntry {
  dataKey?: string | number | ((entry: unknown) => unknown);
  value?: unknown;
}

interface Props {
  active?: boolean;
  label?: unknown;
  payload?: readonly TooltipEntry[];
  series: readonly ChartSeries[];
  formatLabel?: (label: string) => string;
  summaryKey?: string;
  currency?: string;
}

const SWATCH_SHAPES = {
  bar: "size-2.5 rounded-[3px] bg-(--swatch-color)",
  dot: "size-2.5 rounded-full bg-(--swatch-color)",
  line: "h-1 w-3.5 rounded-full bg-(--swatch-color)",
  dashed: "h-0.5 w-3.5 bg-dashed-swatch",
  dotted: "h-0.5 w-3.5 bg-dotted-swatch",
} as const;

export function formatSeriesValue(
  money: ReturnType<typeof useMoney>,
  item: ChartSeries,
  amount: number,
  currency?: string,
) {
  return item.sign
    ? money.formatSigned(amount, item.sign, currency)
    : money.format(amount, currency);
}

export function ChartSwatch({ series }: Readonly<{ series: ChartSeries }>) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block shrink-0", SWATCH_SHAPES[series.shape ?? "bar"])}
      style={{ "--swatch-color": series.color }}
    />
  );
}

export function ChartTooltip({
  active,
  label,
  payload,
  series,
  formatLabel,
  summaryKey,
  currency,
}: Readonly<Props>) {
  const money = useMoney();

  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const values = new Map(
    payload
      .filter((entry) => entry.value !== undefined && entry.value !== null)
      .map((entry) => [String(entry.dataKey), Number(entry.value)]),
  );
  const rows = series.filter((item) => values.has(item.key));
  const text = typeof label === "string" || typeof label === "number" ? String(label) : "";

  return (
    <div className="min-w-44 rounded-lg border-2 border-edge bg-popover px-3 py-2.5 text-popover-foreground shadow-pop">
      <p className="text-xs font-medium text-muted-foreground">
        {formatLabel ? formatLabel(text) : text}
      </p>
      <dl className="mt-1.5 space-y-1 text-sm">
        {rows.map((item) => (
          <div
            key={item.key}
            className={cn(
              "flex items-center gap-2",
              item.key === summaryKey && "mt-1.5 border-t border-rule pt-1.5",
            )}
          >
            <ChartSwatch series={item} />
            <dt className="text-muted-foreground">{item.label}</dt>
            <dd
              className={cn("ml-auto pl-4 font-semibold whitespace-nowrap tabular-nums", item.tone)}
            >
              {formatSeriesValue(money, item, values.get(item.key) ?? 0, currency)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
