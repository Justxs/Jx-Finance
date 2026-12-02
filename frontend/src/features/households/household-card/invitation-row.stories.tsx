import preview from "#.storybook/preview";
import { expect, fn, userEvent } from "storybook/test";
import { Rows } from "@/components/ui/rows/rows";
import { storyRouter } from "@/storybook/decorators";
import { pendingInvitations } from "@/storybook/fixtures";
import { InvitationRow } from "./invitation-row";

const meta = preview.meta({
  title: "Features/Households/InvitationRow",
  component: InvitationRow,
  parameters: { tanstack: { router: storyRouter("/households") } },
  args: {
    invitation: pendingInvitations[0]!,
    onWithdraw: fn(),
    withdrawPending: false,
    withdrawDisabled: false,
  },
  render: (args) => (
    <Rows className="w-[36rem] max-w-full">
      <InvitationRow {...args} />
    </Rows>
  ),
});

export const Default = meta.story({
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText("Waiting for an answer")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /Withdraw/ }));
    await expect(args.onWithdraw).toHaveBeenCalled();
  },
});

export const AsOwner = meta.story({
  args: { invitation: { ...pendingInvitations[0]!, role: "owner" } },
});

export const Withdrawing = meta.story({
  args: { withdrawPending: true, withdrawDisabled: true },
});

export const LongEmailNarrow = meta.story({
  args: {
    invitation: {
      ...pendingInvitations[0]!,
      email: "ona.kazlauskiene.sodininku.bendrija.azuolynas@example.lt",
    },
  },
  render: (args) => (
    <Rows className="w-72">
      <InvitationRow {...args} />
    </Rows>
  ),
});
