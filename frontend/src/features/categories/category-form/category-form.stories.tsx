import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import {
  getCreateCategoryMockHandler,
  getUpdateCategoryMockHandler,
} from "@/api/generated/categories/categories.msw";
import { withWidth } from "@/storybook/decorators";
import { categories, ids } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { chooseOption } from "@/storybook/interactions";
import { CategoryForm } from "./category-form";

const personalCategory = categories.find((item) => item.id === ids.categories.food)!;
const sharedCategory = categories.find((item) => item.scope === "shared")!;
const noIconCategory = categories.find((item) => item.icon === null)!;
const incomeCategory = categories.find((item) => item.type === "income")!;

const meta = preview.meta({
  title: "Features/Categories/CategoryForm",
  component: CategoryForm,
  args: { categories, onClose: fn() },
  decorators: [withWidth("form")],
});

export const Default = meta.story();

export const Editing = meta.story({ args: { initial: personalCategory } });

export const GroupUnderAParent = meta.story({
  play: async ({ canvas }) => {
    const parent = await canvas.findByRole("combobox", { name: "Group under" });
    await expect(parent).toHaveTextContent("No group (top level)");
    await expect(canvas.getByText(/include its sub-categories/u)).toBeVisible();
  },
});

export const ChangingTheTypeClearsTheGroup = meta.story({
  play: async ({ canvas }) => {
    const parent = await canvas.findByRole("combobox", { name: "Group under" });
    await chooseOption(parent, "Transportas");
    await expect(parent).toHaveTextContent("Transportas");

    await userEvent.click(canvas.getByRole("radio", { name: "Income" }));

    await expect(parent).toHaveTextContent("No group (top level)");
  },
});

export const ParentOfOthersHasNoGroupField = meta.story({
  args: { initial: personalCategory },
  play: async ({ canvas }) => {
    await canvas.findByRole("textbox", { name: "Name" });
    await expect(canvas.queryByRole("combobox", { name: "Group under" })).not.toBeInTheDocument();
  },
});

export const EditingShared = meta.story({ args: { initial: sharedCategory } });

export const EditingWithoutIcon = meta.story({
  args: { initial: noIconCategory },
});

export const EditingIncome = meta.story({ args: { initial: incomeCategory } });

export const NoHouseholds = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const FilledWithIcon = meta.story({
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByRole("textbox"), "Pets and veterinary care");
    await userEvent.click(canvas.getByRole("radio", { name: "Coffee" }));
    await expect(canvas.getByRole("radiogroup", { name: "Icon" })).toBeVisible();
    await expect(canvas.getByRole("radio", { name: "Coffee" })).toBeChecked();
  },
});

export const ValidationError = meta.story({
  play: async ({ canvas }) => {
    const name = await canvas.findByRole("textbox");
    await userEvent.type(name, "x");
    await userEvent.clear(name);
    await waitFor(() => expect(name).toHaveAttribute("aria-invalid", "true"));
  },
});

export const SubmitPending = meta.story({
  parameters: withHandlers(getCreateCategoryMockHandler(pending)),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByRole("textbox"), {
      target: { value: "Pets" },
    });
    await userEvent.click(canvas.getByRole("button", { name: /^(add|pridėti)$/i }));
  },
});

export const EditHidesType = meta.story({
  args: { initial: personalCategory },
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole("textbox");
    await expect(canvasElement.querySelector("#category-type")).toBeNull();
  },
});

export const SavePending = meta.story({
  args: { initial: personalCategory },
  parameters: withHandlers(getUpdateCategoryMockHandler(pending)),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByRole("textbox"), {
      target: { value: "Maistas" },
    });
    await userEvent.click(canvas.getByRole("button", { name: /^(save|išsaugoti)$/i }));
  },
});
