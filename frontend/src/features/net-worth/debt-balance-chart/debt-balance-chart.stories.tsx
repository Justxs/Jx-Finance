import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import {
  mortgageSchedule,
  mortgageScheduleWithExtra,
  zeroRateSchedule,
} from "@/storybook/fixtures";
import { DebtBalanceChart } from "./debt-balance-chart";

const meta = preview.meta({
  title: "Features/NetWorth/DebtBalanceChart",
  component: DebtBalanceChart,
  args: { plan: mortgageSchedule.plan, withExtra: null, currency: "eur" },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();

export const WithOverpayments = meta.story({
  args: { withExtra: mortgageScheduleWithExtra.withExtra },
});

export const ZeroRate = meta.story({
  args: { plan: zeroRateSchedule.plan },
});
