import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { twoFactorRecoveryCodes } from "@/storybook/fixtures";
import { TwoFactorRecoveryCodes } from "./two-factor-recovery-codes";

const meta = preview.meta({
  title: "Features/Profile/TwoFactorRecoveryCodes",
  component: TwoFactorRecoveryCodes,
  args: { codes: twoFactorRecoveryCodes.recoveryCodes ?? [], onDone: fn() },
  decorators: [withWidth("column")],
});

export const Default = meta.story();

export const SingleCode = meta.story({ args: { codes: ["7KQ2M-X9PLD"] } });

export const NoCodes = meta.story({ args: { codes: [] } });

export const LongCodes = meta.story({
  args: {
    codes: [
      "7KQ2M-X9PLD-B4TNV-R6HWC-ZP83J",
      "M2DXC-Q7LRT-H9WVB-3KNSE-T6RFA",
      "C5GLY-W2ZQH-N8ESK-4VBTD-R3JHP",
    ],
  },
});

export const Narrow = meta.story({
  decorators: [withWidth("narrow")],
});
