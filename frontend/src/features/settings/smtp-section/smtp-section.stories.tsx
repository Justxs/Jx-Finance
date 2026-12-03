import preview from "#.storybook/preview";
import { expect, fireEvent, userEvent, waitFor } from "storybook/test";
import {
  getSendTestEmailMockHandler,
  getSmtpSettingsMockHandler,
  getUpdateSmtpSettingsMockHandler,
} from "@/api/generated/settings/settings.msw";
import { storyRouter } from "@/storybook/decorators";
import {
  emailNotConfiguredProblem,
  serverErrorProblem,
  smtpSendFailedProblem,
  smtpSettingsOff,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { SmtpSection } from "./smtp-section";

const meta = preview.meta({
  title: "Features/Settings/SmtpSection",
  component: SmtpSection,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/settings") } },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByLabelText("Server")).toHaveValue("smtp.example.lt");
    await expect(canvas.getByLabelText("Port")).toHaveValue("587");
    await expect(canvas.getByLabelText("Password")).toHaveValue("");
    await expect(canvas.getByText(/A password is stored/u)).toBeInTheDocument();
  },
});

export const NotConfiguredYet = meta.story({
  parameters: withHandlers(getSmtpSettingsMockHandler(smtpSettingsOff)),
  play: async ({ canvas }) => {
    await expect(await canvas.findByLabelText("Server")).toHaveValue("");
    await expect(canvas.getByRole("button", { name: /Send a test message/u })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  },
});

export const TestMessageSent = meta.story({
  play: async ({ canvas }) => {
    const test = await canvas.findByRole("button", {
      name: /Send a test message/u,
    });
    await userEvent.click(test);
    await waitFor(() => expect(test).toBeEnabled());
  },
});

export const TestMessageRefused = meta.story({
  parameters: withHandlers(getSendTestEmailMockHandler(failWith(smtpSendFailedProblem))),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /Send a test message/u }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(/535 5\.7\.8/u);
  },
});

export const TestMessageWithoutSettings = meta.story({
  parameters: withHandlers(getSendTestEmailMockHandler(failWith(emailNotConfiguredProblem))),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /Send a test message/u }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(/cannot send email yet/u);
  },
});

export const SwitchingOnNeedsAServer = meta.story({
  parameters: withHandlers(getSmtpSettingsMockHandler(smtpSettingsOff)),
  play: async ({ canvas }) => {
    const enabled = await canvas.findByRole("checkbox", {
      name: "Send email from this installation",
    });
    await userEvent.click(enabled);
    const host = canvas.getByLabelText("Server");
    await fireEvent.change(host, { target: { value: "smtp.example.lt" } });
    await fireEvent.change(host, { target: { value: "" } });
    await waitFor(() =>
      expect(canvas.getAllByText("This field is required.").length).toBeGreaterThan(0),
    );
  },
});

export const SavingAPassword = meta.story({
  parameters: withHandlers(getSmtpSettingsMockHandler(smtpSettingsOff)),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByLabelText("Server"), {
      target: { value: "smtp.example.lt" },
    });
    await fireEvent.change(canvas.getByLabelText("Sender address"), {
      target: { value: "finance@example.lt" },
    });
    await fireEvent.change(canvas.getByLabelText("User name"), {
      target: { value: "finance@example.lt" },
    });
    await fireEvent.change(canvas.getByLabelText("Password"), {
      target: { value: "s3cret" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(canvas.getByLabelText("Password")).toHaveValue(""));
  },
});

export const PortOutOfRange = meta.story({
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByLabelText("Port"), {
      target: { value: "70000" },
    });
    await expect(
      await canvas.findByText("Enter a whole number from 1 to 65535."),
    ).toBeInTheDocument();
  },
});

export const SaveFails = meta.story({
  parameters: withHandlers(getUpdateSmtpSettingsMockHandler(failWith(serverErrorProblem))),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByLabelText("Sender name"), {
      target: { value: "Household finance" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("alert")).toBeInTheDocument();
  },
});

export const Loading = meta.story({
  parameters: withHandlers(getSmtpSettingsMockHandler(pending)),
});
