import preview from "#.storybook/preview";
import { useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { TagResponse } from "@/api/generated/model";
import { withWidth } from "@/storybook/decorators";
import { ids, many, tags } from "@/storybook/fixtures";
import { TagPicker } from "./tag-picker";

const manyTags: TagResponse[] = many(tags, 24);

interface HarnessProps {
  tags: TagResponse[];
  initial?: string[];
  onChange: (next: string[]) => void;
}

const NOTHING: string[] = [];

function TagPickerHarness({ tags: list, initial = NOTHING, onChange }: Readonly<HarnessProps>) {
  const [value, setValue] = useState<string[]>(initial);

  return (
    <TagPicker
      tags={list}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

const meta = preview.meta({
  title: "Components/TagPicker",
  component: TagPickerHarness,
  args: { tags, onChange: fn() },
  decorators: [withWidth("card")],
});

export const Default = meta.story();

export const SomeChosen = meta.story({
  args: { initial: [ids.tags.holiday, ids.tags.car] },
});

export const NoTags = meta.story({ args: { tags: [] } });

export const WithSearch = meta.story({ args: { tags: manyTags } });

export const ChoosingATag = meta.story({
  play: async ({ canvas, args }) => {
    const boxes = await canvas.findAllByRole("checkbox");
    await userEvent.click(boxes[0]!);
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith([ids.tags.holiday]));
  },
});
