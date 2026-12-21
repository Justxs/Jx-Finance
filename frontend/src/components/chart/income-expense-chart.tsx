import { useTranslation } from "react-i18next";
import { Bar, type BarShapeProps, Line, Rectangle, ReferenceLine } from "recharts";
import { SignedAmount } from "@/components/signed-amount/signed-amount";
import { EmptyText } from "@/components/ui/empty-text/empty-text";
import { INCOME_TONE } from "@/lib/tone";
import { BarChartFrame } from "./bar-chart-frame";
import { CHART_COLOR_NEGATIVE, CHART_COLOR_POSITIVE, chartActiveDot } from "./chart-theme";
import type { ChartSeries } from "./chart-tooltip";

interface IncomeExpensePoint {
  label: string;
  income: number;
  expense: number;
  comparisonIncome?: number;
  comparisonExpense?: number;
  partial?: boolean;
}

const PARTIAL_OPACITY = 0.7;
const MIN_NET_LINE_POINTS = 6;

interface Props {
  data: readonly IncomeExpensePoint[];
  height?: number;
}

export function IncomeExpenseChart({ data, height = 280 }: Readonly<Props>) {
  const { t } = useTranslation();

  const compared = data.some((point) => point.comparisonIncome !== undefined);
  const netLine = data.length >= MIN_NET_LINE_POINTS;

  const series: ChartSeries[] = [
    {
      key: "income",
      label: t("charts.income"),
      color: CHART_COLOR_POSITIVE,
      sign: "+",
      tone: INCOME_TONE,
    },
    { key: "expense", label: t("charts.expense"), color: CHART_COLOR_NEGATIVE, sign: "−" },
    ...(compared
      ? ([
          {
            key: "comparisonIncome",
            label: t("charts.earlierIncome"),
            color: CHART_COLOR_POSITIVE,
            sign: "+",
            shape: "dashed",
          },
          {
            key: "comparisonExpense",
            label: t("charts.earlierExpense"),
            color: CHART_COLOR_NEGATIVE,
            sign: "−",
            shape: "dashed",
          },
        ] satisfies ChartSeries[])
      : []),
    ...(netLine
      ? ([
          {
            key: "net",
            label: t("charts.net"),
            color: "var(--foreground)",
            sign: "auto",
            shape: "line",
          },
        ] satisfies ChartSeries[])
      : []),
  ];

  const chartData = data.map((point) => ({ ...point, net: point.income - point.expense }));
  const showDots = chartData.length <= 16;
  const partialLabels = new Set(data.filter((point) => point.partial).map((point) => point.label));

  function partialAwareBar(props: BarShapeProps) {
    const partial = data[props.index]?.partial === true;
    return (
      <Rectangle
        {...props}
        fillOpacity={partial ? PARTIAL_OPACITY : undefined}
        stroke={partial ? props.fill : undefined}
      />
    );
  }

  function formatLabel(label: string) {
    return partialLabels.has(label) ? t("charts.soFar", { label }) : label;
  }

  if (
    chartData.every(
      (point) =>
        point.income === 0 &&
        point.expense === 0 &&
        !point.comparisonIncome &&
        !point.comparisonExpense,
    )
  ) {
    return <EmptyText>{t("charts.empty")}</EmptyText>;
  }

  const current = chartData.findLast((point) => point.partial) ?? chartData.at(-1);
  return (
    <>
      {current ? (
        <p className="mb-1 flex flex-wrap items-baseline justify-end gap-x-2 text-sm text-muted-foreground">
          {formatLabel(current.label)} · {t("charts.net")}
          <SignedAmount className="font-semibold" value={current.net} />
        </p>
      ) : null}
      <BarChartFrame
        data={chartData}
        series={series}
        ariaLabel={t("charts.trendLabel")}
        height={height}
        barCategoryGap="28%"
        barGap={2}
        summaryKey="net"
        formatLabel={partialLabels.size > 0 ? formatLabel : undefined}
      >
        <ReferenceLine y={0} stroke="var(--rule)" />
        <Bar
          isAnimationActive={false}
          maxBarSize={18}
          dataKey="income"
          fill={CHART_COLOR_POSITIVE}
          radius={[6, 6, 0, 0]}
          shape={partialAwareBar}
        />
        <Bar
          isAnimationActive={false}
          maxBarSize={18}
          dataKey="expense"
          fill={CHART_COLOR_NEGATIVE}
          radius={[6, 6, 0, 0]}
          shape={partialAwareBar}
        />
        {compared ? (
          <Line
            isAnimationActive={false}
            type="linear"
            dataKey="comparisonIncome"
            stroke={CHART_COLOR_POSITIVE}
            strokeWidth={2}
            strokeDasharray="4 3"
            dot={false}
            activeDot={{ r: 3, fill: CHART_COLOR_POSITIVE }}
          />
        ) : null}
        {compared ? (
          <Line
            isAnimationActive={false}
            type="linear"
            dataKey="comparisonExpense"
            stroke={CHART_COLOR_NEGATIVE}
            strokeWidth={2}
            strokeDasharray="4 3"
            dot={false}
            activeDot={{ r: 3, fill: CHART_COLOR_NEGATIVE }}
          />
        ) : null}
        {netLine ? (
          <Line
            isAnimationActive={false}
            type="linear"
            dataKey="net"
            stroke="var(--foreground)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={
              showDots
                ? {
                    r: 4,
                    fill: "var(--card)",
                    stroke: "var(--foreground)",
                    strokeWidth: 2.5,
                  }
                : false
            }
            activeDot={{ ...chartActiveDot, fill: "var(--foreground)" }}
          />
        ) : null}
      </BarChartFrame>
    </>
  );
}
