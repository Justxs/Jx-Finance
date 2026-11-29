import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor } from "storybook/test";
import {
  getAcceptHouseholdInvitationMockHandler,
  getHouseholdInvitationsMockHandler,
} from "@/api/generated/households/households.msw";
import { QueryBoundary } from "@/components/query-boundary/query-boundary";
import { receivedInvitations, serverErrorProblem } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { ReceivedInvitations } from "./received-invitations";

const meta = {
  title: "Features/Households/ReceivedInvitations",
  component: ReceivedInvitations,
  parameters: { route: "/households" },
  render: () => (
    <div className="w-[40rem] max-w-full">
      <QueryBoundary fallback={null} errorSubject="Invitations">
        <ReceivedInvitations />
      </QueryBoundary>
    </div>
  ),
} satisfies Meta<typeof ReceivedInvitations>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Draugų butas Vilniuje")).toBeVisible();
    await expect(canvas.getByText(/Invited by/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Accept: Draugų butas Vilniuje" }));
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Decline: Draugų butas Vilniuje" })).toBeDisabled(),
    );
  },
};

export const Several: Story = {
  parameters: withHandlers(
    getHouseholdInvitationsMockHandler([
      ...receivedInvitations,
      {
        ...receivedInvitations[0]!,
        id: "22222222-0000-4000-8000-000000000013",
        householdName: "Sodininkų bendrija „Ąžuolynas“ – bendros išlaidos ir kelio remontas",
        role: "owner",
      },
    ]),
  ),
};

export const Accepting: Story = {
  parameters: withHandlers(getAcceptHouseholdInvitationMockHandler(pending)),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Accept: Draugų butas Vilniuje" }),
    );
  },
};

export const AcceptFails: Story = {
  parameters: withHandlers(getAcceptHouseholdInvitationMockHandler(failWith(serverErrorProblem))),
};

export const Empty: Story = { parameters: { msw: { handlers: emptyHandlers } } };

export const Loading: Story = { parameters: { msw: { handlers: loadingHandlers } } };

export const ServerError: Story = { parameters: { msw: { handlers: errorHandlers } } };
