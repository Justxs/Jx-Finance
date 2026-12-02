import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { ThemeToggle } from "./theme-toggle";

const meta = preview.meta({
  title: "Components/ThemeToggle",
  component: ThemeToggle,
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("button", { name: "Toggle theme" });

    await userEvent.click(toggle);
    await expect(document.documentElement).toHaveClass("dark");

    await userEvent.click(toggle);
    await expect(document.documentElement).not.toHaveClass("dark");
  },
});

export const InToolbar = meta.story({
  render: () => (
    <div className="flex items-center gap-2 rounded-md border bg-card p-2">
      <span className="px-2 text-sm text-muted-foreground">Appearance</span>
      <ThemeToggle />
    </div>
  ),
});
