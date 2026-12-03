import preview from "#.storybook/preview";
import { Link2 } from "lucide-react";
import { expect, screen, userEvent } from "storybook/test";
import { Button } from "@/components/ui/button/button";
import { openedDialog } from "@/storybook/interactions";
import { CreateDialog } from "./create-dialog";

const meta = preview.meta({
  title: "Components/CreateDialog",
  component: CreateDialog,
  args: {
    label: "Add tag",
    title: "New tag",
    children: (close) => (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">The form goes here.</p>
        <Button onClick={close}>Done</Button>
      </div>
    ),
  },
});

export const Default = meta.story();

export const SecondaryWithIcon = meta.story({
  args: {
    label: "Link payments",
    title: "Link payments",
    secondary: true,
    icon: Link2,
  },
});

export const Opened = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add tag" }));
    await openedDialog();
  },
});

export const ClosesFromContent = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add tag" }));
    await userEvent.click(await screen.findByRole("button", { name: "Done" }));
    await expect(screen.queryByRole("dialog")).toBeNull();
  },
});
