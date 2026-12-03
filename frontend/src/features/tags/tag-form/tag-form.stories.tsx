import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import { getCreateTagMockHandler, getUpdateTagMockHandler } from "@/api/generated/tags/tags.msw";
import { withWidth } from "@/storybook/decorators";
import { duplicateTagProblem, ids, tags } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { TagForm } from "./tag-form";

const personalTag = tags.find((item) => item.id === ids.tags.holiday)!;
const sharedTag = tags.find((item) => item.scope === "shared")!;

const meta = preview.meta({
  title: "Features/Tags/TagForm",
  component: TagForm,
  args: { onClose: fn() },
  decorators: [withWidth("form")],
});

export const Default = meta.story();

export const Editing = meta.story({ args: { initial: personalTag } });

export const EditingShared = meta.story({ args: { initial: sharedTag } });

export const NoHouseholds = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const ValidationError = meta.story({
  play: async ({ canvas }) => {
    const name = await canvas.findByRole("textbox");
    await userEvent.type(name, "x");
    await userEvent.clear(name);
    await waitFor(() => expect(name).toHaveAttribute("aria-invalid", "true"));
  },
});

export const DuplicateName = meta.story({
  parameters: withHandlers(getCreateTagMockHandler(failWith(duplicateTagProblem))),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByRole("textbox"), {
      target: { value: "Atostogos" },
    });
    await userEvent.click(canvas.getByRole("button", { name: /^(add|pridėti)$/i }));
    await expect(await canvas.findByRole("alert")).toBeInTheDocument();
  },
});

export const SubmitPending = meta.story({
  parameters: withHandlers(getCreateTagMockHandler(pending)),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByRole("textbox"), {
      target: { value: "Remontas" },
    });
    await userEvent.click(canvas.getByRole("button", { name: /^(add|pridėti)$/i }));
  },
});

export const Renamed = meta.story({
  args: { initial: personalTag },
  play: async ({ canvas, args }) => {
    const name = await canvas.findByRole("textbox");
    await fireEvent.change(name, { target: { value: "Atostogos Ispanijoje" } });
    await userEvent.click(canvas.getByRole("button", { name: /^(save|išsaugoti)$/i }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const RenameDuplicate = meta.story({
  args: { initial: personalTag },
  parameters: withHandlers(getUpdateTagMockHandler(failWith(duplicateTagProblem))),
  play: async ({ canvas }) => {
    await fireEvent.change(await canvas.findByRole("textbox"), {
      target: { value: "Vaikams" },
    });
    await userEvent.click(canvas.getByRole("button", { name: /^(save|išsaugoti)$/i }));
    await expect(await canvas.findByRole("alert")).toBeInTheDocument();
  },
});
