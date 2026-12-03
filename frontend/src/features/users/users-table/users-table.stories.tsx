import preview from "#.storybook/preview";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { getMeMockHandler } from "@/api/generated/auth/auth.msw";
import {
  getDeactivateUserMockHandler,
  getReactivateUserMockHandler,
  getUpdateUserRoleMockHandler,
} from "@/api/generated/users/users.msw";
import { UserRole } from "@/lib/user-role";
import { storyRouter, withWidth } from "@/storybook/decorators";
import { currentUser, inactiveUser, longNameUser, memberUser, users } from "@/storybook/fixtures";
import { pending, withHandlers } from "@/storybook/handlers";
import { chooseOption, first, openedDialog } from "@/storybook/interactions";
import { UsersTable } from "./users-table";

const meta = preview.meta({
  title: "Features/Users/UsersTable",
  component: UsersTable,
  parameters: { layout: "padded", tanstack: { router: storyRouter("/users") } },
  args: { users, stale: false },
});

export const Default = meta.story();

export const SelfRow = meta.story({ args: { users: [currentUser] } });

export const OtherRow = meta.story({ args: { users: [memberUser] } });

export const ViewedByAnotherAdmin = meta.story({
  parameters: withHandlers(getMeMockHandler({ ...memberUser, role: UserRole.admin })),
});

export const InactiveUser = meta.story({ args: { users: [inactiveUser] } });

export const LongNameAndEmail = meta.story({
  args: {
    users: [longNameUser, { ...longNameUser, id: "long-name-admin", role: UserRole.admin }],
  },
});

export const Empty = meta.story({ args: { users: [] } });

export const FilteredNoMatches = meta.story({
  args: { users: [] },
  parameters: { tanstack: { router: storyRouter("/users", { search: "nobody", role: "Admin" }) } },
});

export const FilteredAndSorted = meta.story({
  args: { users: [longNameUser, memberUser] },
  parameters: {
    tanstack: {
      router: storyRouter("/users", {
        role: "Member",
        isActive: true,
        sort: "displayName",
        direction: "desc",
      }),
    },
  },
});

export const Stale = meta.story({ args: { stale: true } });

export const RoleChangePending = meta.story({
  parameters: withHandlers(getUpdateUserRoleMockHandler(pending)),
  play: async ({ canvas }) => {
    const role = first(
      await canvas.findAllByRole("combobox", {
        name: new RegExp(`${memberUser.displayName}$`, "u"),
      }),
    );
    await chooseOption(role, "Admin");
    await waitFor(() => expect(role).toHaveAttribute("aria-busy", "true"));
  },
});

export const DeactivatePending = meta.story({
  parameters: withHandlers(getDeactivateUserMockHandler(pending)),
  play: async ({ canvas }) => {
    const deactivate = first(
      await canvas.findAllByRole("button", {
        name: `Deactivate: ${memberUser.displayName}`,
      }),
    );
    await userEvent.click(deactivate);
    const confirm = within(await openedDialog("alertdialog"));
    await userEvent.click(confirm.getByRole("button", { name: "Deactivate" }));
    await waitFor(() => expect(deactivate).toHaveAttribute("aria-busy", "true"));
  },
});

export const ReactivatePending = meta.story({
  args: { users: [inactiveUser] },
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

export const OffersActionsPerRow = meta.story({
  play: async ({ canvas }) => {
    await canvas.findAllByRole("button", {
      name: `Reset password: ${memberUser.displayName}`,
    });
    const own = new RegExp(`: ${currentUser.displayName}$`, "u");
    await expect(canvas.queryAllByRole("button", { name: own })).toHaveLength(0);

    await userEvent.click(
      first(
        canvas.getAllByRole("button", {
          name: `Deactivate: ${memberUser.displayName}`,
        }),
      ),
    );
    const confirm = within(await openedDialog("alertdialog"));
    await expect(confirm.getByText(memberUser.displayName)).toBeVisible();
    await userEvent.click(confirm.getByRole("button", { name: "Cancel" }));

    await userEvent.click(
      first(
        canvas.getAllByRole("button", {
          name: `Reset password: ${memberUser.displayName}`,
        }),
      ),
    );
    await expect(
      within(await openedDialog()).getByText("Set a temporary password"),
    ).toBeInTheDocument();
  },
});

export const FiltersWithoutTheTableHeader = meta.story({
  play: async ({ canvas }) => {
    const filters = within(await canvas.findByRole("group", { name: "Filters" }));
    const role = filters.getByRole("combobox", { name: "Role" });
    await chooseOption(role, "Admin");
    await waitFor(() => expect(role).toHaveTextContent("Admin"));

    const status = filters.getByRole("combobox", { name: "Status" });
    await chooseOption(status, "Deactivated");
    await waitFor(() => expect(status).toHaveTextContent("Deactivated"));
  },
});

export const NarrowContainer = meta.story({
  decorators: [withWidth("card")],
});
