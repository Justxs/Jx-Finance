import preview from "#.storybook/preview";
import { SplitColumns } from "./split-columns";

const meta = preview.meta({
  title: "UI/SplitColumns",
  component: SplitColumns,
});

export const Default = meta.story({
  render: () => (
    <SplitColumns className="w-[min(90vw,64rem)] gap-y-4">
      <p className="border-t-2 border-rule pt-2 text-sm">Five parts</p>
      <p className="border-t-2 border-rule pt-2 text-sm">Seven parts</p>
    </SplitColumns>
  ),
});
