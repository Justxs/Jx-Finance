import preview from "#.storybook/preview";
import { TornEdge } from "./torn-edge";

const meta = preview.meta({
  title: "Components/TornEdge",
  component: TornEdge,
  parameters: { layout: "fullscreen" },
  render: () => (
    <div className="pb-16">
      <div className="relative isolate h-32 bg-hero">
        <TornEdge />
      </div>
    </div>
  ),
});

export const OnTheBand = meta.story();

export const Dark = meta.story({ globals: { theme: "dark" } });
