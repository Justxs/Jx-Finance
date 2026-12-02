import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import { getUpdateMemberRoleMockHandler } from "@/api/generated/households/households.msw";
import { Rows } from "@/components/ui/rows/rows";
import { storyRouter } from "@/storybook/decorators";
import { familyHousehold, gardenHousehold, householdMembers } from "@/storybook/fixtures";
import { pending, withHandlers } from "@/storybook/handlers";
import { MemberRow } from "./member-row";

const meta = preview.meta({
  title: "Features/Households/MemberRow",
  component: MemberRow,
  parameters: { tanstack: { router: storyRouter("/households") } },
  args: {
    householdId: familyHousehold.id ?? "",
    member: householdMembers[1]!,
    isOwnerView: true,
    onRemove: fn(),
    removePending: false,
    removeDisabled: false,
  },
  render: (args) => (
    <Rows className="w-[36rem] max-w-full">
      <MemberRow {...args} />
    </Rows>
  ),
});

export const OwnerView = meta.story();

export const OwnerViewOfOwner = meta.story({
  args: { member: householdMembers[0]! },
});

export const MemberView = meta.story({ args: { isOwnerView: false } });

export const MemberViewOfOwner = meta.story({
  args: { isOwnerView: false, member: householdMembers[0]! },
});

export const LongNameAndEmail = meta.story({
  args: { member: gardenHousehold.members[0]! },
});

export const LongNameMemberViewNarrow = meta.story({
  args: { isOwnerView: false, member: gardenHousehold.members[0]! },
  render: (args) => (
    <Rows className="w-72">
      <MemberRow {...args} />
    </Rows>
  ),
});

export const RemovePending = meta.story({
  args: { removePending: true, removeDisabled: true },
});

export const RemoveDisabled = meta.story({ args: { removeDisabled: true } });

export const RoleChangePendingAfterSelect = meta.story({
  parameters: withHandlers(getUpdateMemberRoleMockHandler(pending)),
});
