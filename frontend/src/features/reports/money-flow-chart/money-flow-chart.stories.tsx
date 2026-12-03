import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import { type MoneyFlowKind, moneyFlowGraph } from "@/features/reports/money-flow/money-flow-graph";
import { withWidth } from "@/storybook/decorators";
import { reportSummaryMonth } from "@/storybook/fixtures";
import { MoneyFlowChart } from "./money-flow-chart";

const flowLabels: Record<MoneyFlowKind, string> = {
  income: "",
  expense: "",
  hub: "Money in",
  other: "Other",
  moneyBack: "Money back",
  fromSavings: "From savings",
  saved: "Saved",
};

const graph = moneyFlowGraph(reportSummaryMonth);

const meta = preview.meta({
  title: "Features/Reports/MoneyFlowChart",
  component: MoneyFlowChart,
  args: {
    nodes: graph.nodes.map((node) => ({
      ...node,
      label: node.label || flowLabels[node.kind],
    })),
    links: graph.links,
    moneyBack: graph.moneyBack,
    onSelect: fn(),
  },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();
