import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import { DashboardSection } from "./dashboard-section";

const meta = preview.meta({
  title: "Features/Dashboard/DashboardSection",
  component: DashboardSection,
  decorators: [withWidth("column")],
  args: {
    title: "Budgets this month",
    children: <p className="text-sm text-muted-foreground">Section content.</p>,
  },
});

export const Default = meta.story();

export const WithLink = meta.story({
  args: { to: "/budgets", linkLabel: "Budgets" },
});

export const LongTitle = meta.story({
  args: {
    title: "Mokėtina per artimiausius šešis mėnesius pagal kiekvieną sąskaitą",
    to: "/recurring-bills",
    linkLabel: "Periodiniai mokėjimai",
  },
});
