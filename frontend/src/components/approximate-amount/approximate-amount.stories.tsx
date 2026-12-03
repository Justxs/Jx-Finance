import preview from "#.storybook/preview";
import { ApproximateAmount } from "./approximate-amount";

const meta = preview.meta({
  title: "Components/ApproximateAmount",
  component: ApproximateAmount,
  args: { value: 1284.5, currency: "eur" },
});

export const Default = meta.story();
