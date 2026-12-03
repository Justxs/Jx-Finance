import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { adminNavPages, navPages } from "@/lib/navigation";
import { storyRouter } from "@/storybook/decorators";
import { MobileNav } from "./mobile-nav";

const meta = preview.meta({
  title: "Components/MobileNav",
  component: MobileNav,
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: {
        phone: {
          name: "Phone 375",
          styles: { width: "375px", height: "812px" },
          type: "mobile",
        },
      },
    },
  },
  globals: { viewport: { value: "phone", isRotated: false } },
  args: { pages: navPages },
});

export const Default = meta.story();

export const ActiveRoute = meta.story({
  parameters: { tanstack: { router: storyRouter("/transactions") } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Transactions" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
});

export const Administrator = meta.story({
  args: { pages: [...navPages, ...adminNavPages] },
});
