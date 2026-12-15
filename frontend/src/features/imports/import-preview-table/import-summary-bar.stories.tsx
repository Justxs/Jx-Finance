import preview from "#.storybook/preview";
import { toast } from "sonner";
import { expect, fn, userEvent } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { categories, importPreviewRows, transactionGroups } from "@/storybook/fixtures";
import { chooseOption } from "@/storybook/interactions";
import { ImportSummaryBar, NO_GROUP } from "./import-summary-bar";
import { toPreviewRows } from "./preview-rows";

const rows = toPreviewRows(importPreviewRows);

const meta = preview.meta({
  title: "Features/Imports/ImportSummaryBar",
  component: ImportSummaryBar,
  parameters: { layout: "fullscreen" },
  args: {
    rows,
    categories,
    groups: transactionGroups,
    group: NO_GROUP,
    onApplyCategory: (category) => toast.message(`Apply ${category.name}`),
    onGroupChange: fn(),
  },
  decorators: [withWidth("p-6 lg:p-10")],
});

export const Default = meta.story();

const manyCurrencies = ["eur", "usd", "gbp", "huf", "jpy", "pln", "idr"] as const;

export const ManyCurrenciesHugeNets = meta.story({
  args: {
    rows: manyCurrencies.map((currency, index) => ({
      ...rows[index % rows.length]!,
      currency,
      amount: (1234567890.12 * (index + 1)).toFixed(2),
      selected: true,
    })),
  },
  decorators: [withWidth("card")],
  play: async ({ canvas }) => {
    const nets = canvas.getByText("Net of selected").parentElement!;
    await expect(nets.querySelectorAll(".whitespace-nowrap")).toHaveLength(manyCurrencies.length);
  },
});

export const NothingSelected = meta.story({
  args: { rows: rows.map((row) => ({ ...row, selected: false })) },
});

export const EverythingSelected = meta.story({
  args: { rows: rows.map((row) => ({ ...row, selected: true })) },
});

export const PositiveNet = meta.story({
  args: {
    rows: rows.map((row) => ({ ...row, selected: row.type === "income" })),
  },
});

export const NoCategories = meta.story({ args: { categories: [] } });

export const Disabled = meta.story({ args: { disabled: true } });

export const ChoosingANewGroup = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Category and group" }));
    await chooseOption(
      canvas.getByRole("combobox", {
        name: "Put the selected rows in a group",
      }),
      "New group",
    );
    await expect(args.onGroupChange).toHaveBeenCalledWith({
      groupId: "new",
      name: "",
    });
  },
});

export const NamingANewGroup = meta.story({
  args: { group: { groupId: "new", name: "Kelionė į Rygą" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Group name" })).toHaveValue("Kelionė į Rygą");
  },
});

export const NoGroupsYet = meta.story({ args: { groups: [] } });
