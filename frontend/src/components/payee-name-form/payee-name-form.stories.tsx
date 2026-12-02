import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getSetPayeeNameMockHandler } from "@/api/generated/payees/payees.msw";
import { withWidth } from "@/storybook/decorators";
import { serverErrorProblem } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { PayeeNameForm } from "./payee-name-form";

const meta = preview.meta({
  title: "Components/PayeeNameForm",
  component: PayeeNameForm,
  args: { payee: "MAXIMA X, Ukmergės g. 1234", onClose: fn() },
  decorators: [withWidth("form")],
});

export const Default = meta.story();

export const Renaming = meta.story({ args: { initialName: "Maxima" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Saving = meta.story({
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(/MAXIMA X, Ukmergės g\. 1234/u)).toBeVisible();
    await fireEvent.change(canvas.getByRole("textbox", { name: "Name" }), {
      target: { value: "  Maxima  " },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalledTimes(1));
  },
});

export const EmptyNameIsRefused = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(canvas.getByRole("textbox", { name: "Name" })).toHaveAttribute("aria-invalid", "true"),
    );
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const SubmitPending = meta.story({
  args: { initialName: "Maxima" },
  parameters: withHandlers(getSetPayeeNameMockHandler(pending)),
});

export const ServerError = meta.story({
  args: { initialName: "Maxima" },
  parameters: withHandlers(getSetPayeeNameMockHandler(failWith(serverErrorProblem))),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("alert")).toBeInTheDocument();
  },
});
