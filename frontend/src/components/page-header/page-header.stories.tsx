import preview from "#.storybook/preview";
import { Button } from "@/components/ui/button/button";
import { withWidth } from "@/storybook/decorators";
import { PageHeader } from "./page-header";

const meta = preview.meta({
  title: "Components/PageHeader",
  component: PageHeader,
  parameters: { layout: "padded" },
  args: { title: "Transactions" },
});

export const Default = meta.story();

export const WithActions = meta.story({
  args: {
    children: (
      <>
        <Button variant="outline">Export CSV</Button>
        <Button>Add transaction</Button>
      </>
    ),
  },
});

export const LongTitleManyActions = meta.story({
  args: {
    title: "Recurring bills and subscriptions for the Kazlauskai family household in Vilnius",
    children: (
      <>
        <Button variant="outline">Import</Button>
        <Button variant="outline">Export CSV</Button>
        <Button variant="outline">Export PDF</Button>
        <Button>Add recurring bill</Button>
      </>
    ),
  },
});

export const NarrowContainer = meta.story({
  args: WithActions.input.args,
  decorators: [withWidth("w-64 border border-dashed p-2")],
});
