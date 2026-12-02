import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import {
  getSettingsMockHandler,
  getUpdateSettingsMockHandler,
} from "@/api/generated/settings/settings.msw";
import {
  getFinishSetupMockHandler,
  getSetupReadinessMockHandler,
} from "@/api/generated/setup/setup.msw";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { serverErrorProblem, settingsWith } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { SetupWizard } from "./setup-wizard";

const meta = preview.meta({
  title: "Features/Settings/SetupWizard",
  component: SetupWizard,
  args: { step: "basics" },
  parameters: { tanstack: { router: storyRouter("/setup") } },
  decorators: [withWidth("full")],
});

export const Basics = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { level: 1 })).toHaveTextContent(
      /^(the basics|pagrindai)$/iu,
    );
    await expect(canvas.getByText(/^(basics|pagrindai)$/iu).closest("li")).toHaveAttribute(
      "aria-current",
      "step",
    );
  },
});

export const Features = meta.story({
  args: { step: "features" },
  play: async ({ canvas }) => {
    const investments = await canvas.findByRole("checkbox", {
      name: /^(investments|investicijos)/iu,
    });
    await userEvent.click(investments);
    await expect(investments).not.toBeChecked();
  },
});

export const FeaturesOnABareServer = meta.story({
  args: { step: "features" },
  parameters: withHandlers(getSetupReadinessMockHandler({ receiptReaderInstalled: false })),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/(needs tesseract|reikia tesseract)/iu)).toBeVisible();
    await expect(canvas.getByText(/(tile file|žemėlapio failo)/iu)).toBeVisible();
  },
});

export const Notifications = meta.story({
  args: { step: "notifications" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("tab", { name: /^(email|el\. paštas)/iu })).toBeVisible();
  },
});

export const Start = meta.story({
  args: { step: "start" },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("radio", { name: /^(demo data|pavyzdžiai)$/iu }));
    await expect(
      canvas.getByRole("button", {
        name: /^(load demo data|įkelti pavyzdinius duomenis)$/iu,
      }),
    ).toBeVisible();
  },
});

export const StartWithDemoData = meta.story({
  args: { step: "start" },
  parameters: withHandlers(getSettingsMockHandler(settingsWith({ demoData: true }))),
});

export const Tour = meta.story({
  args: { step: "tour" },
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByRole("heading", { level: 2 })).toHaveLength(5);
    await expect(
      canvas.getByRole("button", {
        name: /^(go to the dashboard|eiti į suvestinę)$/iu,
      }),
    ).toBeVisible();
  },
});

export const SaveFails = meta.story({
  parameters: withHandlers(
    getUpdateSettingsMockHandler(failWith({ ...serverErrorProblem, instance: "/api/settings" })),
  ),
});

export const SavePending = meta.story({
  parameters: withHandlers(getUpdateSettingsMockHandler(pending)),
});

export const FinishPending = meta.story({
  args: { step: "tour" },
  parameters: withHandlers(getFinishSetupMockHandler(pending)),
});
