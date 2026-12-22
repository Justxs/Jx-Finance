export const SELECT_WIDTH = "w-10";

const columnWidth: Record<string, `w-${string}`> = {
  date: "w-27",
  categoryId: "w-1/4",
  accountId: "w-1/8",
  amount: "w-30",
  actions: "w-23 pointer-coarse:w-29",
};

const WIDE_AMOUNT_WIDTH = "w-38";

export function ledgerColumnWidths(columnIds: readonly string[], wideAmounts: boolean) {
  return columnIds.map((id) =>
    id === "amount" && wideAmounts ? WIDE_AMOUNT_WIDTH : columnWidth[id],
  );
}
