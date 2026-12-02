import preview from "#.storybook/preview";
import { getSetupMockHandler } from "@/api/generated/setup/setup.msw";
import { withWidth } from "@/storybook/decorators";
import { serverErrorProblem } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { SetupPage } from "./setup-page";

const meta = preview.meta({
  title: "Features/Auth/SetupPage",
  component: SetupPage,
  parameters: { route: "/setup" },
  decorators: [withWidth("auth")],
});

export const Default = meta.story();

export const ServerErrorAfterSubmit = meta.story({
  parameters: withHandlers(
    getSetupMockHandler(failWith({ ...serverErrorProblem, instance: "/api/setup" })),
  ),
});

export const PendingAfterSubmit = meta.story({
  parameters: withHandlers(getSetupMockHandler(pending)),
});
