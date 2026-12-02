import preview from "#.storybook/preview";
import { Suspense } from "react";
import { getMeMockHandler } from "@/api/generated/auth/auth.msw";
import { savePreferences } from "@/stores/preferences";
import { storyRouter } from "@/storybook/decorators";
import { longNameUser, memberUser } from "@/storybook/fixtures";
import { pending, withHandlers } from "@/storybook/handlers";
import { AppSidebar, AppSidebarSkeleton } from "./app-sidebar";

function SidebarExample() {
  return (
    <div className="flex min-h-screen">
      <Suspense fallback={<AppSidebarSkeleton />}>
        <AppSidebar />
      </Suspense>
      <main className="flex-1 p-6 text-sm text-muted-foreground">
        Page content. The sidebar is hidden below the md breakpoint.
      </main>
    </div>
  );
}

const meta = preview.meta({
  title: "Components/AppSidebar",
  component: AppSidebar,
  parameters: { layout: "fullscreen" },
  render: () => <SidebarExample />,
  beforeEach: () => {
    savePreferences({ sidebarCollapsed: false });
  },
});

export const Default = meta.story();

export const ActiveRoute = meta.story({
  parameters: { tanstack: { router: storyRouter("/transactions") } },
});

export const Collapsed = meta.story({
  beforeEach: () => {
    savePreferences({ sidebarCollapsed: true });
    return () => savePreferences({ sidebarCollapsed: false });
  },
});

export const Loading = meta.story({
  parameters: withHandlers(getMeMockHandler(pending)),
});

export const MemberWithoutUsersLink = meta.story({
  parameters: withHandlers(getMeMockHandler(memberUser)),
});

export const LongUserName = meta.story({
  parameters: withHandlers(getMeMockHandler(longNameUser)),
});
