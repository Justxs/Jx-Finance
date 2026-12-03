import preview from "#.storybook/preview";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import {
  getCreateInvestmentTransactionMockHandler,
  getSecuritiesMockHandler,
} from "@/api/generated/investments/investments.msw";
import { withWidth } from "@/storybook/decorators";
import {
  accounts,
  brokerAccount,
  corporateActionEntries,
  investmentTransactions,
  unpricedStock,
  usStock,
  worldEtf,
} from "@/storybook/fixtures";
import { pending, withHandlers } from "@/storybook/handlers";
import { type Canvas, chooseOption, openedDialog } from "@/storybook/interactions";
import { InvestmentEntryForm } from "./investment-entry-form";

const meta = preview.meta({
  title: "Features/Investments/InvestmentEntryForm",
  component: InvestmentEntryForm,
  args: { accounts, accountId: brokerAccount.id, onClose: fn() },
  decorators: [withWidth("dialog")],
});

async function choose(canvas: Canvas, label: string | RegExp, option: string | RegExp) {
  await chooseOption(await canvas.findByLabelText(label), option);
}

function chooseType(label: string) {
  return ({ canvas }: { canvas: Canvas }) => choose(canvas, "Entry type", label);
}

async function fillBuy(canvas: Canvas) {
  await choose(canvas, "Security", new RegExp(`^${worldEtf.symbol}`));
  await userEvent.type(await canvas.findByLabelText("Quantity"), "10");
  await userEvent.type(await canvas.findByLabelText("Price per share (EUR)"), "98,40");
}

export const Buy = meta.story({});

export const Sell = meta.story({ play: chooseType("Sell") });

export const Dividend = meta.story({ play: chooseType("Dividend") });

export const WithholdingTax = meta.story({ play: chooseType("Withholding tax") });

export const Interest = meta.story({ play: chooseType("Interest") });

export const Fee = meta.story({ play: chooseType("Fee") });

export const Split = meta.story({ play: chooseType("Split") });

export const SymbolChange = meta.story({ play: chooseType("Symbol change") });

export const Merger = meta.story({ play: chooseType("Merger") });

export const SpinOff = meta.story({ play: chooseType("Spin-off") });

export const Pending = meta.story({
  parameters: withHandlers(getCreateInvestmentTransactionMockHandler(pending)),
  play: async ({ canvas, args }) => {
    await fillBuy(canvas);
    const submit = canvas.getByRole("button", { name: "Add entry" });
    await userEvent.click(submit);
    await waitFor(() => expect(submit).toHaveAttribute("aria-busy", "true"));
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const Dark = meta.story({ globals: { theme: "dark" } });

export const Lithuanian = meta.story({ globals: { locale: "lt" } });

export const NoSecurities = meta.story({ parameters: withHandlers(getSecuritiesMockHandler([])) });

export const DefaultsToInvestmentAccount = meta.story({
  args: { accountId: undefined },
  play: async ({ canvas }) => {
    await expect(await canvas.findByLabelText("Account")).toHaveTextContent(brokerAccount.name);
  },
});

export const SwitchingTypeChangesFields = meta.story({
  play: async ({ canvas }) => {
    await expect(await canvas.findByLabelText("Quantity")).toBeInTheDocument();
    await expect(canvas.getByLabelText("Price per share")).toBeInTheDocument();
    await expect(canvas.queryByLabelText("Amount")).not.toBeInTheDocument();

    await choose(canvas, "Entry type", "Interest");
    await expect(canvas.queryByLabelText("Quantity")).not.toBeInTheDocument();
    await expect(canvas.queryByLabelText("Price per share")).not.toBeInTheDocument();
    await expect(await canvas.findByLabelText("Amount")).toBeInTheDocument();
    await expect(canvas.getByLabelText("Security (optional)")).toBeInTheDocument();

    await choose(canvas, "Entry type", "Split");
    await expect(await canvas.findByLabelText("New shares per old share")).toBeInTheDocument();
    await expect(canvas.getByText("2 for a 2-for-1 split.")).toBeInTheDocument();
    await expect(canvas.getByText("No cash movement")).toBeInTheDocument();
  },
});

const sent = fn();

const sentSymbolChange = fn();

const sentMerger = fn();

const sentSpinOff = fn();

export const SpinOffWithoutAllocation = meta.story({
  parameters: withHandlers(
    getCreateInvestmentTransactionMockHandler(async ({ request }) => {
      sentSpinOff(await request.json());
      return corporateActionEntries[2]!;
    }),
  ),
  play: async ({ canvas, args }) => {
    await choose(canvas, "Entry type", "Spin-off");
    await expect(canvas.queryByLabelText("Quantity")).toBeNull();
    await choose(canvas, "Security", new RegExp(`^${worldEtf.symbol}`));
    await choose(canvas, "New security", new RegExp(`^${unpricedStock.symbol}`));
    await userEvent.type(await canvas.findByLabelText("Shares received"), "3");
    await expect(canvas.getByText("No cash movement")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Add entry" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await expect(sentSpinOff).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "spinOff",
        securityId: worldEtf.id,
        relatedSecurityId: unpricedStock.id,
        quantity: null,
        relatedQuantity: "3",
        costShare: null,
      }),
    );
  },
});

export const MergerForSharesAndCash = meta.story({
  parameters: withHandlers(
    getCreateInvestmentTransactionMockHandler(async ({ request }) => {
      sentMerger(await request.json());
      return corporateActionEntries[1]!;
    }),
  ),
  play: async ({ canvas, args }) => {
    await choose(canvas, "Entry type", "Merger");
    await choose(canvas, "Security", new RegExp(`^${unpricedStock.symbol}`));
    await userEvent.type(await canvas.findByLabelText("Shares given up"), "40");
    await userEvent.click(canvas.getByRole("button", { name: "Add entry" }));
    await expect(
      await canvas.findByText("Enter the cash received, or choose the security received."),
    ).toBeInTheDocument();

    await choose(canvas, "Security received (optional)", new RegExp(`^${worldEtf.symbol}`));
    await userEvent.type(await canvas.findByLabelText("Shares received"), "12");
    await expect(canvas.queryByLabelText("Cost carried into the new shares (%)")).toBeNull();
    await userEvent.type(canvas.getByLabelText("Cash received (EUR)"), "250");
    await expect(await canvas.findByText("+€250.00")).toBeInTheDocument();
    await userEvent.type(
      await canvas.findByLabelText("Cost carried into the new shares (%)"),
      "62,5",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Add entry" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await expect(sentMerger).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "merger",
        securityId: unpricedStock.id,
        relatedSecurityId: worldEtf.id,
        quantity: "40",
        relatedQuantity: "12",
        amount: "250",
        costShare: "62.5",
      }),
    );
  },
});

