import preview from "#.storybook/preview";
import { Card } from "./card";

const meta = preview.meta({
  title: "UI/Card",
  component: Card,
});

export const Default = meta.story({
  render: () => (
    <Card className="w-80 p-6">
      <p className="text-sm font-medium">Sign in</p>
      <p className="mt-1 text-sm text-muted-foreground">
        A card holds an object that stands apart from the page.
      </p>
    </Card>
  ),
});

export const AsSection = meta.story({
  render: () => (
    <Card as="section" aria-label="Summary" className="w-80 p-4">
      <p className="text-sm">Rendered as a section element.</p>
    </Card>
  ),
});
