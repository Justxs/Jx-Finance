import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { getImportPreviewMockHandler } from "@/api/generated/imports/imports.msw";
import { withPageFrame } from "@/storybook/decorators";
import {
  accounts,
  camtPreview,
  camtPreviewOtherAccount,
  checkingAccount,
  ids,
  importFormatProblem,
  importPreviewAllDuplicates,
} from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { uploadAndPreview } from "@/storybook/import-play";
import { ImportSection } from "./import-section";

const meta = preview.meta({
  title: "Features/Imports/ImportSection",
  component: ImportSection,
  parameters: { layout: "fullscreen" },
  args: {
    accounts,
    format: "swedbankCsv",
    onEditedChange: () => undefined,
    confirmDiscard: (run) => run(),
  },
  decorators: [withPageFrame],
});

export const Default = meta.story();

export const SingleAccount = meta.story({
  args: { accounts: [checkingAccount] },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const Previewed = meta.story({
  play: async ({ canvasElement }) => {
    await uploadAndPreview(canvasElement);
  },
});

export const PreviewedEmptyFile = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
  play: async ({ canvasElement }) => {
    await uploadAndPreview(canvasElement);
  },
});

export const PreviewPending = meta.story({
  parameters: withHandlers(getImportPreviewMockHandler(pending)),
  play: async ({ canvasElement }) => {
    await uploadAndPreview(canvasElement);
  },
});

export const PreselectedAccount = meta.story({
  args: { initialAccountId: ids.accounts.savings },
});

export const FormatError = meta.story({
  parameters: withHandlers(getImportPreviewMockHandler(failWith(importFormatProblem))),
  play: async ({ canvasElement }) => {
    await uploadAndPreview(canvasElement);
  },
});

export const EmptyFileChosen = meta.story({
  play: async ({ canvasElement }) => {
    await uploadAndPreview(canvasElement, "");
  },
});

export const NoFileChosen = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /^(preview|peržiūra)$/i }));
  },
});

export const AllDuplicates = meta.story({
  parameters: withHandlers(getImportPreviewMockHandler(importPreviewAllDuplicates)),
  play: async ({ canvasElement }) => {
    await uploadAndPreview(canvasElement);
  },
});

export const Confirmed = meta.story({
  play: async ({ canvas, canvasElement }) => {
    await uploadAndPreview(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /^(import \d+ rows?|importuoti \d+ eilu)/i,
      }),
    );
  },
});

export const CamtPreviewed = meta.story({
  args: { format: "camt053" },
  parameters: withHandlers(getImportPreviewMockHandler(camtPreview)),
  play: async ({ canvas, canvasElement }) => {
    await uploadAndPreview(canvasElement, undefined, "camt053");
    await expect(await canvas.findByText(/LT127300010123456789/)).toBeVisible();
  },
});

export const CamtForAnotherAccount = meta.story({
  args: { format: "camt053" },
  parameters: withHandlers(getImportPreviewMockHandler(camtPreviewOtherAccount)),
  play: async ({ canvas, canvasElement }) => {
    await uploadAndPreview(canvasElement, undefined, "camt053");
    await userEvent.click(await canvas.findByRole("button", { name: /^(switch to|perjungti į)/i }));
  },
});
