import preview from "#.storybook/preview";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { getSettleUpMockHandler } from "@/api/generated/households/households.msw";
import { QueryBoundary } from "@/components/query-boundary/query-boundary";
import { storyRouter, withWidth } from "@/storybook/decorators";
import {
  evenSettleUp,
  familyHousehold,
  memberUser,
  serverErrorProblem,
  settleUp,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { first, openedDialog } from "@/storybook/interactions";
import { SettleUpSection, SettleUpSkeleton } from "./settle-up";

const meta = preview.meta({
  title: "Features/Households/SettleUpSection",
  component: SettleUpSection,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/households") } },
  args: { household: familyHousehold },
  decorators: [withWidth("panel")],
  render: (args) => (
    <QueryBoundary fallback={<SettleUpSkeleton />}>
      <SettleUpSection {...args} />
    </QueryBoundary>
  ),
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("You are owed €42.50")).toBeVisible();
    await expect(canvas.getByText(`${memberUser.displayName} owes €42.50`)).toBeVisible();
    await expect(canvas.getByText(/^You owe \S*12\.00$/u)).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: /^Record payment: /u })).toHaveLength(2);
  },
});

export const RecordPayment = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      first(await canvas.findAllByRole("button", { name: /^Record payment: /u })),
    );
    const dialog = await openedDialog();
    await userEvent.click(await within(dialog).findByRole("button", { name: "Record payment" }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  },
});

export const FormerMember = meta.story({
  parameters: withHandlers(
    getSettleUpMockHandler({
      ...settleUp,
      balances: settleUp.balances.map((balance) => ({
        ...balance,
        isMember: balance.userId !== memberUser.id,
      })),
    }),
  ),
  play: async ({ canvas }) => {
    await expect((await canvas.findAllByText("Former member")).length).toBeGreaterThan(0);
  },
});

export const Even = meta.story({
  parameters: withHandlers(getSettleUpMockHandler(evenSettleUp)),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Everyone is even.")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Record payment" })).toBeNull();
  },
});

export const Loading = meta.story({
  parameters: withHandlers(getSettleUpMockHandler(pending)),
});

export const Failed = meta.story({
  parameters: withHandlers(getSettleUpMockHandler(failWith(serverErrorProblem))),
});

export const Lithuanian = meta.story({ globals: { locale: "lt" } });
