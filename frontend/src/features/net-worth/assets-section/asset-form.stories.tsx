import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getCreateAssetMockHandler } from "@/api/generated/net-worth/net-worth.msw";
import { withWidth } from "@/storybook/decorators";
import { assets, familyHousehold, sharedAsset } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { AssetForm } from "./asset-form";

const car = assets[1]!;

const meta = preview.meta({
  title: "Features/NetWorth/AssetForm",
  component: AssetForm,
  args: { onClose: fn() },
  decorators: [withWidth("dialog")],
});

export const Default = meta.story();

export const Filled = meta.story({
  play: async ({ canvas }) => {
    const fields = canvas.getAllByRole("textbox");
    await userEvent.type(fields[0]!, "Three-room apartment in Zirmunai, 68 square metres");
    await userEvent.type(fields[1]!, "145000.00");
  },
});

export const ValidationErrors = meta.story({
  play: async ({ canvas }) => {
    const fields = canvas.getAllByRole("textbox");
    await userEvent.type(fields[0]!, "x");
    await userEvent.clear(fields[0]!);
    await userEvent.type(fields[1]!, "12,3,4");
  },
});

export const WithDepreciation = meta.story({
  play: async ({ canvas }) => {
    const fields = canvas.getAllByRole("textbox");
    await userEvent.type(fields[0]!, "Toyota Corolla 2021");
    await userEvent.type(fields[1]!, "18000.00");
    await userEvent.click(canvas.getByRole("checkbox", { name: /loses value/i }));
    await userEvent.type(canvas.getByLabelText(/useful life, years/i), "8");
    await userEvent.type(canvas.getByLabelText(/residual value/i), "3000");
    await expect(await canvas.findByText(/loses .*156\.25.* a month/i)).toBeVisible();
  },
});

export const EditingDepreciation = meta.story({
  args: { editing: car },
});

export const SubmitPending = meta.story({
  parameters: withHandlers(getCreateAssetMockHandler(pending)),
  play: async ({ canvas }) => {
    const fields = canvas.getAllByRole("textbox");
    await fireEvent.change(fields[0]!, {
      target: { value: "Three-room apartment in Zirmunai, 68 square metres" },
    });
    await fireEvent.change(fields[1]!, { target: { value: "145000.00" } });
    await userEvent.click(canvas.getByRole("button", { name: /^(add|pridėti)$/i }));
  },
});

export const DepreciationServerError = meta.story({
  parameters: withHandlers(
    getCreateAssetMockHandler(
      failWith({
        status: 400,
        title: "One or more validation errors occurred.",
        errors: [
          {
            name: "depreciation.lifeMonths",
            reason: "Useful life is out of range.",
          },
        ],
      }),
    ),
  ),
  play: async ({ canvas }) => {
    const fields = canvas.getAllByRole("textbox");
    await userEvent.type(fields[0]!, "Toyota Corolla 2021");
    await userEvent.type(fields[1]!, "18000.00");
    await userEvent.click(canvas.getByRole("checkbox", { name: /loses value/i }));
    const life = canvas.getByLabelText(/useful life, years/i);
    await userEvent.type(life, "8");
    await userEvent.click(canvas.getByRole("button", { name: /^(add|pridėti)$/i }));
    await waitFor(() => expect(life).toHaveAttribute("aria-invalid", "true"));
    await expect(canvas.getByText("Useful life is out of range.")).toBeVisible();
    await expect(canvas.queryByRole("alert")).toBeNull();
  },
});

export const SharedWithHousehold = meta.story({
  args: { editing: sharedAsset },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("combobox", { name: "Visibility" })).toHaveTextContent(
      "Shared",
    );
    await expect(canvas.getByRole("combobox", { name: "Household" })).toHaveTextContent(
      familyHousehold.name,
    );
  },
});
