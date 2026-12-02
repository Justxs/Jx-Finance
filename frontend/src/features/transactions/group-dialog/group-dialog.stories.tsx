import preview from "#.storybook/preview";
import { expect, fireEvent, fn, userEvent, waitFor } from "storybook/test";
import {
  getCreateTransactionGroupMockHandler,
  getRenameTransactionGroupMockHandler,
  getTransactionGroupsMockHandler,
} from "@/api/generated/transaction-groups/transaction-groups.msw";
import { withWidth } from "@/storybook/decorators";
import {
  familyHousehold,
  ids,
  memberTakenProblem,
  referenceNotSharedProblem,
  transactionGroups,
  transactions,
  tripGroup,
} from "@/storybook/fixtures";
import { failWith, pending, withHandlers } from "@/storybook/handlers";
import { chooseOption, first } from "@/storybook/interactions";
import { GroupForm } from "./group-dialog";

const created = fn();
const renamed = fn();

const meta = preview.meta({
  title: "Features/Transactions/GroupDialog",
  component: GroupForm,
  args: {
    target: {
      kind: "selection",
      transactionIds: transactions.slice(0, 3).map((item) => item.id),
    },
    onClose: fn(),
    onGrouped: fn(),
  },
  decorators: [withWidth("dialog")],
});

export const FromTheSelection = meta.story({
  parameters: withHandlers(
    getCreateTransactionGroupMockHandler(async ({ request }) => {
      created(await request.json());
      return first(transactionGroups);
    }),
  ),
  play: async ({ canvas, args }) => {
    await expect(canvas.queryByRole("radiogroup")).toBeNull();
    await fireEvent.change(canvas.getByLabelText("Group name"), {
      target: { value: "Kelionė į Rygą" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Group" }));
    await waitFor(() =>
      expect(created).toHaveBeenCalledWith({
        name: "Kelionė į Rygą",
        transactionIds: transactions.slice(0, 3).map((item) => item.id),
        scope: "personal",
        householdId: null,
      }),
    );
    await waitFor(() => expect(args.onGrouped).toHaveBeenCalled());
  },
});

export const FromARowWithGroups = meta.story({
  args: {
    target: { kind: "row", transactionId: ids.transactions.uncategorised },
  },
  play: async ({ canvas }) => {
    const existing = await canvas.findByRole("radio", {
      name: "Existing group",
    });
    await userEvent.click(existing);
    await expect(await canvas.findByRole("combobox", { name: "Existing group" })).toBeVisible();
  },
});

export const FromARowWithNone = meta.story({
  args: {
    target: { kind: "row", transactionId: ids.transactions.uncategorised },
  },
  parameters: withHandlers(getTransactionGroupsMockHandler([])),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/You have no groups yet/)).toBeVisible();
    await expect(canvas.queryByRole("radiogroup")).toBeNull();
    await expect(canvas.getByLabelText("Group name")).toBeVisible();
  },
});

export const Renaming = meta.story({
  args: { target: { kind: "rename", group: tripGroup } },
  parameters: withHandlers(
    getRenameTransactionGroupMockHandler(async ({ params, request }) => {
      renamed(params.id, await request.json());
      return { ...tripGroup, name: "Kelionė į Taliną" };
    }),
  ),
  play: async ({ canvas, args }) => {
    const name = canvas.getByLabelText("Group name");
    await expect(name).toHaveValue(tripGroup.name);
    await expect(canvas.queryByRole("radiogroup")).toBeNull();
    await fireEvent.change(name, { target: { value: "Kelionė į Taliną" } });
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(renamed).toHaveBeenCalledWith(tripGroup.id, {
        name: "Kelionė į Taliną",
        scope: "personal",
        householdId: null,
      }),
    );
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await expect(args.onGrouped).not.toHaveBeenCalled();
  },
});

export const SharingWithTheHousehold = meta.story({
  parameters: withHandlers(
    getCreateTransactionGroupMockHandler(async ({ request }) => {
      created(await request.json());
      return first(transactionGroups);
    }),
  ),
  play: async ({ canvas }) => {
    await fireEvent.change(canvas.getByLabelText("Group name"), {
      target: { value: "Atostogos" },
    });
    await chooseOption(await canvas.findByRole("combobox", { name: "Visibility" }), "Shared");
    await chooseOption(
      await canvas.findByRole("combobox", { name: "Household" }),
      familyHousehold.name,
    );
    await userEvent.click(canvas.getByRole("button", { name: "Group" }));
    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: "shared",
          householdId: familyHousehold.id,
        }),
      ),
    );
  },
});

export const RowOnAPersonalAccount = meta.story({
  parameters: withHandlers(
    getCreateTransactionGroupMockHandler(failWith(referenceNotSharedProblem)),
  ),
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByLabelText("Group name"), {
      target: { value: "Atostogos" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Group" }));
    await expect(await canvas.findByRole("alert")).toBeVisible();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const Pending = meta.story({
  parameters: withHandlers(getCreateTransactionGroupMockHandler(pending)),
  play: async ({ canvas }) => {
    await fireEvent.change(canvas.getByLabelText("Group name"), {
      target: { value: "Remontas" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Group" }));
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: /Group/ })).toHaveAttribute("aria-busy", "true"),
    );
  },
});

export const MemberTaken = meta.story({
  parameters: withHandlers(getCreateTransactionGroupMockHandler(failWith(memberTakenProblem))),
  play: async ({ canvas, args }) => {
    await fireEvent.change(canvas.getByLabelText("Group name"), {
      target: { value: "Remontas" },
    });
    await userEvent.click(canvas.getByRole("button", { name: "Group" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "A row is already in another group. Remove it from that group first.",
    );
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});
