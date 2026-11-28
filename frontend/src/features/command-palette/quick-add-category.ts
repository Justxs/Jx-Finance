import { suggestCategory } from "@/api/generated";
import type { QuickAddDraft } from "./quick-add";

export async function quickAddCategoryId(draft: QuickAddDraft) {
  const suggestion = await suggestCategory({
    accountId: draft.accountId,
    type: "expense",
    amount: draft.amount,
    description: draft.description,
  }).catch(() => null);
  return suggestion?.categoryId ?? null;
}
