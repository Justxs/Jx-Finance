import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getSaveAllocationTargetsMockHandler } from "@/api/generated/investments/investments.msw";
import { Modal } from "@/components/modal";
import { Card } from "@/components/ui/card/card";
import { storyRouter } from "@/storybook/decorators";
import {
  allocationSharesTotalProblem,
  allocationTargets,
  noAllocationTargets,
  usStock,
  worldEtf,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { AllocationTargetsForm } from "./allocation-targets-form";

const meta = preview.meta({
  title: "Features/Investments/AllocationTargetsForm",
  component: AllocationTargetsForm,
  parameters: { tanstack: { router: storyRouter("/investments") } },
  args: {
    targets: noAllocationTargets,
    dimension: "type",
    choices: {
      type: [
        { id: "stock", name: "Stock" },
        { id: "etf", name: "ETF" },
        { id: "fund", name: "Fund" },
        { id: "bond", name: "Bond" },
        { id: "crypto", name: "Crypto" },
        { id: "other", name: "Other" },
      ],
      currency: [
        { id: "eur", name: "EUR" },
        { id: "usd", name: "USD" },
      ],
      security: [
        { id: worldEtf.id, name: worldEtf.symbol },
        { id: usStock.id, name: usStock.symbol },
      ],
    },
    onSaved: fn(),
    onCancel: fn(),
  },
  render: (args) => (
    <Card className="w-[28rem] max-w-full p-6">
      <AllocationTargetsForm {...args} />
    </Card>
  ),
});

export const Default = meta.story();

export const ExistingTargets = meta.story({
  args: { targets: allocationTargets },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "ETF target share, percent" })).toHaveValue(
      "60",
    );
    await expect(canvas.getByText("Total 100% of 100%")).toBeVisible();
  },
});

export const InModal = meta.story({
  args: { targets: allocationTargets },
  render: (args) => (
    <Modal open onOpenChange={args.onCancel} title="Target allocation">
      <AllocationTargetsForm {...args} />
    </Modal>
  ),
});

export const RefusesSharesThatDoNotAddUp = meta.story({
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByRole("textbox", { name: "ETF target share, percent" }), {
      target: { value: "60" },
    });
    await fireEvent.change(canvas.getByRole("textbox", { name: "Stock target share, percent" }), {
      target: { value: "30,5" },
    });
    await expect(canvas.getByText("Total 90.5% of 100%")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("The shares add up to 90.5%, not 100%.")).toBeVisible();
    await expect(args.onSaved).not.toHaveBeenCalled();
  },
});

export const SavesSharesThatAddUp = meta.story({
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByRole("textbox", { name: "ETF target share, percent" }), {
      target: { value: "70" },
    });
    await fireEvent.change(canvas.getByRole("textbox", { name: "Bond target share, percent" }), {
      target: { value: "30" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(args.onSaved).toHaveBeenCalledWith({
        dimension: "type",
        targets: [
          { key: "etf", share: "70", symbol: null },
          { key: "bond", share: "30", symbol: null },
        ],
      }),
    );
  },
});

export const SwitchesTheDimension = meta.story({
  args: { targets: allocationTargets },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Security" }));
    await expect(canvas.getByRole("textbox", { name: "VWCE target share, percent" })).toHaveValue(
      "",
    );
    await expect(canvas.queryByRole("textbox", { name: "ETF target share, percent" })).toBeNull();
  },
});

export const ServerError = meta.story({
  args: { targets: allocationTargets },
  parameters: withHandlers(
    getSaveAllocationTargetsMockHandler(failWith(allocationSharesTotalProblem)),
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("The shares must add up to 100%.")).toBeVisible();
  },
});

export const PendingAfterSubmit = meta.story({
  args: { targets: allocationTargets },
  parameters: withHandlers(getSaveAllocationTargetsMockHandler(pending)),
});
