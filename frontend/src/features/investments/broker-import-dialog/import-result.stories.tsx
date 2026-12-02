import preview from "#.storybook/preview";
import { expect, within } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import {
  brokerImportNothingNew,
  brokerImportResult,
  brokerImportWithWarnings,
} from "@/storybook/fixtures";
import { BrokerImportResult } from "./import-result";

const meta = preview.meta({
  title: "Features/Investments/BrokerImportResult",
  component: BrokerImportResult,
  args: { result: brokerImportResult },
  decorators: [withWidth("form")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Import finished.")).toBeVisible();
    await expect(canvas.queryByText("Check your holdings")).toBeNull();
  },
});

export const NothingNew = meta.story({
  args: { result: brokerImportNothingNew },
});

export const WithWarnings = meta.story({
  args: { result: brokerImportWithWarnings },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 stock splits booked.")).toBeVisible();
    await expect(canvas.getByText("1 corporate action booked.")).toBeVisible();
    await expect(canvas.getByText(/without the share of the cost.+: VWCE\./u)).toBeVisible();
    await expect(canvas.getByText("Merger or takeover: 1")).toBeVisible();
    await expect(canvas.getByText("Spin-off: 2")).toBeVisible();
    await expect(canvas.getByText("Other corporate action (XX): 1")).toBeVisible();

    const table = within(canvas.getByRole("table"));
    const nvda = within(table.getByRole("row", { name: /NVDA/u }));
    await expect(nvda.getByText("40")).toBeVisible();
    await expect(nvda.getByText("4")).toBeVisible();
    await expect(
      canvas.getByText(/A split or a symbol change can be entered by hand/u),
    ).toBeVisible();
  },
});

export const WithWarningsDark = meta.story({
  args: { result: brokerImportWithWarnings },
  globals: { theme: "dark" },
});

export const WithWarningsLithuanian = meta.story({
  args: { result: brokerImportWithWarnings },
  globals: { locale: "lt" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Susijungimas arba perėmimas: 1")).toBeVisible();
    await expect(canvas.getByText("Įrašyti 2 akcijų skaidymai.")).toBeVisible();
  },
});

export const OnlySkippedActions = meta.story({
  args: { result: { ...brokerImportWithWarnings, positionMismatches: null } },
});

export const OnlyMismatches = meta.story({
  args: {
    result: { ...brokerImportWithWarnings, skippedCorporateActions: [] },
  },
});

export const OnlySplitsImported = meta.story({
  args: { result: { ...brokerImportNothingNew, splits: 1, duplicates: 0 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Import finished.")).toBeVisible();
    await expect(canvas.getByText("1 stock split booked.")).toBeVisible();
  },
});
