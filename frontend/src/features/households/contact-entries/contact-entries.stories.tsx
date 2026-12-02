import preview from "#.storybook/preview";
import { expect, screen, userEvent, within } from "storybook/test";
import { QueryBoundary } from "@/components/query-boundary/query-boundary";
import { RecordRowsSkeleton } from "@/components/record-row/record-row";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { contacts } from "@/storybook/fixtures";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { ContactEntries } from "./contact-entries";

const meta = preview.meta({
  title: "Features/Households/ContactEntries",
  component: ContactEntries,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/households") } },
  args: { contact: contacts[0]! },
  decorators: [withWidth("panel")],
  render: (args) => (
    <QueryBoundary fallback={<RecordRowsSkeleton rows={2} />}>
      <ContactEntries {...args} />
    </QueryBoundary>
  ),
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Vakarienė Senamiestyje")).toBeVisible();
    await expect(canvas.getByText("Jonas paid you")).toBeVisible();
    await expect(canvas.getByText("You paid Jonas")).toBeVisible();
    await expect(canvas.getByText("Not counted while the transaction is deleted")).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: /^delete:/i })).toHaveLength(4);
  },
});

export const DeleteOffersUndo = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Delete: You paid Jonas" }));
    const dialog = await openedDialog("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /delete/i }));
    await expect(await screen.findByRole("button", { name: "Undo" })).toBeInTheDocument();
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Nothing with Jonas yet.")).toBeVisible();
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const Failed = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
