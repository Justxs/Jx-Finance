import { describe, expect, test } from "vite-plus/test";
import type { CategoryResponse, FlowType, ImportPreviewRow } from "@/api/generated/model";
import {
  applyCategory,
  categoryTargetCount,
  importDateRange,
  refundPatch,
  selectAllPatch,
  summarizeSelection,
  toPreviewRows,
  viewCounts,
  visibleRowIndexes,
} from "./preview-rows";

function category(id: string, name: string, type: FlowType): CategoryResponse {
  return {
    id,
    name,
    type,
    icon: null,
    isDefault: false,
    scope: "personal",
    householdId: null,
    isMine: true,
  };
}

const food = category("food", "Food", "expense");

function row(
  importRef: string,
  description: string | null,
  type: FlowType,
  amount: string,
  flags: Partial<ImportPreviewRow> = {},
): ImportPreviewRow {
  return {
    importRef,
    date: "2026-09-18",
    payee: null,
    description,
    amount,
    type,
    isDuplicate: false,
    looksLikeTransfer: false,
    currency: "eur",
    suggestedCategoryId: null,
    suggestedTagIds: [],
    matchedRuleName: null,
    isReversal: false,
    suggestedTransferAccountId: null,
    ...flags,
  };
}

describe("category suggestions", () => {
  test("a row takes the server's suggestion with its rule name and tags", () => {
    const rows = toPreviewRows([
      row("1", "Trafi bilietas", "expense", "29.00", {
        suggestedCategoryId: "transport",
        suggestedTagIds: ["commute"],
        matchedRuleName: "Transport",
        categorySource: "rule",
      }),
      row("2", "Trafi bilietas", "expense", "29.00", {
        suggestedCategoryId: "food",
        categorySource: "recall",
      }),
      row("3", "Trafi", "expense", "5.00"),
    ]);

    expect(
      rows.map((item) => [item.categoryId, item.categorySuggested, item.ruleName, item.tagIds]),
    ).toEqual([
      ["transport", true, "Transport", ["commute"]],
      ["food", true, null, []],
      ["", false, null, []],
    ]);
  });

  test("a rule that only adds tags keeps its name and tags beside another source's category", () => {
    const rows = toPreviewRows([
      row("1", "Trafi bilietas", "expense", "29.00", {
        suggestedCategoryId: "transport",
        suggestedTagIds: ["commute"],
        matchedRuleName: "Commuting",
        categorySource: "learned",
        learnedConfidence: 0.85,
      }),
    ]);

    expect(rows[0]).toMatchObject({
      categoryId: "transport",
      learnedConfidence: 0.85,
      ruleName: "Commuting",
      tagIds: ["commute"],
    });
  });

  test("only a learned suggestion carries a confidence", () => {
    const rows = toPreviewRows([
      row("1", "Trafi bilietas", "expense", "29.00", {
        suggestedCategoryId: "food",
        categorySource: "recall",
        learnedConfidence: 0.9,
      }),
      row("2", "Trafi bilietas", "expense", "29.00", {
        suggestedCategoryId: "transport",
        categorySource: "learned",
        learnedConfidence: 0.91,
      }),
    ]);

    expect(rows.map((item) => [item.categoryId, item.learnedConfidence])).toEqual([
      ["food", null],
      ["transport", 0.91],
    ]);
  });

  test("a duplicate row is left untouched", () => {
    const rows = toPreviewRows([
      row("1", "Trafi bilietas", "expense", "29.00", {
        isDuplicate: true,
        suggestedCategoryId: "transport",
        suggestedTagIds: ["commute"],
        matchedRuleName: "Transport",
        categorySource: "rule",
      }),
    ]);

    expect(rows[0]).toMatchObject({ categoryId: "", ruleName: null, tagIds: [] });
  });

  test("choosing a category or recording a refund clears the learned mark", () => {
    const rows = toPreviewRows([
      row("1", "Trafi bilietas", "expense", "29.00", {
        suggestedCategoryId: "transport",
        categorySource: "learned",
        learnedConfidence: 0.91,
      }),
    ]);

    expect(applyCategory(rows, food)[0]).toMatchObject({
      categoryId: "food",
      categorySuggested: false,
      learnedConfidence: null,
    });

    const [learned] = rows;
    if (!learned) {
      throw new Error("expected a row");
    }

    expect(refundPatch(learned, false)).toMatchObject({ learnedConfidence: null });
  });
});

