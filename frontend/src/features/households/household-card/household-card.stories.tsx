import preview from "#.storybook/preview";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import {
  getLeaveHouseholdMockHandler,
  getRemoveMemberMockHandler,
  getUpdateHouseholdMockHandler,
  getWithdrawInvitationMockHandler,
} from "@/api/generated/households/households.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import {
  familyHousehold,
  gardenHousehold,
  householdMembers,
  pendingInvitations,
} from "@/storybook/fixtures";
import { pending, withHandlers } from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { HouseholdCard } from "./household-card";

const meta = preview.meta({
  title: "Features/Households/HouseholdCard",
  component: HouseholdCard,
  parameters: { tanstack: { router: storyRouter("/households") } },
  args: { household: familyHousehold },
  decorators: [withWidth("panel")],
});

export const OwnerView = meta.story();

export const MemberView = meta.story({ args: { household: gardenHousehold } });

export const LongNameOwnerView = meta.story({
  args: { household: { ...gardenHousehold, myRole: "owner" } },
});

export const SoleOwner = meta.story({
  args: { household: { ...familyHousehold, members: [householdMembers[0]!] } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: "Leave household" })).toBeNull();
  },
});

export const NoPendingInvitations = meta.story({
  args: { household: { ...familyHousehold, invitations: [] } },
});

export const NoMembers = meta.story({
  args: { household: { ...familyHousehold, members: [] } },
});

export const ManyMembers = meta.story({
  args: {
    household: {
      ...familyHousehold,
      members: Array.from({ length: 12 }, (_, index) => ({
        userId: `member-${index}`,
        email: `narys${index + 1}@example.lt`,
        displayName: `Household member ${index + 1}`,
        role: index === 0 ? ("owner" as const) : ("member" as const),
      })),
    },
  },
});

export const NarrowOwnerView = meta.story({
  args: { household: { ...gardenHousehold, myRole: "owner" } },
  decorators: [withWidth("card")],
});

export const SlowMutations = meta.story({
  parameters: withHandlers(
    getRemoveMemberMockHandler(pending),
    getUpdateHouseholdMockHandler(pending),
    getWithdrawInvitationMockHandler(pending),
    getLeaveHouseholdMockHandler(pending),
  ),
});

export const DeleteOffersUndo = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /^(delete|ištrinti): kazlauskų šeima$/i,
      }),
    );
    const dialog = await openedDialog("alertdialog");
    await expect(
      within(dialog).getByText(/you can undo this straight away|veiksmą galėsite atšaukti/i),
    ).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: /delete|ištrinti/i }));

    const undo = await screen.findByRole("button", {
      name: /^(undo|atšaukti)$/i,
    });
    await userEvent.click(undo);

    await expect(await screen.findByText(/brought back|įrašas grąžintas/i)).toBeInTheDocument();
  },
});

export const RemoveMemberAsksFirst = meta.story({
  play: async ({ canvas }) => {
    const name = householdMembers[1]!.displayName;
    await userEvent.click(canvas.getByRole("button", { name: `Delete: ${name}` }));

    const dialog = await openedDialog("alertdialog");
    await expect(within(dialog).getByText("Remove this member?")).toBeVisible();
    await expect(within(dialog).getByText(name)).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  },
});

export const OpensActivity = meta.story({
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Show activity" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(toggle);

    await expect(canvas.getByRole("button", { name: "Hide activity" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(await canvas.findByText(/changed Maxima, 42.18 EUR/u)).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Activity" })).toBeVisible();
  },
});

export const WithdrawInvitationAsksFirst = meta.story({
  play: async ({ canvas }) => {
    const email = pendingInvitations[0]!.email;
    await expect(canvas.getByText(email)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: `Withdraw: ${email}` }));

    const dialog = await openedDialog("alertdialog");
    await expect(within(dialog).getByText("Withdraw this invitation?")).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Withdraw" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  },
});

export const LeaveAsksFirst = meta.story({
  args: { household: gardenHousehold },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Leave household" }));

    const dialog = await openedDialog("alertdialog");
    await expect(within(dialog).getByText("Leave this household?")).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Leave" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  },
});

export const InvitesMember = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Invite" }));

    const dialog = await openedDialog();
    await expect(within(dialog).getByRole("heading", { name: "Invite a member" })).toBeVisible();
  },
});
