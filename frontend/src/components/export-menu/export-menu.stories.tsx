import preview from "#.storybook/preview";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { getExportTransactionsPdfUrl, getExportTransactionsUrl } from "@/api/generated";
import { getExportTransactionsPdfMockHandler } from "@/api/generated/transactions/transactions.msw";
import { exportTooManyRowsProblem } from "@/storybook/fixtures";
import { onRouteOf, problem, withHandlers } from "@/storybook/handlers";
import { ExportMenu } from "./export-menu";

const csvUrl = getExportTransactionsUrl({ page: 1, pageSize: 20 });

const meta = preview.meta({
  title: "Components/ExportMenu",
  component: ExportMenu,
  args: {
    csvUrl,
    pdfUrl: getExportTransactionsPdfUrl({ page: 1, pageSize: 20 }),
  },
});

export const Default = meta.story();

export const Open = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button"));
    await expect(await screen.findByRole("link", { name: /csv/i })).toHaveAttribute("href", csvUrl);
    await expect(screen.getByRole("button", { name: /pdf/i })).toBeEnabled();
  },
});

export const PdfTooManyRows = meta.story({
  parameters: withHandlers(
    onRouteOf(getExportTransactionsPdfMockHandler(new Blob()), () =>
      problem(exportTooManyRowsProblem),
    ),
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button"));
    await userEvent.click(await screen.findByRole("button", { name: /pdf/i }));

    await expect(await screen.findByText(/Too many transactions for a PDF/u)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("link", { name: /csv/i })).toBeNull());
  },
});
