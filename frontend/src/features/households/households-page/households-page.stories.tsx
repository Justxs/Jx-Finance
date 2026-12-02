import preview from "#.storybook/preview";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";
import {
  getCreateHouseholdMockHandler,
  getHouseholdsMockHandler,
} from "@/api/generated/households/households.msw";
import type { HouseholdResponse } from "@/api/generated/model";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import {
  familyHousehold,
  gardenHousehold,
  households,
  serverErrorProblem,
} from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  handlers,
  loadingHandlers,
  withHandlers,
} from "@/storybook/handlers";
import { openedDialog } from "@/storybook/interactions";
import { HouseholdsPage } from "./households-page";

const meta = preview.meta({
  title: "Features/Households/HouseholdsPage",
  component: HouseholdsPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/households") } },
  decorators: [withPageFrame],
});

export const Default = meta.story();

export const OwnerOnly = meta.story({
  parameters: withHandlers(getHouseholdsMockHandler([familyHousehold])),
});

export const MemberOnly = meta.story({
  parameters: withHandlers(getHouseholdsMockHandler([gardenHousehold])),
});

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

function createdHouseholdHandlers() {
  const created: HouseholdResponse[] = [];
  return [
    getHouseholdsMockHandler(() => [...households, ...created]),
    getCreateHouseholdMockHandler(async ({ request }) => {
      const body: unknown = await request.json();
      const name =
        typeof body === "object" && body !== null && "name" in body ? String(body.name) : "";
      const household: HouseholdResponse = {
        id: "00000000-0000-4000-8000-0000000000aa",
        name,
        myRole: "owner",
        members: familyHousehold.members.slice(0, 1),
        invitations: [],
      };
      created.push(household);
      return household;
    }),
    ...handlers,
  ];
}

export const CreatesHousehold = meta.story({
  parameters: { msw: { handlers: createdHouseholdHandlers() } },
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /create household|sukurti namų ūkį/i,
      }),
    );
    const dialog = await openedDialog();
    await fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "Summer house" },
    });
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: /create household|sukurti namų ūkį/i,
      }),
    );

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(await canvas.findByText("Summer house")).toBeVisible();
  },
});

export const CreateFails = meta.story({
  parameters: withHandlers(getCreateHouseholdMockHandler(failWith(serverErrorProblem))),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /create household|sukurti namų ūkį/i,
      }),
    );
    const dialog = await openedDialog();
    await fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "Kazlauskų šeima" },
    });
    await userEvent.click(
      within(dialog).getByRole("button", {
        name: /create household|sukurti namų ūkį/i,
      }),
    );

    await expect(await within(dialog).findByRole("alert")).toBeVisible();
    await expect(dialog).toBeVisible();
  },
});
