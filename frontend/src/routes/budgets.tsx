import { createFileRoute } from "@tanstack/react-router";
import {
  getBudgetSuggestionsSuspenseQueryOptions,
  getBudgetsSuspenseQueryOptions,
  getCategoriesSuspenseQueryOptions,
  getTagsSuspenseQueryOptions,
} from "@/api/generated";
import { BudgetsPage } from "@/features/budgets/budgets-page/budgets-page";
import { BudgetsPending } from "@/features/budgets/budgets-page/budgets-page-pending";
import { warm } from "@/lib/route-prefetch";
import { readShare, withShare } from "@/stores/my-share-store";

export const Route = createFileRoute("/budgets")({
  loader: ({ context: { queryClient } }) => {
    warm(queryClient, getCategoriesSuspenseQueryOptions());
    warm(queryClient, getBudgetsSuspenseQueryOptions(withShare(undefined, readShare())));
    warm(queryClient, getTagsSuspenseQueryOptions());
    warm(queryClient, getBudgetSuggestionsSuspenseQueryOptions({ period: "monthly" }));
  },
  component: BudgetsPage,
  pendingComponent: BudgetsPending,
});
