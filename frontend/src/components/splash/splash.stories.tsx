import preview from "#.storybook/preview";
import { Splash } from "./splash";

const meta = preview.meta({
  title: "Components/Splash",
  component: Splash,
  parameters: { layout: "fullscreen" },
});

export const Default = meta.story();
