import preview from "#.storybook/preview";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { getCreateContactMockHandler } from "@/api/generated/contacts/contacts.msw";
import { Card } from "@/components/ui/card/card";
import { storyRouter } from "@/storybook/decorators";
import { contacts, serverErrorProblem } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { ContactForm } from "./contact-form";

const meta = preview.meta({
  title: "Features/Households/ContactForm",
  component: ContactForm,
  parameters: { tanstack: { router: storyRouter("/households") } },
  args: { onClose: fn() },
  render: (args) => (
    <Card className="w-[28rem] max-w-full p-6">
      <ContactForm {...args} />
    </Card>
  ),
});

export const Default = meta.story({
  play: async ({ args, canvas }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Name" }), "Jonas");
    await userEvent.click(canvas.getByRole("button", { name: "Add person" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
});

export const NameRequired = meta.story({
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add person" }));
    await expect(canvas.getByRole("textbox", { name: "Name" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const Rename = meta.story({
  args: { initial: contacts[0] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Name" })).toHaveValue("Jonas");
  },
});

export const ServerErrorAfterSubmit = meta.story({
  parameters: withHandlers(
    getCreateContactMockHandler(failWith({ ...serverErrorProblem, instance: "/api/contacts" })),
  ),
});

export const PendingAfterSubmit = meta.story({
  parameters: withHandlers(getCreateContactMockHandler(pending)),
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
