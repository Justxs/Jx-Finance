import preview from "#.storybook/preview";
import { expect, fn, userEvent } from "storybook/test";
import { Rows } from "@/components/ui/rows/rows";
import { RecordRow } from "./record-row";

const meta = preview.meta({
  title: "Components/RecordRow",
  component: RecordRow,
  args: {
    title: "Everyday → Savings",
    subtitle: "Sep 18, 2026 · Monthly sweep",
    amount: "€250.00",
    label: "Everyday → Savings, Sep 18, 2026",
    onEdit: fn(),
    onDelete: fn(),
    deletePending: false,
    deleteDisabled: false,
  },
  render: (args) => (
    <Rows className="w-[min(90vw,40rem)]">
      <RecordRow {...args} />
    </Rows>
  ),
});

export const Default = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: `Edit: ${args.label}` }));
    await userEvent.click(canvas.getByRole("button", { name: `Delete: ${args.label}` }));

    await expect(args.onEdit).toHaveBeenCalledOnce();
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
});

export const ReadOnly = meta.story({
  args: {
    onEdit: undefined,
    note: "Imported from the broker, so it cannot be edited.",
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: /^Edit/u })).toBeNull();
  },
});

export const Deleting = meta.story({
  args: { deletePending: true, deleteDisabled: true },
});
