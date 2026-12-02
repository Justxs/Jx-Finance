import preview from "#.storybook/preview";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { QueryBoundary } from "@/components/query-boundary/query-boundary";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { emptyHandlers, errorHandlers, loadingHandlers } from "@/storybook/handlers";
import { first, openedDialog } from "@/storybook/interactions";
import { PeopleSection, PeopleSkeleton } from "./people-section";

const meta = preview.meta({
  title: "Features/Households/PeopleSection",
  component: PeopleSection,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/households") } },
  decorators: [withWidth("panel")],
  render: () => (
    <QueryBoundary fallback={<PeopleSkeleton />}>
      <PeopleSection />
    </QueryBoundary>
  ),
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Jonas")).toBeVisible();
    await expect(canvas.getByText(/^Owes you €42\.50 · You owe \S*12\.00$/u)).toBeVisible();
    await expect(canvas.getByText("You owe €15.00")).toBeVisible();
    await expect(canvas.getByText("Even")).toBeVisible();
  },
});

export const RecordPayment = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      first(await canvas.findAllByRole("button", { name: /^Record payment: /u })),
    );
    const dialog = await openedDialog();
    await expect(within(dialog).getByText("Record payment with Jonas")).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Record payment" }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  },
});

export const ShowHistory = meta.story({
  play: async ({ canvas }) => {
    const toggle = first(await canvas.findAllByRole("button", { name: /^Show history: /u }));
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(await canvas.findByText("Vakarienė Senamiestyje")).toBeVisible();
  },
});

export const DeleteOffersUndo = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Delete: Tomas" }));
    const dialog = await openedDialog("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /delete/i }));
    await expect(await screen.findByRole("button", { name: "Undo" })).toBeInTheDocument();
  },
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^No people yet\./u)).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Add person" })).toBeVisible();
  },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const Failed = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const Phone = meta.story({
  decorators: [withWidth("w-[343px]")],
  parameters: {
    viewport: {
      options: {
        phone: {
          name: "Phone 375",
          styles: { width: "375px", height: "812px" },
          type: "mobile",
        },
      },
    },
  },
  globals: { viewport: { value: "phone", isRotated: false } },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
