import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import { getCreateUserMockHandler } from "@/api/generated/users/users.msw";
import { Modal } from "@/components/modal";
import { Card } from "@/components/ui/card/card";
import { validationProblem } from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { CreateUserForm } from "./create-user-form";

const meta = preview.meta({
  title: "Features/Users/CreateUserForm",
  component: CreateUserForm,
  args: { onClose: fn() },
  render: (args) => (
    <Card className="w-[36rem] max-w-full p-6">
      <CreateUserForm {...args} />
    </Card>
  ),
});

export const Default = meta.story();

export const Narrow = meta.story({
  render: (args) => (
    <Card className="w-72 p-4">
      <CreateUserForm {...args} />
    </Card>
  ),
});

export const InModal = meta.story({
  render: (args) => (
    <Modal open onOpenChange={args.onClose} title="Add user">
      <CreateUserForm {...args} />
    </Modal>
  ),
});

export const ValidationErrorAfterSubmit = meta.story({
  parameters: withHandlers(
    getCreateUserMockHandler(
      failWith({
        ...validationProblem,
        detail: "A user with this email already exists.",
      }),
    ),
  ),
});

export const PendingAfterSubmit = meta.story({
  parameters: withHandlers(getCreateUserMockHandler(pending)),
});
