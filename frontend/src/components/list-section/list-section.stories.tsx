import preview from "#.storybook/preview";
import { withWidth } from "@/storybook/decorators";
import { ListSection } from "./list-section";

const meta = preview.meta({
  title: "Components/ListSection",
  component: ListSection,
  args: {
    title: "Tags",
    count: 3,
    emptyText: "No tags yet.",
    children: ["Holiday", "Kids", "Repairs"].map((name) => (
      <li key={name} className="py-2 text-sm">
        {name}
      </li>
    )),
  },
  decorators: [withWidth("form")],
});

export const Default = meta.story();

export const WithDescription = meta.story({
  args: {
    description: "Tags cut across categories, so one purchase can carry several.",
  },
});

export const Empty = meta.story({ args: { count: 0, children: null } });
