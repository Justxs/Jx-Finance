import preview from "#.storybook/preview";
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