describe("initial state", () => {
  test("duplicates and likely transfers start unselected", () => {
    const rows = toPreviewRows([
      row("1", "Lidl", "expense", "1.00"),
      row("2", "Maxima", "expense", "1.00", { isDuplicate: true }),
      row("3", "Savings", "expense", "1.00", { looksLikeTransfer: true }),
    ]);

    expect(rows.map((item) => item.selected)).toEqual([true, false, false]);
    expect(rows.map((item) => item.transferAccountId + item.existingTransferId)).toEqual([
      "",
      "",
      "",
    ]);
  });

  test("a row matching a hand-entered transaction starts linked, selected and out of the category work", () => {
    const matchedTransaction = {
      id: "entered",
      date: "2026-09-17",
      description: "Savings",
      categoryId: null,
    };
    const rows = toPreviewRows([
      row("1", "Savings", "expense", "1.00", {
        looksLikeTransfer: true,
        suggestedTransferAccountId: "savings",
        matchedTransaction,
      }),
      row("2", "Maxima", "expense", "1.00", { isDuplicate: true, matchedTransaction }),
    ]);

    expect(
      rows.map((item) => [item.selected, item.existingTransactionId, item.transferAccountId]),
    ).toEqual([
      [true, "entered", ""],
      [false, "", ""],
    ]);
    expect(viewCounts(rows).attention).toBe(0);
    expect(categoryTargetCount(rows, food)).toBe(0);
    expect(applyCategory(rows, food)[0]?.categoryId).toBe("");
  });
});

describe("refunds", () => {
  const candidate = { id: "boots", date: "2026-09-01", description: "Boots", categoryId: "food" };

  test("an incoming row with a refund candidate or a reversal starts as a refund, selected", () => {
    const rows = toPreviewRows([
      row("1", "Boots", "income", "20.00", {
        refundCandidate: candidate,
        matchedRuleName: "Pay",
      }),
      row("2", "Bolt", "income", "7.40", { isReversal: true, looksLikeTransfer: true }),
      row("3", "Salary", "income", "900.00"),
      row("4", "Boots", "income", "20.00", { refundCandidate: candidate, isDuplicate: true }),
      row("5", "Boots", "income", "20.00", {
        refundCandidate: candidate,
        suggestedTransferAccountId: "savings",
      }),
    ]);

    expect(
      rows.map((item) => [
        item.asRefund,
        item.refundOfTransactionId,
        item.categoryId,
        item.selected,
      ]),
    ).toEqual([
      [true, "boots", "food", true],
      [true, "", "", true],
      [false, "", "", true],
      [false, "", "", false],
      [false, "", "", true],
    ]);
    expect(rows[0]?.ruleName).toBeNull();
    expect(categoryTargetCount(rows, food)).toBe(2);
    expect(applyCategory(rows, food).map((item) => item.categoryId)).toEqual([
      "food",
      "food",
      "",
      "",
      "",
    ]);
  });

  test("choosing a refund links the candidate and takes its category, and a plain refund keeps its own", () => {
    const [income] = toPreviewRows([
      row("1", "Boots", "income", "20.00", {
        refundCandidate: candidate,
        looksLikeTransfer: true,
      }),
    ]);
    if (!income) {
      throw new Error("expected a row");
    }
    const plain = { ...income, asRefund: false, refundOfTransactionId: "", categoryId: "salary" };

    expect(refundPatch(plain, true)).toMatchObject({
      asRefund: true,
      refundOfTransactionId: "boots",
      categoryId: "food",
    });
    expect(refundPatch(plain, false)).toMatchObject({
      asRefund: true,
      refundOfTransactionId: "",
      categoryId: "",
    });
    expect(refundPatch({ ...income, categoryId: "transport" }, false)).toMatchObject({
      categoryId: "transport",
    });
  });
});

describe("selection summary", () => {
  test("select all leaves duplicates alone and the summary nets selected rows", () => {
    const rows = toPreviewRows([
      row("1", "Lidl", "expense", "38.64"),
      row("2", "VMI", "income", "134.27"),
      row("3", "Maxima", "expense", "42.18", { isDuplicate: true }),
      row("4", "Savings", "expense", "250.00", { looksLikeTransfer: true }),
    ]);

    expect(summarizeSelection(rows)).toEqual({
      total: 4,
      selected: 2,
      duplicates: 1,
      transfers: 1,
      nets: [{ currency: "eur", cents: 9563 }],
      allSelected: false,
      someSelected: true,
      selectableCount: 3,
    });

    const all = selectAllPatch(rows, true);
    expect(all.map((item) => item.selected)).toEqual([true, true, false, true]);
    expect(summarizeSelection(all).allSelected).toBe(true);
    expect(summarizeSelection(all).nets).toEqual([{ currency: "eur", cents: -15437 }]);

    const none = selectAllPatch(all, false);
    expect(summarizeSelection(none).selected).toBe(0);
    expect(summarizeSelection(none).someSelected).toBe(false);
    expect(summarizeSelection(none).nets).toEqual([]);
  });

  test("keeps one net per currency", () => {
    const rows = toPreviewRows([
      row("1", "Lidl", "expense", "38.64"),
      row("2", "Dividend", "income", "42.50", { currency: "usd" }),
      row("3", "Broker fee", "expense", "2.50", { currency: "usd" }),
    ]);

    expect(summarizeSelection(rows).nets).toEqual([
      { currency: "eur", cents: -3864 },
      { currency: "usd", cents: 4000 },
    ]);
  });

  test("sums in whole cents and reads comma decimals", () => {
    const rows = toPreviewRows([row("1", "A", "income", "0,10"), row("2", "B", "income", "0.20")]);

    expect(summarizeSelection(rows).nets).toEqual([{ currency: "eur", cents: 30 }]);
  });

  test("rows assigned to a transfer account count as transfers", () => {
    const rows = toPreviewRows([row("1", "To savings", "expense", "50.00")]).map((item) => ({
      ...item,
      transferAccountId: "savings",
    }));

    expect(summarizeSelection(rows).transfers).toBe(1);
  });

  test("an import of only duplicates has nothing to select", () => {
    const rows = toPreviewRows([row("1", "Lidl", "expense", "1.00", { isDuplicate: true })]);

    expect(summarizeSelection(rows)).toMatchObject({ allSelected: false, selectableCount: 0 });
    expect(summarizeSelection([]).allSelected).toBe(false);
  });
});

