import preview from "#.storybook/preview";
import { byId } from "@/lib/options";
import { withWidth } from "@/storybook/decorators";
import { ids, tags } from "@/storybook/fixtures";
import { TagChips } from "./tag-chips";

const tagById = byId(tags);

const meta = preview.meta({
  title: "Components/TagChips",
  component: TagChips,
  args: { tagIds: [ids.tags.holiday, ids.tags.car], tagById },
  decorators: [withWidth("card")],
});

export const Default = meta.story();

export const One = meta.story({ args: { tagIds: [ids.tags.reimbursable] } });

export const Overflowing = meta.story({
  args: { tagIds: tags.map((tag) => tag.id) },
});

export const UnknownTag = meta.story({
  args: { tagIds: [ids.tags.holiday, "00000000-0000-4000-8000-000000000999"] },
});

export const None = meta.story({ args: { tagIds: [] } });
