import { createFileRoute } from "@tanstack/react-router";
import { getAccountsSuspenseQueryOptions, getGoalsSuspenseQueryOptions } from "@/api/generated";
import { GoalsPage } from "@/features/goals/goals-page/goals-page";
import { GoalsPending } from "@/features/goals/goals-page/goals-page-pending";
import { warm } from "@/lib/route-prefetch";

export const Route = createFileRoute("/goals")({
  loader: ({ context: { queryClient } }) => {
    warm(queryClient, getAccountsSuspenseQueryOptions());
    warm(queryClient, getGoalsSuspenseQueryOptions());
  },
  component: GoalsPage,
  pendingComponent: GoalsPending,
});