describe("bulk category", () => {
  test("only touches selected rows of the category type", () => {
    const rows = toPreviewRows([
      row("1", "Lidl", "expense", "38.64"),
      row("2", "VMI", "income", "134.27"),
    ]);

    expect(applyCategory(rows, food).map((item) => item.categoryId)).toEqual(["food", ""]);
    expect(categoryTargetCount(rows, food)).toBe(1);
  });

  test("skips unselected rows and rows turned into transfers", () => {
    const rows = toPreviewRows([
      row("1", "Lidl", "expense", "1.00"),
      row("2", "Maxima", "expense", "1.00"),
      row("3", "Iki", "expense", "1.00"),
    ]).map((item, index) => ({
      ...item,
      selected: index !== 1,
      transferAccountId: index === 2 ? "savings" : "",
    }));

    expect(applyCategory(rows, food).map((item) => item.categoryId)).toEqual(["food", "", ""]);
    expect(categoryTargetCount(rows, food)).toBe(1);
  });

  test("a manual pick clears the suggested mark", () => {
    const rows = toPreviewRows([
      row("1", "Lidl", "expense", "1.00", {
        suggestedCategoryId: "transport",
        categorySource: "recall",
      }),
    ]);

    expect(rows[0]).toMatchObject({ categoryId: "transport", categorySuggested: true });
    expect(applyCategory(rows, food)[0]).toMatchObject({
      categoryId: "food",
      categorySuggested: false,
    });
  });
});

describe("importDateRange", () => {
  test("spans the earliest to the latest row", () => {
    const rows = toPreviewRows([
      row("1", "B", "expense", "1.00", { date: "2026-09-10" }),
      row("2", "A", "expense", "1.00", { date: "2026-08-28" }),
      row("3", "C", "expense", "1.00", { date: "2026-09-18" }),
    ]);

    expect(importDateRange(rows)).toEqual({ dateFrom: "2026-08-28", dateTo: "2026-09-18" });
  });

  test("is blank without rows", () => {
    expect(importDateRange([])).toEqual({ dateFrom: "", dateTo: "" });
  });
});

describe("views and search", () => {
  const rows = toPreviewRows([
    row("1", "Lidl", "expense", "38.64", { suggestedCategoryId: "food", categorySource: "recall" }),
    row("2", "Unknown shop", "expense", "12.00"),
    row("3", "Maxima", "expense", "42.18", { isDuplicate: true }),
    row("4", "Savings", "expense", "250.00", { looksLikeTransfer: true }),
  ]);

  test("counts each view, with attention meaning selected rows that would enter uncategorized", () => {
    expect(viewCounts(rows)).toEqual({ all: 4, attention: 1, transfers: 1, duplicates: 1 });
  });

  test("filters by view and by description, case-insensitively", () => {
    expect(visibleRowIndexes(rows, "all", "")).toEqual([0, 1, 2, 3]);
    expect(visibleRowIndexes(rows, "attention", "")).toEqual([1]);
    expect(visibleRowIndexes(rows, "duplicates", "")).toEqual([2]);
    expect(visibleRowIndexes(rows, "all", "  MAX ")).toEqual([2]);
    expect(visibleRowIndexes(rows, "transfers", "lidl")).toEqual([]);
  });

  test("select all can be limited to the visible rows", () => {
    const cleared = selectAllPatch(rows, false, new Set([0, 1]));
    expect(cleared.map((item) => item.selected)).toEqual([false, false, false, false]);
    const selected = selectAllPatch(cleared, true, new Set([1, 2]));
    expect(selected.map((item) => item.selected)).toEqual([false, true, false, false]);
  });
});
