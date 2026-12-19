import preview from "#.storybook/preview";
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { getResetUserPasswordMockHandler } from "@/api/generated/users/users.msw";
import {
  adminPassword,
  lockedOutProblem,
  longNameUser,
  memberUser,
  notFoundProblem,
  weakPasswordProblem,
} from "@/storybook/fixtures";
import { failWith, failWithStatus, pending, withHandlers } from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { ResetPasswordDialog } from "./reset-password-dialog";

const meta = preview.meta({
  title: "Features/Users/ResetPasswordDialog",
  component: ResetPasswordDialog,
  args: { user: memberUser, onClose: fn() },
});

async function submitReset(currentPassword = adminPassword) {
  const dialog = within(await openedDialog());
  const submit = dialog.getByRole("button", { name: "Reset password" });
  await fireEvent.change(dialog.getByLabelText("Temporary password"), {
    target: { value: "Temporary-42-horse" },
  });
  await fireEvent.change(dialog.getByLabelText("Your current password"), {
    target: { value: currentPassword },
  });
  await waitFor(() => expect(submit).toBeEnabled());
  await userEvent.click(submit);
  return dialog;
}

export const Default = meta.story({
  play: async () => {
    const dialog = within(await openedDialog());

    await expect(dialog.getByRole("heading", { name: "Set a temporary password" })).toBeVisible();
    await expect(dialog.getByText(/pass it on yourself/u)).toHaveTextContent(
      memberUser.displayName,
    );
    await expect(dialog.getByRole("checkbox", { name: /two-factor/u })).not.toBeChecked();
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const LongName = meta.story({ args: { user: longNameUser } });

export const Closed = meta.story({
  args: { user: null },
  play: async () => {
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
});

export const RejectsShortPassword = meta.story({
  play: async ({ args }) => {
    const dialog = within(await openedDialog());
    const field = dialog.getByLabelText("Temporary password");
    await fireEvent.change(field, { target: { value: "short" } });
    await fireEvent.blur(field);

    await expect(await dialog.findByText(/at least 8/iu)).toBeVisible();
    await userEvent.click(dialog.getByRole("button", { name: "Reset password" }));
    await expect(dialog.getByText(/at least 8/iu)).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const ResetsPasswordAndTwoFactor = meta.story({
  play: async ({ args }) => {
    const dialog = within(await openedDialog());
    await userEvent.click(
      dialog.getByRole("checkbox", {
        name: "Also reset two-factor authentication and passkeys",
      }),
    );
    await submitReset();

    await expect(
      await screen.findByText(/Password reset\. Šarūnas Kazlauskas/u),
    ).toBeInTheDocument();
    await expect(args.onClose).toHaveBeenCalled();
  },
});

export const Pending = meta.story({
  parameters: withHandlers(getResetUserPasswordMockHandler(pending)),
  play: async () => {
    const dialog = await submitReset();

    await waitFor(() =>
      expect(dialog.getByRole("button", { name: "Reset password" })).toHaveAttribute(
        "aria-busy",
        "true",
      ),
    );
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled();
  },
});

export const WrongCurrentPassword = meta.story({
  play: async ({ args }) => {
    const dialog = await submitReset("not-my-password");

    await expect(await dialog.findByText("The current password is wrong.")).toBeVisible();
    await expect(dialog.getByLabelText("Your current password")).toHaveValue("");
    await expect(dialog.getByLabelText("Temporary password")).toHaveValue("Temporary-42-horse");
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const WeakPassword = meta.story({
  parameters: withHandlers(getResetUserPasswordMockHandler(failWith(weakPasswordProblem))),
  play: async () => {
    const dialog = await submitReset();

    const field = dialog.getByLabelText("Temporary password");
    await waitFor(() => expect(field).toHaveAttribute("aria-invalid", "true"));
    await expect(dialog.getByText("Choose a stronger password.")).toBeVisible();
  },
});

export const LockedOut = meta.story({
  parameters: withHandlers(getResetUserPasswordMockHandler(failWith(lockedOutProblem))),
  play: async () => {
    const dialog = await submitReset();

    await expect(await dialog.findByText(/Wait 15 minutes and try again/u)).toBeVisible();
  },
});

export const ThrottledWithoutBody = meta.story({
  parameters: withHandlers(getResetUserPasswordMockHandler(failWithStatus(429))),
  play: async () => {
    const dialog = await submitReset();

    await expect(
      await dialog.findByText("Too many attempts. Wait a moment and try again."),
    ).toBeVisible();
  },
});

export const UserNoLongerExists = meta.story({
  parameters: withHandlers(getResetUserPasswordMockHandler(failWith(notFoundProblem))),
  play: async () => {
    const dialog = await submitReset();

    await expect(await dialog.findByRole("alert")).toBeVisible();
  },
});
