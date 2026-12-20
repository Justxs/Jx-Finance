import { useId } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAxisDateTick, useAxisMoney, useIsoDate } from "@/hooks/use-formatters";
import { parseIso } from "@/lib/calendar";
import { ChartDataTable } from "./chart-data-table";
import { ChartLegend } from "./chart-legend";
import { CHART_HEIGHT } from "./chart-skeleton";
import { axisProps, chartActiveDot, chartCursor, chartGrid } from "./chart-theme";
import { type ChartSeries, ChartTooltip } from "./chart-tooltip";

const SHORT_SPAN_MS = 92 * 24 * 60 * 60 * 1000;

const X_AXES = {
  date: { dataKey: "date", marginRight: 24, minTickGap: 48, interval: undefined },
  day: {
    dataKey: "day",
    marginRight: 12,
    minTickGap: 24,
    interval: "preserveStartEnd",
  },
} as const;

function strokePattern(item: TimeSeriesLine) {
  if (item.shape === "dotted") {
    return "1.5 3";
  }
  return item.comparison || item.shape === "dashed" ? "4 3" : undefined;
}

type TimeSeriesPoint = Readonly<Record<string, string | number | undefined>>;

export interface TimeSeriesLine extends ChartSeries {
  comparison?: boolean;
  markers?: boolean;
}

interface Props {
  data: readonly TimeSeriesPoint[];
  series: readonly TimeSeriesLine[];
  ariaLabel: string;
  legend?: boolean;
  zeroLine?: boolean;
  yDomain?: ["auto", "auto"];
  xAxis?: keyof typeof X_AXES;
  curve?: "monotone" | "stepAfter";
  formatLabel?: (label: string) => string;
  currency?: string;
}

export function TimeSeriesLineChart({
  data,
  series,
  ariaLabel,
  legend = false,
  zeroLine = false,
  yDomain,
  xAxis = "date",
  curve = "monotone",
  formatLabel,
  currency,
}: Readonly<Props>) {
  const axisMoney = useAxisMoney();
  const formatDate = useIsoDate();
  const axis = X_AXES[xAxis];
  const tableId = useId();
  const fillId = `${tableId.replaceAll(/[^a-zA-Z0-9]/g, "")}-fill`;

  const first = parseIso(String(data[0]?.date ?? ""));
  const last = parseIso(String(data.at(-1)?.date ?? ""));
  const shortSpan = first && last ? last.getTime() - first.getTime() < SHORT_SPAN_MS : false;
  const formatTick = useAxisDateTick(shortSpan);

  const lines = series.toSorted(
    (a, b) => Number(Boolean(b.comparison)) - Number(Boolean(a.comparison)),
  );
  const lead = series[0];
  const filled = lead && !lead.comparison && !lead.markers && strokePattern(lead) === undefined;
  const swatchSeries = series.map((item) =>
    item.comparison && item.shape !== "dotted" ? { ...item, shape: "dashed" as const } : item,
  );

  const chart = (
    <>
      <div role="img" aria-label={ariaLabel} aria-describedby={tableId}>
        <ComposedChart
          responsive
          width="100%"
          height={CHART_HEIGHT}
          accessibilityLayer={false}
          data={data}
          margin={{ top: 8, right: axis.marginRight, bottom: 0, left: 0 }}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lead?.color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={lead?.color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid {...chartGrid} />
          <XAxis
            {...axisProps}
            dataKey={axis.dataKey}
            tickFormatter={xAxis === "date" ? (value) => formatTick(String(value)) : undefined}
            minTickGap={axis.minTickGap}
            interval={axis.interval}
            tickMargin={8}
          />
          <YAxis
            {...axisProps}
            domain={yDomain}
            tickFormatter={(value) => axisMoney.format(Number(value), currency)}
            tickCount={5}
            width="auto"
          />
          <Tooltip
            cursor={chartCursor}
            content={
              <ChartTooltip
                series={swatchSeries}
                formatLabel={formatLabel ?? formatDate}
                currency={currency}
              />
            }
            isAnimationActive={false}
            offset={12}
          />
          {zeroLine ? <ReferenceLine y={0} stroke="var(--rule)" /> : null}
          {filled ? (
            <Area
              isAnimationActive={false}
              type={curve}
              dataKey={lead.key}
              stroke="none"
              fill={`url(#${fillId})`}
              activeDot={false}
              tooltipType="none"
            />
          ) : null}
          {lines.map((item) => (
            <Line
              key={item.key}
              isAnimationActive={false}
              type={curve}
              dataKey={item.key}
              stroke={item.markers ? "none" : item.color}
              strokeWidth={item === series[0] ? 3 : 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={strokePattern(item)}
              dot={
                item.markers
                  ? { r: 4, fill: item.color, stroke: "var(--background)", strokeWidth: 2 }
                  : false
              }
              activeDot={item.comparison ? false : { ...chartActiveDot, fill: item.color }}
            />
          ))}
        </ComposedChart>
      </div>
      <ChartDataTable
        id={tableId}
        caption={ariaLabel}
        data={data}
        labelKey={axis.dataKey}
        series={swatchSeries}
        formatLabel={formatLabel ?? (xAxis === "date" ? formatDate : undefined)}
        currency={currency}
      />
    </>
  );

  if (!legend) {
    return chart;
  }

  return (
    <div className="space-y-3">
      <ChartLegend series={swatchSeries} />
      {chart}
    </div>
  );
}
