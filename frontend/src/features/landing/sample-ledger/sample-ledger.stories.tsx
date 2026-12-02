import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { SampleLedger } from "./sample-ledger";

const meta = preview.meta({
  title: "Features/Landing/SampleLedger",
  component: SampleLedger,
  decorators: [withWidth("panel")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("region", { name: "Household account, September 2026" }),
    ).toBeVisible();
    await expect(canvas.getByText("+€2,840.00", { selector: "li span" })).toBeVisible();
    await expect(canvas.getByText("−€826.45")).toBeVisible();
  },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Dark = meta.story({ globals: { theme: "dark" } });
