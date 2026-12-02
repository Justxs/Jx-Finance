import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import { Rows } from "@/components/ui/rows/rows";
import { CategoryIcon } from "@/lib/category-icons";
import { familyHousehold } from "@/storybook/fixtures";
import { NamedRow } from "./named-row";

const meta = preview.meta({
  title: "Components/NamedRow",
  component: NamedRow,
  args: {
    name: "Atostogos",
    scope: "personal",
    householdId: null,
    onEdit: fn(),
    onDelete: fn(),
    deletePending: false,
    deleteDisabled: false,
  },
  render: (args) => (
    <div className="w-[min(32rem,calc(100vw-3rem))]">
      <Rows>
        <NamedRow {...args} />
      </Rows>
    </div>
  ),
});

export const Default = meta.story();

export const Shared = meta.story({
  args: { scope: "shared", householdId: familyHousehold.id },
});

export const SharedHouseholdMissing = meta.story({
  args: { scope: "shared", householdId: null },
});

export const WithIcon = meta.story({
  args: {
    name: "Maistas",
    leading: <CategoryIcon icon="shopping-bag" className="shrink-0 text-muted-foreground" />,
  },
});

export const LongName = meta.story({
  args: { name: "Namų ūkio prekės, remontas ir sodo priežiūra šį sezoną" },
});

export const DeletePending = meta.story({
  args: { deletePending: true, deleteDisabled: true },
});

export const DeleteDisabled = meta.story({ args: { deleteDisabled: true } });
