import type {
  MonthAccountCoverage,
  MonthChecklist,
  MonthCloseMonthStatus,
} from "@/api/generated/model";

export function isClosedStatus(status: MonthCloseMonthStatus["status"]) {
  return status === "closed" || status === "closedChanged";
}

function itemCounts(checklist: MonthChecklist) {
  return [
    checklist.uncategorized,
    checklist.unusual ?? 0,
    checklist.duplicates,
    checklist.unconfirmedRecurring ?? 0,
  ];
}

export function needsReconciling(entry: MonthAccountCoverage) {
  return entry.state === "differs" || entry.state === "behind";
}

export function openItemCount(checklist: MonthChecklist) {
  return itemCounts(checklist).reduce((total, count) => total + count, 0);
}

export function attentionCount(checklist: MonthChecklist) {
  return (
    itemCounts(checklist).filter((count) => count > 0).length +
    checklist.accounts.filter(needsReconciling).length
  );
}

export function openLineCount(checklist: MonthChecklist) {
  return openItemCount(checklist) + checklist.accounts.filter(needsReconciling).length;
}
