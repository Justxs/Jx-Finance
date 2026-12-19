import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getUpdateConversionMockHandler } from "@/api/generated/conversions/conversions.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  brokerAccount,
  categories,
  conversionFeeSplitProblem,
  conversionRateUnavailableProblem,
  conversionReadOnlyProblem,
  conversionWithFee,
  conversionWithoutFee,
  notFoundProblem,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { type Canvas, chooseOption } from "@/storybook/interactions";
import { ConversionForm } from "./conversion-form";

const meta = preview.meta({
  title: "Features/Accounts/ConversionForm/Edit",
  component: ConversionForm,
  args: { accounts, categories, conversion: conversionWithFee, onClose: fn() },
  decorators: [withWidth("dialog")],
});

async function saveWithBought(canvas: Canvas, amount: string) {
  await fireEvent.change(canvas.getByLabelText("Bought"), {
    target: { value: amount },
  });
  await userEvent.click(canvas.getByRole("button", { name: "Save" }));
}

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Sold")).toHaveValue("2500.00");
    await expect(canvas.getByLabelText("Bought")).toHaveValue("2710.40");
    await expect(canvas.getByLabelText("Fee (optional)")).toHaveValue("2.00");
    await expect(canvas.getByRole("combobox", { name: "Fee category" })).toHaveTextContent(
      "Apsipirkimas",
    );
    await expect(canvas.getByRole("combobox", { name: "Account" })).toBeDisabled();
    await expect(canvas.getByRole("combobox", { name: "Account" })).toHaveTextContent(
      brokerAccount.name,
    );
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const WithoutFee = meta.story({
  args: { conversion: conversionWithoutFee },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Fee (optional)")).toHaveValue("");
    await expect(canvas.getByRole("combobox", { name: "Fee category" })).toBeDisabled();
  },
});

export const NoCategories = meta.story({ args: { categories: [] } });

export const ClearsTheFee = meta.story({
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByLabelText("Fee (optional)"), {
      target: { value: "" },
    });
    await waitFor(() =>
      expect(canvas.getByRole("combobox", { name: "Fee category" })).toBeDisabled(),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const AddsFeeWithCategory = meta.story({
  args: { conversion: conversionWithoutFee },
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByLabelText("Fee (optional)"), {
      target: { value: "1,50" },
    });
    const category = canvas.getByRole("combobox", { name: "Fee category" });
    await waitFor(() => expect(category).toBeEnabled());
    await chooseOption(category, "Apsipirkimas");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const RejectsSameCurrency = meta.story({
  play: async ({ canvas, args }) => {
    await chooseOption(canvas.getByRole("combobox", { name: "Bought currency" }), /^EUR/u);

    await expect(await canvas.findByText("Choose two different currencies.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByText("Choose two different currencies.")).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const Pending = meta.story({
  parameters: withHandlers(getUpdateConversionMockHandler(pending)),
  play: async ({ canvas }) => {
    await saveWithBought(canvas, "2712");

    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Save" })).toHaveAttribute("aria-busy", "true"),
    );
  },
});

export const FeeWasSplitByHand = meta.story({
  parameters: withHandlers(getUpdateConversionMockHandler(failWith(conversionFeeSplitProblem))),
  play: async ({ canvas, args }) => {
    await saveWithBought(canvas, "2712");

    await expect(await canvas.findByText(/Change it under Transactions instead/u)).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const RateUnavailable = meta.story({
  parameters: withHandlers(
    getUpdateConversionMockHandler(failWith(conversionRateUnavailableProblem)),
  ),
  play: async ({ canvas }) => {
    await saveWithBought(canvas, "2712");

    await expect(await canvas.findByText(/No exchange rate for that date/u)).toBeVisible();
  },
});

export const ImportedMeanwhile = meta.story({
  parameters: withHandlers(getUpdateConversionMockHandler(failWith(conversionReadOnlyProblem))),
  play: async ({ canvas }) => {
    await saveWithBought(canvas, "2712");

    await expect(await canvas.findByText("Imported entries cannot be edited.")).toBeVisible();
  },
});

export const ConversionNoLongerExists = meta.story({
  parameters: withHandlers(getUpdateConversionMockHandler(failWith(notFoundProblem))),
  play: async ({ canvas }) => {
    await saveWithBought(canvas, "2712");

    await expect(await canvas.findByRole("alert")).toBeVisible();
  },
});
