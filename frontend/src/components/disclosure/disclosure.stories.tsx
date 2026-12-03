import preview from "#.storybook/preview";
import { Disclosure } from "./disclosure";

const meta = preview.meta({
  title: "Components/Disclosure",
  component: Disclosure,
  args: {
    summary: "Closed positions (3)",
    children: (
      <p className="max-w-prose text-sm text-muted-foreground">
        Positions you have fully sold stay here with their realized gain and dividends.
      </p>
    ),
  },
});

export const Default = meta.story();

export const DefaultOpen = meta.story({ args: { defaultOpen: true } });

export const Divided = meta.story({
  args: {
    className: "mt-6 border-t pt-3 text-sm",
    summary: "How do I set up a Flex Query?",
  },
});
