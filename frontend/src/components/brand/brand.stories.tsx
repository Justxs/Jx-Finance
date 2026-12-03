import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { getPublicSettingsMockHandler } from "@/api/generated/settings/settings.msw";
import { publicSettings } from "@/storybook/fixtures";
import { withHandlers } from "@/storybook/handlers";
import { Brand, BrandMark } from "./brand";

const longInstanceName =
  "Pranauskų šeimos namų ūkio buhalterija – Vilniaus, Kauno ir Klaipėdos būstų bei bendrų sąskaitų apskaita";

const meta = preview.meta({
  title: "Components/Brand",
  component: Brand,
});

export const Lockup = meta.story();

export const Small = meta.story({ args: { size: "sm" } });

export const Large = meta.story({ args: { size: "lg" } });

export const Stacked = meta.story({ args: { size: "lg", stacked: true } });

export const Compact = meta.story({ args: { compact: true } });

export const Dark = meta.story({ globals: { theme: "dark" } });

export const MarkSizes = meta.story({
  render: () => (
    <div className="flex items-end gap-4">
      <BrandMark className="h-32" title="Jx Finance" />
      <BrandMark className="h-16" />
      <BrandMark className="h-8" />
      <BrandMark small className="h-6" />
      <BrandMark small className="h-4" />
    </div>
  ),
});

export const OnSidebarSurface = meta.story({
  render: () => (
    <div className="flex w-58 items-center bg-sidebar px-6 py-5">
      <Brand />
    </div>
  ),
});

export const LongInstallationName = meta.story({
  parameters: withHandlers(
    getPublicSettingsMockHandler({
      ...publicSettings,
      instanceName: longInstanceName,
    }),
  ),
  render: () => (
    <div className="flex flex-col gap-8">
      <div className="flex w-58 items-center bg-sidebar px-6 py-5">
        <Brand />
      </div>
      <div className="w-96 max-w-full">
        <Brand size="lg" stacked />
      </div>
    </div>
  ),
  play: async ({ canvas }) => {
    const names = await canvas.findAllByTitle(longInstanceName);
    await expect(names[0]).toHaveClass("truncate");
    await expect(names[1]).toHaveClass("line-clamp-2");
  },
});

export const ClearSpace = meta.story({
  render: () => (
    <div className="inline-block border border-dashed p-8">
      <Brand size="lg" />
    </div>
  ),
});
