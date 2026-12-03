import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getUpdateSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { storyRouter } from "@/storybook/decorators";
import { accounts, serverErrorProblem, settings } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { SettingsForm } from "./settings-form";

const meta = preview.meta({
  title: "Features/Settings/SettingsForm",
  component: SettingsForm,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/settings") } },
  args: {
    section: "general",
    settings,
    accounts,
    exchangeRates: null,
  },
});

const instanceName = /installation name|sistemos pavadinimas/i;
const save = /^(save|išsaugoti)$/i;

export const General = meta.story();

export const Features = meta.story({ args: { section: "features" } });

export const PlacesSwitch = meta.story({
  args: { section: "features" },
  play: async ({ canvas }) => {
    const places = await canvas.findByRole("checkbox", { name: "Places" });
    await expect(places).not.toBeChecked();
    await expect(canvas.getByText(/Positions stay on this server/u)).toBeVisible();
    await userEvent.click(places);
    await expect(places).toBeChecked();
  },
});

export const Currencies = meta.story({ args: { section: "currencies" } });

export const Regional = meta.story({ args: { section: "regional" } });

export const Defaults = meta.story({ args: { section: "defaults" } });

export const NoAccounts = meta.story({
  args: { section: "defaults", accounts: [] },
});

export const Saving = meta.story({
  parameters: withHandlers(getUpdateSettingsMockHandler(pending)),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByLabelText(instanceName), {
      target: { value: "Kazlauskai" },
    });
    await userEvent.click(await canvas.findByRole("button", { name: save }));

    await waitFor(() =>
      expect(
        canvas.getByRole("button", {
          name: /discard changes|atmesti pakeitimus/i,
        }),
      ).toBeDisabled(),
    );
  },
});

const sent = fn();

export const SavesTrimmedName = meta.story({
  parameters: withHandlers(
    getUpdateSettingsMockHandler(async ({ request }) => {
      sent(await request.json());
      return { ...settings, instanceName: "Kazlauskai" };
    }),
  ),
  play: async ({ canvas }) => {
    sent.mockClear();
    await fireEvent.change(await canvas.findByLabelText(instanceName), {
      target: { value: "  Kazlauskai  " },
    });
    await userEvent.click(await canvas.findByRole("button", { name: save }));

    await waitFor(() =>
      expect(sent).toHaveBeenCalledWith(expect.objectContaining({ instanceName: "Kazlauskai" })),
    );
    await expect(sent).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(canvas.getByRole("status")).toBeEmptyDOMElement());
  },
});

export const SaveFails = meta.story({
  parameters: withHandlers(getUpdateSettingsMockHandler(failWith(serverErrorProblem))),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByLabelText(instanceName), {
      target: { value: "Kazlauskai" },
    });
    await userEvent.click(await canvas.findByRole("button", { name: save }));

    await expect(await canvas.findByRole("alert")).toBeInTheDocument();
    await expect(canvas.getByRole("status")).not.toBeEmptyDOMElement();
  },
});

export const DiscardRestoresValues = meta.story({
  play: async ({ canvas }) => {
    const name = await canvas.findByLabelText(instanceName);
    await fireEvent.change(name, { target: { value: "Something else" } });
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /discard changes|atmesti pakeitimus/i,
      }),
    );

    await expect(name).toHaveValue(settings.instanceName ?? "");
    await expect(canvas.getByRole("status")).toBeEmptyDOMElement();
  },
});
