import preview from "#.storybook/preview";
import { TriangleAlert } from "lucide-react";
import { TextLink } from "./text-link";

const meta = preview.meta({
  title: "UI/TextLink",
  component: TextLink,
});

export const InASentence = meta.story({
  render: () => (
    <p className="text-sm text-muted-foreground">
      No budgets yet. <TextLink to="/budgets">Add a budget</TextLink>
    </p>
  ),
});
export const Warning = meta.story({
  render: () => (
    <TextLink to="/budgets" tone="warning">
      <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />1 of 5 budgets is over
    </TextLink>
  ),
});
