import preview from "#.storybook/preview";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { errorHandlers, investmentsEmptyHandlers } from "@/storybook/handlers";
import { SecuritiesDialog } from "./securities-dialog";

const meta = preview.meta({
  title: "Features/Investments/SecuritiesDialog",
  component: SecuritiesDialog,
  parameters: { layout: "fullscreen" },
  args: { open: true, onOpenChange: fn() },
});

export const Default = meta.story();

export const Empty = meta.story({
  parameters: { msw: { handlers: investmentsEmptyHandlers } },
});

export const LoadError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const Search = meta.story({
  play: async () => {
    await expect(await screen.findByText("MSFT")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox"), "vanguard");
    await waitFor(() => expect(screen.queryByText("MSFT")).not.toBeInTheDocument());
    await expect(screen.getByText("VWCE")).toBeInTheDocument();
  },
});

export const EditSecurity = meta.story({
  play: async () => {
    await userEvent.click(await screen.findByRole("button", { name: "Edit: MSFT" }));
    await expect(await screen.findByLabelText("Symbol")).toHaveValue("MSFT");
  },
});
