import preview from "#.storybook/preview";
import {
  getDebtsMockHandler,
  getNetWorthHistoryMockHandler,
} from "@/api/generated/net-worth/net-worth.msw";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import { serverErrorProblem } from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  loadingHandlers,
  withHandlers,
} from "@/storybook/handlers";
import { NetWorthPage } from "./net-worth-page";

const meta = preview.meta({
  title: "Features/NetWorth/NetWorthPage",
  component: NetWorthPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/net-worth") } },
  decorators: [withPageFrame],
});

export const Default = meta.story();

export const Empty = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const OnlyHistoryFails = meta.story({
  parameters: withHandlers(getNetWorthHistoryMockHandler(failWith(serverErrorProblem))),
});

export const AssetsWithoutDebts = meta.story({
  parameters: withHandlers(getDebtsMockHandler([])),
});
