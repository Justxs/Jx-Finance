import preview from "#.storybook/preview";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "./button";

const meta = preview.meta({
  title: "UI/Button",
  component: Button,
  args: { children: "Save changes" },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "default",
        "outline",
        "ghost",
        "outline-destructive",
        "destructive",
        "link",
        "link-muted",
      ],
    },
    size: {
      control: "select",
      options: ["default", "sm", "lg", "icon", "icon-sm", "inline"],
    },
  },
});

export const Default = meta.story();

export const Pending = meta.story({ args: { pending: true } });

export const Disabled = meta.story({ args: { disabled: true } });

export const Variants = meta.story({
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Default</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="outline-destructive">Remove</Button>
      <Button variant="ghost" size="icon" aria-label="Delete">
        <Trash2 />
      </Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="link" size="inline">
        Link
      </Button>
      <Button variant="link-muted" size="inline">
        Muted link
      </Button>
    </div>
  ),
});

export const Sizes = meta.story({
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm">Small</Button>
      <Button>Default</Button>
      <Button size="lg">Large</Button>
      <Button size="icon" aria-label="Delete">
        <Trash2 />
      </Button>
      <Button size="icon" pending aria-label="Delete">
        <Trash2 />
      </Button>
    </div>
  ),
});

export const WithIcon = meta.story({
  render: () => (
    <Button>
      <Plus />
      Add transaction
    </Button>
  ),
});
