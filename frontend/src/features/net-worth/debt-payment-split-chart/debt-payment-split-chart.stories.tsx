import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import {
  linearSchedule,
  mortgageSchedule,
  mortgageScheduleWithExtra,
  zeroRateSchedule,
} from "@/storybook/fixtures";
import { DebtPaymentSplitChart } from "./debt-payment-split-chart";

const meta = preview.meta({
  title: "Features/NetWorth/DebtPaymentSplitChart",
  component: DebtPaymentSplitChart,
  args: { plan: mortgageSchedule.plan },
  decorators: [withWidth("wide")],
});

export const Default = meta.story();

export const Linear = meta.story({ args: { plan: linearSchedule.plan } });

export const ZeroRate = meta.story({ args: { plan: zeroRateSchedule.plan } });

export const WithOverpayments = meta.story({
  args: { plan: mortgageScheduleWithExtra.withExtra ?? mortgageSchedule.plan },
});
