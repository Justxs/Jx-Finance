import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { familyHousehold } from "@/storybook/fixtures";
import { SharedScopeTag } from "./shared-scope-tag";

const meta = preview.meta({
  title: "Components/SharedScopeTag",
  component: SharedScopeTag,
  args: { scope: "shared", householdId: familyHousehold.id },
});

export const Shared = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/Kazlauskų šeima/)).toBeVisible();
  },
});

export const Personal = meta.story({
  args: { scope: "personal", householdId: null },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.textContent).toBe("");
  },
});
