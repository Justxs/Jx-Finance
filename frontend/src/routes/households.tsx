import { createFileRoute } from "@tanstack/react-router";
import {
  getContactsSuspenseQueryOptions,
  getHouseholdInvitationsSuspenseQueryOptions,
  getHouseholdsSuspenseQueryOptions,
} from "@/api/generated";
import { HouseholdsPage } from "@/features/households/households-page/households-page";
import { HouseholdsPending } from "@/features/households/households-page/households-page-pending";
import { warm } from "@/lib/route-prefetch";

export const Route = createFileRoute("/households")({
  loader: ({ context: { queryClient } }) => {
    warm(queryClient, getHouseholdsSuspenseQueryOptions());
    warm(queryClient, getHouseholdInvitationsSuspenseQueryOptions());
    warm(queryClient, getContactsSuspenseQueryOptions());
  },
  component: HouseholdsPage,
  pendingComponent: HouseholdsPending,
});
