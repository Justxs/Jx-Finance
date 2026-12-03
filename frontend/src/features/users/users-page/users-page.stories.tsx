import preview from "#.storybook/preview";
import { expect, fireEvent, screen, userEvent, waitFor, within } from "storybook/test";
import { getMeMockHandler } from "@/api/generated/auth/auth.msw";
import {
  getDeactivateUserMockHandler,
  getReactivateUserMockHandler,
  getUpdateUserRoleMockHandler,
  getUsersMockHandler,
} from "@/api/generated/users/users.msw";
import { UserRole } from "@/lib/user-role";
import { storyRouter, withPageFrame } from "@/storybook/decorators";
import {
  adminPassword,
  inactiveUser,
  lastAdministratorProblem,
  longNameUser,
  memberUser,
  serverErrorProblem,
} from "@/storybook/fixtures";
import {
  emptyHandlers,
  errorHandlers,
  failWith,
  loadingHandlers,
  pending,
  withHandlers,
} from "@/storybook/handlers";
import { chooseOption, first, openedDialog } from "@/storybook/interactions";
import { UsersPage } from "./users-page";

const meta = preview.meta({
  title: "Features/Users/UsersPage",
  component: UsersPage,
  parameters: { layout: "fullscreen", tanstack: { router: storyRouter("/users") } },
  decorators: [withPageFrame],
});

export const Default = meta.story();

export const FilteredByRole = meta.story({
  parameters: { tanstack: { router: storyRouter("/users", { role: "Admin" }) } },
});

export const InactiveOnly = meta.story({
  parameters: { tanstack: { router: storyRouter("/users", { isActive: false }) } },
});

export const SearchNoMatches = meta.story({
  parameters: { tanstack: { router: storyRouter("/users", { search: "nobody" }) } },
});

export const SortedByNameDescending = meta.story({
  parameters: {
    tanstack: { router: storyRouter("/users", { sort: "displayName", direction: "desc" }) },
  },
});

export const OnlyCurrentUser = meta.story({
  parameters: { msw: { handlers: emptyHandlers } },
});

export const NoUsers = meta.story({
  parameters: withHandlers(getUsersMockHandler([])),
});

export const SignedInAsAnotherAdmin = meta.story({
  parameters: withHandlers(getMeMockHandler({ ...memberUser, role: UserRole.admin })),
});

export const LongNamesAndInactive = meta.story({
  parameters: withHandlers(getUsersMockHandler([longNameUser, inactiveUser])),
});

export const Loading = meta.story({
  parameters: { msw: { handlers: loadingHandlers } },
});

export const ServerError = meta.story({
  parameters: { msw: { handlers: errorHandlers } },
});

export const DeactivatesUserAfterConfirmation = meta.story({
  play: async ({ canvas }) => {
    const deactivate = first(
      await canvas.findAllByRole("button", {
        name: `Deactivate: ${memberUser.displayName}`,
      }),
    );
    await userEvent.click(deactivate);

    const confirm = within(await openedDialog("alertdialog"));
    await expect(confirm.getByText(memberUser.displayName)).toBeVisible();
    await expect(confirm.getByText(/signed out everywhere/u)).toBeVisible();
    await userEvent.click(confirm.getByRole("button", { name: "Deactivate" }));

    await expect(await screen.findByText("User deactivated")).toBeInTheDocument();
  },
});

