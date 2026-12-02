import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getInviteMemberMockHandler } from "@/api/generated/households/households.msw";
import { Modal } from "@/components/modal";
import { Card } from "@/components/ui/card/card";
import { storyRouter } from "@/storybook/decorators";
import { alreadyInvitedProblem, familyHousehold } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { InviteMemberForm } from "./invite-member-form";

const meta = preview.meta({
  title: "Features/Households/InviteMemberForm",
  component: InviteMemberForm,
  parameters: { tanstack: { router: storyRouter("/households") } },
  args: { householdId: familyHousehold.id ?? "", onClose: fn() },
  render: (args) => (
    <Card className="w-[36rem] max-w-full p-6">
      <InviteMemberForm {...args} />
    </Card>
  ),
});

export const Default = meta.story();

export const Narrow = meta.story({
  render: (args) => (
    <Card className="w-72 p-4">
      <InviteMemberForm {...args} />
    </Card>
  ),
});

export const InModal = meta.story({
  render: (args) => (
    <Modal open onOpenChange={fn()} title="Invite a member">
      <InviteMemberForm {...args} />
    </Modal>
  ),
});

export const InvitedAfterSubmit = meta.story({
  play: async ({ args, canvas }) => {
    await expect(
      canvas.getByText("They join once they accept the invitation on their Households page."),
    ).toBeVisible();
    await fireEvent.change(canvas.getByLabelText("Email"), {
      target: { value: "partner@example.lt" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Invite" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const AlreadyInvitedAfterSubmit = meta.story({
  parameters: withHandlers(getInviteMemberMockHandler(failWith(alreadyInvitedProblem))),
  play: async ({ args, canvas }) => {
    await fireEvent.change(canvas.getByLabelText("Email"), {
      target: { value: "partner@example.lt" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Invite" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("This already exists.");
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const PendingAfterSubmit = meta.story({
  parameters: withHandlers(getInviteMemberMockHandler(pending)),
});
