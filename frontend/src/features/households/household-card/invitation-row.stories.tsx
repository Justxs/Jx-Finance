import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { Rows } from "@/components/ui/rows/rows";
import { pendingInvitations } from "@/storybook/fixtures";
import { InvitationRow } from "./invitation-row";

const meta = {
  title: "Features/Households/InvitationRow",
  component: InvitationRow,
  parameters: { route: "/households" },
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
} satisfies Meta<typeof InvitationRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvas }) => {
    await expect(canvas.getByText("Waiting for an answer")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /Withdraw/ }));
    await expect(args.onWithdraw).toHaveBeenCalled();
  },
};

export const AsOwner: Story = {
  args: { invitation: { ...pendingInvitations[0]!, role: "owner" } },
};

export const Withdrawing: Story = { args: { withdrawPending: true, withdrawDisabled: true } };

export const LongEmailNarrow: Story = {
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
};
