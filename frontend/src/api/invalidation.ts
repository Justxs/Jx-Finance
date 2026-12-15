import type { MutationKey, QueryClient } from "@tanstack/react-query";
import * as api from "@/api/generated";

const mutationsWithoutRefresh = new Set<unknown>(
  [
    api.getLoginMutationKey,
    api.getLogoutMutationKey,
    api.getRefreshMutationKey,
    api.getSetupMutationKey,
    api.getSetupTwoFactorMutationKey,
    api.getBeginPasskeyRegistrationMutationKey,
    api.getBeginPasskeySignInMutationKey,
    api.getPasskeySignInMutationKey,
    api.getImportPreviewMutationKey,
    api.getFindPriceSymbolMutationKey,
    api.getInspectCsvMutationKey,
    api.getPreviewCategorizationRunMutationKey,
    api.getTestCategorizationRuleMutationKey,
    api.getSuggestCategoryMutationKey,
    api.getRestoreBackupMutationKey,
    api.getForgotPasswordMutationKey,
    api.getResetPasswordMutationKey,
    api.getSendVerificationEmailMutationKey,
    api.getSendTestEmailMutationKey,
    api.getSaveDashboardLayoutMutationKey,
    api.getResetDashboardLayoutMutationKey,
    api.getReadReceiptMutationKey,
  ].map((getKey) => getKey()[0]),
);

export function invalidateAfterMutation(
  client: QueryClient,
  mutationKey: MutationKey | undefined,
): Promise<void> {
  if (!mutationKey || mutationsWithoutRefresh.has(mutationKey[0])) {
    return Promise.resolve();
  }
  for (const query of client.getQueryCache().findAll({ fetchStatus: "fetching" })) {
    void query.promise?.then(
      () =>
        query.state.fetchStatus === "idle"
          ? client.invalidateQueries({ predicate: (candidate) => candidate === query })
          : undefined,
      () => undefined,
    );
  }

  return client.invalidateQueries({ predicate: (query) => query.state.fetchStatus !== "fetching" });
}
