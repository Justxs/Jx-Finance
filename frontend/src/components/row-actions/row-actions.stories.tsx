import preview from "#.storybook/preview";
import { Copy } from "lucide-react";
import { expect, fn } from "storybook/test";
import { chooseMenuItem } from "@/storybook/interactions";
import { RowActions } from "./row-actions";

const meta = preview.meta({
  title: "Components/RowActions",
  component: RowActions,
  args: {
    label: "Groceries",
    onEdit: fn(),
    onDelete: fn(),
  },
});

export const Default = meta.story();

export const DeleteOnly = meta.story({ args: { onEdit: undefined } });

export const Deleting = meta.story({
  args: { deletePending: true, deleteDisabled: true },
});

export const Archive = meta.story({ args: { removeKind: "archive" } });

export const Large = meta.story({ args: { size: "icon" } });

export const Collapsed = meta.story({
  args: {
    actions: [{ icon: Copy, label: "Duplicate", onSelect: fn() }],
  },
  play: async ({ args, canvas }) => {
    await chooseMenuItem(canvas.getByRole("button", { name: "Actions: Groceries" }), "Edit");
    await expect(args.onEdit).toHaveBeenCalledOnce();
    await expect(canvas.queryByRole("button", { name: "Edit: Groceries" })).toBeNull();
  },
});

export const CollapsedDeleting = meta.story({
  args: {
    ...Collapsed.input.args,
    deletePending: true,
    deleteDisabled: true,
  },
});
