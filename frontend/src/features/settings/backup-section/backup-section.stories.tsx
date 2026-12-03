import preview from "#.storybook/preview";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";
import {
  getBackupsMockHandler,
  getRestoreBackupMockHandler,
  getUploadBackupMockHandler,
} from "@/api/generated/backups/backups.msw";
import { storyRouter } from "@/storybook/decorators";
import {
  backupInvalidFileProblem,
  backupRestorePassword,
  backupSchemaProblem,
  backupTooLargeProblem,
  databaseBusyProblem,
  lockedOutProblem,
} from "@/storybook/fixtures";
import {
  errorHandlers,
  failWith,
  failWithStatus,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { type Canvas, chooseMenuItem, first, openedDialog } from "@/storybook/interactions";
import { BackupSection } from "./backup-section";

const meta = preview.meta({
  title: "Features/Settings/BackupSection",
  component: BackupSection,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/settings") } },
});

async function confirmRestoreOfNewest(canvas: Canvas, password = backupRestorePassword) {
  await chooseMenuItem(
    first(await canvas.findAllByRole("button", { name: /^Actions:/u })),
    "Restore",
  );

  const dialog = within(await openedDialog("alertdialog"));
  const confirm = dialog.getByRole("button", { name: "Replace all data" });
  await expect(confirm).toBeDisabled();
  const word = dialog.getByLabelText("Type RESTORE to confirm");
  await fireEvent.change(word, { target: { value: "restore" } });
  await fireEvent.change(dialog.getByLabelText("Current password"), {
    target: { value: password },
  });
  await expect(confirm).toBeDisabled();
  await fireEvent.change(dialog.getByLabelText("Current password"), {
    target: { value: "" },
  });
  await fireEvent.change(word, { target: { value: "RESTORE" } });
  await expect(confirm).toBeDisabled();
  await fireEvent.change(dialog.getByLabelText("Current password"), {
    target: { value: password },
  });
  await waitFor(() => expect(confirm).toBeEnabled());
  await userEvent.click(confirm);
  return dialog;
}

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Before the Swedbank import")).toBeVisible();
    await expect(canvas.getByText("403 KB")).toBeVisible();
    await expect(canvas.getByText("5.6 MB")).toBeVisible();
    const menus = canvas.getAllByRole("button", { name: /^Actions:/u });
    await userEvent.click(menus[2] ?? first(menus));
    await expect(await screen.findByRole("menuitem", { name: "Restore" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Empty = meta.story({
  parameters: withHandlers(getBackupsMockHandler([])),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No backup has been taken yet.")).toBeVisible();
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const LoadFailed = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const BackUpNow = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText("Note"), "Before upgrade");
    await userEvent.click(canvas.getByRole("button", { name: "Back up now" }));
    await expect(await screen.findByText("Backup taken.")).toBeInTheDocument();
  },
});

export const EditNote = meta.story({
  play: async ({ canvas }) => {
    await chooseMenuItem(
      first(await canvas.findAllByRole("button", { name: /^Actions:/u })),
      "Edit note",
    );
    const dialog = within(await openedDialog());
    await expect(dialog.getByLabelText("Note")).toHaveValue("Before the Swedbank import");
  },
});

export const DeleteAsksFirst = meta.story({
  play: async ({ canvas }) => {
    await chooseMenuItem(
      first(await canvas.findAllByRole("button", { name: /^Actions:/u })),
      "Delete",
    );
    await openedDialog("alertdialog");
  },
});

export const RestorePending = meta.story({
  parameters: withHandlers(getRestoreBackupMockHandler(pending)),
  play: async ({ canvas }) => {
    const dialog = await confirmRestoreOfNewest(canvas);
    await waitFor(() => expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /Replace all data/u })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  },
});

export const OtherVersionRejected = meta.story({
  parameters: withHandlers(getRestoreBackupMockHandler(failWith(backupSchemaProblem))),
  play: async ({ canvas }) => {
    const dialog = await confirmRestoreOfNewest(canvas);
    await expect(await dialog.findByText(/another version of the application/u)).toBeVisible();
  },
});

export const NoFileChosen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Upload" }));
    await expect(canvas.getByText("Choose a backup file first.")).toBeVisible();
  },
});

export const UploadRejected = meta.story({
  parameters: withHandlers(getUploadBackupMockHandler(failWith(backupInvalidFileProblem))),
  play: async ({ canvas }) => {
    const file = new File(["not a backup"], "notes.json", {
      type: "application/json",
    });
    await userEvent.upload(canvas.getByLabelText("Backup file"), file);
    await userEvent.click(canvas.getByRole("button", { name: "Upload" }));
    await expect(await canvas.findByText(/not a usable backup/u)).toBeVisible();
  },
});

export const RestoreWrongPassword = meta.story({
  play: async ({ canvas }) => {
    const dialog = await confirmRestoreOfNewest(canvas, "not-my-password");

    await expect(await dialog.findByText("The current password is wrong.")).toBeVisible();
    await expect(dialog.getByLabelText("Current password")).toHaveValue("");
    await expect(dialog.getByRole("button", { name: "Replace all data" })).toBeDisabled();
  },
});

export const RestoreLockedOut = meta.story({
  parameters: withHandlers(getRestoreBackupMockHandler(failWith(lockedOutProblem))),
  play: async ({ canvas }) => {
    const dialog = await confirmRestoreOfNewest(canvas);

    await expect(await dialog.findByText(/Wait 15 minutes and try again/u)).toBeVisible();
  },
});

export const RestoreThrottledWithoutBody = meta.story({
  parameters: withHandlers(getRestoreBackupMockHandler(failWithStatus(429))),
  play: async ({ canvas }) => {
    const dialog = await confirmRestoreOfNewest(canvas);

    await expect(
      await dialog.findByText("Too many attempts. Wait a moment and try again."),
    ).toBeVisible();
  },
});

export const RestoreWhileDatabaseBusy = meta.story({
  parameters: withHandlers(getRestoreBackupMockHandler(failWith(databaseBusyProblem))),
  play: async ({ canvas }) => {
    const dialog = await confirmRestoreOfNewest(canvas);

    await expect(await dialog.findByText(/Nothing was changed; try again/u)).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Replace all data" })).toBeEnabled();
  },
});

export const UploadTooLarge = meta.story({
  parameters: withHandlers(getUploadBackupMockHandler(failWith(backupTooLargeProblem))),
  play: async ({ canvas }) => {
    const file = new File(["{}"], "huge.json.gz", { type: "application/gzip" });
    await userEvent.upload(canvas.getByLabelText("Backup file"), file);
    await userEvent.click(canvas.getByRole("button", { name: "Upload" }));
    await expect(
      await canvas.findByText(/more data than this installation accepts/u),
    ).toBeVisible();
  },
});
