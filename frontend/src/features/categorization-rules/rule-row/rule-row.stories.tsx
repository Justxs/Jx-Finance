import preview from "#.storybook/preview";
import { expect, fn } from "storybook/test";
import { Rows } from "@/components/ui/rows/rows";
import { nameById } from "@/lib/options";
import { withWidth } from "@/storybook/decorators";
import { accounts, categories, categorizationRules, tags } from "@/storybook/fixtures";
import { RuleRow } from "./rule-row";

const meta = preview.meta({
  title: "Features/CategorizationRules/RuleRow",
  component: RuleRow,
  decorators: [withWidth("panel")],
  args: {
    rule: categorizationRules[2]!,
    total: categorizationRules.length,
    accountNames: nameById(accounts),
    categoryNames: nameById(categories),
    tagNames: nameById(tags),
    deletePending: false,
    deleteDisabled: false,
    onMove: fn(),
    onEdit: fn(),
    onDelete: fn(),
  },
  render: (args) => (
    <Rows>
      <RuleRow {...args} />
    </Rows>
  ),
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/IGNITIS/)).toBeInTheDocument();
  },
});

export const First = meta.story({
  args: { rule: categorizationRules[0]! },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /^(move up|pakelti):/i })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: /^(move down|nuleisti):/i })).toBeEnabled();
  },
});

export const Last = meta.story({
  args: { rule: categorizationRules[4]! },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /^(move down|nuleisti):/i })).toBeDisabled();
  },
});

export const WithAmountRange = meta.story({
  args: { rule: categorizationRules[3]! },
});

export const DeletePending = meta.story({
  args: { deletePending: true, deleteDisabled: true },
});
