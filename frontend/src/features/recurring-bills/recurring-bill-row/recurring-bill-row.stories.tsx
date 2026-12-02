import preview from "#.storybook/preview";
import { expect, fn, userEvent } from "storybook/test";
import { Rows } from "@/components/ui/rows/rows";
import { byId, nameById } from "@/lib/options";
import {
  accounts,
  categories,
  checkingAccount,
  dueSoonBill,
  familyHousehold,
  inactiveBill,
  incomeBill,
  lapsedBill,
  overdueBill,
  priceRiseBill,
  recurringBills,
  savingsAccount,
  transferBill,
  variableBill,
} from "@/storybook/fixtures";
import { chooseMenuItem } from "@/storybook/interactions";
import { RecurringBillRow } from "./recurring-bill-row";

const longNameBill = recurringBills.find((bill) => bill.accountId === null) ?? dueSoonBill;

const meta = preview.meta({
  title: "Features/RecurringBills/RecurringBillRow",
  component: RecurringBillRow,
  args: {
    bill: dueSoonBill,
    accountById: byId(accounts),
    categoryNames: nameById(categories),
    onEdit: fn(),
    onConfirm: fn(),
    onDelete: fn(),
    deletePending: false,
    deleteDisabled: false,
  },
  decorators: [
    function withList(Story) {
      return (
        <Rows className="w-[min(56rem,calc(100vw-3rem))]">
          <Story />
        </Rows>
      );
    },
  ],
});

export const Default = meta.story();

export const DueSoon = meta.story({ args: { bill: dueSoonBill } });

export const Overdue = meta.story({ args: { bill: overdueBill } });

export const PriceRise = meta.story({
  args: { bill: priceRiseBill, onUpdateAmount: fn() },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(/Charged €27\.99 on .*, expected €24\.99/u)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Update expected amount" }));
    await expect(args.onUpdateAmount).toHaveBeenCalledOnce();
  },
});

export const PriceRiseOnAVariableEntry = meta.story({
  args: {
    bill: {
      ...variableBill,
      latestMatch: {
        date: "2026-09-03",
        amount: "61.40",
        expected: "48.20",
        isPriceRise: true,
      },
    },
    onUpdateAmount: fn(),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/expected €48\.20/u)).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Update expected amount" })).toBeNull();
  },
});

export const InTheAccountCurrency = meta.story({
  args: { accountById: byId([{ ...checkingAccount, currency: "usd" }]) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("$24.99")).toBeVisible();
  },
});

export const Variable = meta.story({ args: { bill: variableBill } });

export const PossiblyCancelled = meta.story({
  args: { bill: lapsedBill, possiblyCancelled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Possibly cancelled")).toBeVisible();
    await expect(
      canvas.getByText(/No payment matched its last two due dates./u),
    ).toBeInTheDocument();
  },
});

export const Inactive = meta.story({ args: { bill: inactiveBill } });

export const Income = meta.story({
  args: { bill: incomeBill },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Income")).toBeVisible();
    await expect(canvas.getByText("+€2,180.00")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Record income" })).toBeVisible();
  },
});

export const Transfer = meta.story({
  args: { bill: transferBill },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Transfer")).toBeVisible();
    await expect(canvas.getByText(new RegExp(`→ ${savingsAccount.name}`, "u"))).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Record transfer" })).toBeVisible();
  },
});

export const RecordTransferRequestsConfirm = meta.story({
  args: { bill: transferBill },
  play: async ({ args, canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: /^(record transfer|registruoti pervedimą)$/i,
      }),
    );
    await expect(args.onConfirm).toHaveBeenCalledOnce();
  },
});

export const LongNameYearlyNoAccount = meta.story({
  args: { bill: longNameBill },
});

export const NoCategoryNoAccount = meta.story({
  args: { bill: { ...dueSoonBill, categoryId: null, accountId: null } },
});

export const UnknownCategoryAndAccount = meta.story({
  args: { accountById: new Map(), categoryNames: new Map() },
});

export const DeletePending = meta.story({
  args: { deletePending: true, deleteDisabled: true },
});

export const DeleteDisabled = meta.story({ args: { deleteDisabled: true } });

export const EditRequestsEdit = meta.story({
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^(edit|redaguoti)(:|$)/i }));
    await expect(args.onEdit).toHaveBeenCalledOnce();
  },
});

export const InactiveCannotRecord = meta.story({
  args: { bill: inactiveBill },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", {
        name: /^(record payment|registruoti mokėjimą)$/i,
      }),
    ).toBeDisabled();
  },
});

export const MarkDoneWhenDue = meta.story({
  args: { bill: overdueBill, onMarkDone: fn() },
  play: async ({ args, canvas }) => {
    await chooseMenuItem(
      canvas.getByRole("button", { name: `Actions: ${overdueBill.name}` }),
      "Mark as done",
    );
    await expect(args.onMarkDone).toHaveBeenCalledOnce();
  },
});

export const MarkDonePending = meta.story({
  args: { bill: dueSoonBill, onMarkDone: fn(), markDonePending: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: `Actions: ${dueSoonBill.name}` }),
    ).toHaveAttribute("aria-busy", "true");
  },
});

export const NoMarkDoneForALaterEntry = meta.story({
  args: { bill: incomeBill, onMarkDone: fn() },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button", { name: /^Actions:/u })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /^Mark as done/u })).toBeNull();
  },
});

export const SharedWithHousehold = meta.story({
  args: {
    bill: { ...dueSoonBill, scope: "shared", householdId: familyHousehold.id },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Shared · Kazlauskų šeima")).toBeVisible();
  },
});
