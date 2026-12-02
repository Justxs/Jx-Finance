import preview from "#.storybook/preview";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { trackedMortgage } from "@/storybook/fixtures";
import { DebtPayments } from "./debt-payments";

const meta = preview.meta({
  title: "Features/NetWorth/DebtPayments",
  component: DebtPayments,
  args: { debt: trackedMortgage },
  parameters: { tanstack: { router: storyRouter("/net-worth/debts/$debtId") } },
  decorators: [withWidth("panel")],
});

export const Default = meta.story();

export const LinkingPayments = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Link payments" }));
    const body = within(document.body);
    const [first] = await body.findAllByRole("checkbox");
    await userEvent.click(first!);
    await userEvent.click(body.getByRole("button", { name: /link 1 payment/i }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
  },
});