export const CancelsDeactivation = meta.story({
  play: async ({ canvas }) => {
    const deactivate = first(
      await canvas.findAllByRole("button", {
        name: `Deactivate: ${memberUser.displayName}`,
      }),
    );
    await userEvent.click(deactivate);
    const confirm = within(await openedDialog("alertdialog"));
    await userEvent.click(confirm.getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(deactivate).toBeEnabled();
  },
});

export const DeactivationFails = meta.story({
  parameters: withHandlers(getDeactivateUserMockHandler(failWith(serverErrorProblem))),
  play: async ({ canvas }) => {
    const deactivate = first(
      await canvas.findAllByRole("button", {
        name: `Deactivate: ${memberUser.displayName}`,
      }),
    );
    await userEvent.click(deactivate);
    const confirm = within(await openedDialog("alertdialog"));
    await userEvent.click(confirm.getByRole("button", { name: "Deactivate" }));

    await expect(await screen.findByText(serverErrorProblem.title)).toBeInTheDocument();
  },
});

const secondAdmin = { ...memberUser, role: UserRole.admin };

export const DeactivatingLastAdministratorRefused = meta.story({
  parameters: withHandlers(
    getUsersMockHandler([secondAdmin]),
    getDeactivateUserMockHandler(failWith(lastAdministratorProblem)),
  ),
  play: async ({ canvas }) => {
    const deactivate = first(
      await canvas.findAllByRole("button", {
        name: `Deactivate: ${secondAdmin.displayName}`,
      }),
    );
    await userEvent.click(deactivate);
    const confirm = within(await openedDialog("alertdialog"));
    await userEvent.click(confirm.getByRole("button", { name: "Deactivate" }));

    const refusals = await screen.findAllByText("At least one active administrator must remain.");
    await expect(refusals.length).toBeGreaterThan(0);
  },
});

export const DemotingLastAdministratorRefused = meta.story({
  parameters: withHandlers(
    getUsersMockHandler([secondAdmin]),
    getUpdateUserRoleMockHandler(failWith(lastAdministratorProblem)),
  ),
  play: async ({ canvas }) => {
    const role = first(
      await canvas.findAllByRole("combobox", {
        name: new RegExp(`${secondAdmin.displayName}$`, "u"),
      }),
    );
    await chooseOption(role, "Member");

    const refusals = await screen.findAllByText("At least one active administrator must remain.");
    await expect(refusals.length).toBeGreaterThan(0);
  },
});

export const ReactivatesUser = meta.story({
  play: async ({ canvas }) => {
    const reactivate = first(
      await canvas.findAllByRole("button", {
        name: `Reactivate: ${inactiveUser.displayName}`,
      }),
    );
    await userEvent.click(reactivate);

    await expect(await screen.findByText("User reactivated")).toBeInTheDocument();
  },
});

export const ReactivationPending = meta.story({
  parameters: withHandlers(getReactivateUserMockHandler(pending)),
  play: async ({ canvas }) => {
    const reactivate = first(
      await canvas.findAllByRole("button", {
        name: `Reactivate: ${inactiveUser.displayName}`,
      }),
    );
    await userEvent.click(reactivate);

    await waitFor(() => expect(reactivate).toHaveAttribute("aria-busy", "true"));
  },
});

export const ResetsPassword = meta.story({
  play: async ({ canvas }) => {
    const reset = first(
      await canvas.findAllByRole("button", {
        name: `Reset password: ${memberUser.displayName}`,
      }),
    );
    await userEvent.click(reset);

    const dialog = within(await openedDialog());
    await fireEvent.change(dialog.getByLabelText("Temporary password"), {
      target: { value: "Temporary-42-horse" },
    });
    await fireEvent.change(dialog.getByLabelText("Your current password"), {
      target: { value: adminPassword },
    });
    const submit = dialog.getByRole("button", { name: "Reset password" });
    await waitFor(() => expect(submit).toBeEnabled());
    await userEvent.click(submit);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expect(await screen.findByText(/^Password reset\./u)).toBeInTheDocument();
  },
});

export const ChangesRole = meta.story({
  play: async ({ canvas }) => {
    const role = first(
      await canvas.findAllByRole("combobox", {
        name: new RegExp(`${memberUser.displayName}$`),
      }),
    );
    await chooseOption(role, /^(admin|administratorius)/i);

    await expect(await screen.findByText(/role updated|rolė atnaujinta/i)).toBeInTheDocument();
  },
});

export const CreatesUser = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /create user|sukurti naudotoją/i,
      }),
    );
    const dialog = within(await openedDialog());
    await fireEvent.change(dialog.getByLabelText(/display name|rodomas vardas/i), {
      target: { value: "Ona Petrauskienė" },
    });
    await fireEvent.change(dialog.getByLabelText(/^(email|el\. paštas)/i), {
      target: { value: "ona.petrauskiene@example.lt" },
    });
    await fireEvent.change(dialog.getByLabelText(/^(password|slaptažodis)/i), {
      target: { value: "Correct-horse-42" },
    });
    await userEvent.click(dialog.getByRole("button", { name: /create user|sukurti naudotoją/i }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
});
