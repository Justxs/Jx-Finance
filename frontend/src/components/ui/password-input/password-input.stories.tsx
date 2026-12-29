import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { PasswordInput } from "./password-input";

const meta = preview.meta({
  title: "UI/PasswordInput",
  component: PasswordInput,
  args: { "aria-label": "Password", defaultValue: "correct horse" },
  decorators: [withWidth("narrow")],
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Password");
    const toggle = canvas.getByRole("button", { name: "Show password" });
    await expect(input).toHaveAttribute("type", "password");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    await expect(input).toHaveAttribute("type", "text");
    await expect(input).toHaveAttribute("autocomplete", "off");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    await expect(input).toHaveAttribute("type", "password");
    await expect(input).toHaveAttribute("autocomplete", "current-password");
  },
});

export const Revealed = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show password" }));
    await expect(canvas.getByLabelText("Password")).toHaveAttribute("type", "text");
  },
});

export const Empty = meta.story({
  args: { defaultValue: undefined, placeholder: "At least 12 characters" },
});

export const Disabled = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Password")).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Show password" })).toBeDisabled();
  },
});

export const Invalid = meta.story({
  args: { "aria-invalid": true },
});