export const ImportedMergerTakesOnlyTheCostShare = meta.story({
  args: { editing: corporateActionEntries[1] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/Only the share of the cost/)).toBeInTheDocument();
    await expect(canvas.queryByLabelText("Entry type")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(
      await canvas.findByText("Enter a percentage from 0 to 100 with up to 6 decimals."),
    ).toBeInTheDocument();
  },
});

export const SymbolChangeMovesTheHolding = meta.story({
  parameters: withHandlers(
    getCreateInvestmentTransactionMockHandler(async ({ request }) => {
      sentSymbolChange(await request.json());
      return investmentTransactions[0]!;
    }),
  ),
  play: async ({ canvas, args }) => {
    await choose(canvas, "Entry type", "Symbol change");
    await choose(canvas, "Security", new RegExp(`^${worldEtf.symbol}`));
    await choose(canvas, "Moves to", new RegExp(`^${worldEtf.symbol}`));
    await userEvent.type(await canvas.findByLabelText("Shares moved"), "10");
    await expect(canvas.getByText("No cash movement")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Add entry" }));
    await expect(await canvas.findByText("Choose a different security.")).toBeInTheDocument();

    await choose(canvas, "Moves to", new RegExp(`^${unpricedStock.symbol}`));
    await userEvent.click(canvas.getByRole("button", { name: "Add entry" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await expect(sentSymbolChange).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "symbolChange",
        securityId: worldEtf.id,
        relatedSecurityId: unpricedStock.id,
        quantity: "10",
        amount: null,
      }),
    );
  },
});

export const BuyShowsCashEffect = meta.story({
  parameters: withHandlers(
    getCreateInvestmentTransactionMockHandler(async ({ request }) => {
      sent(await request.json());
      return investmentTransactions[0]!;
    }),
  ),
  play: async ({ canvas, args }) => {
    await fillBuy(canvas);
    await userEvent.type(canvas.getByLabelText("Fee (optional)"), "1,25");
    await expect(await canvas.findByText("−€985.25")).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Add entry" }));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await expect(sent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "buy",
        accountId: brokerAccount.id,
        securityId: worldEtf.id,
        quantity: "10",
        price: "98.40",
        fee: "1.25",
        amount: null,
      }),
    );
  },
});

export const DividendUsesSecurityCurrency = meta.story({
  play: async ({ canvas }) => {
    await choose(canvas, "Entry type", "Dividend");
    await choose(canvas, "Security", new RegExp(`^${usStock.symbol}`));
    await userEvent.type(await canvas.findByLabelText("Amount (USD)"), "9.96");
    await expect(await canvas.findByText("+$9.96")).toBeInTheDocument();
  },
});

export const ValidationErrors = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Add entry" }));
    await expect(await canvas.findByText("Choose a security.")).toBeInTheDocument();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
});

export const AddedSecurityBecomesSelected = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Add security" }));

    const dialog = within(await openedDialog());
    await userEvent.type(await dialog.findByLabelText("Symbol"), "iwda");
    await userEvent.type(dialog.getByLabelText("Name"), "iShares Core MSCI World UCITS ETF");
    await userEvent.click(dialog.getByRole("button", { name: "Add security" }));

    await waitFor(() => expect(canvas.getByLabelText("Security")).toHaveTextContent(/^IWDA/));
  },
});
