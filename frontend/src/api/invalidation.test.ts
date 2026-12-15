import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, test, vi } from "vite-plus/test";
import * as api from "@/api/generated";
import { invalidateAfterMutation } from "./invalidation";

const accountsKey = ["/api/accounts"];
const goalsKey = ["/api/goals"];

function seededClient() {
  const client = new QueryClient();
  client.setQueryData(accountsKey, []);
  client.setQueryData(goalsKey, []);
  return client;
}

function isInvalidated(client: QueryClient, queryKey: readonly unknown[]) {
  return client.getQueryState(queryKey)?.isInvalidated;
}

describe("invalidateAfterMutation", () => {
  test("marks every query stale after a mutation", async () => {
    const client = seededClient();

    await invalidateAfterMutation(client, api.getCreateAccountMutationKey());

    expect(isInvalidated(client, accountsKey)).toBe(true);
    expect(isInvalidated(client, goalsKey)).toBe(true);
  });

  test("leaves a query that is still loading to finish on its own", async () => {
    const client = seededClient();
    void client.query({
      queryKey: ["/api/debts"],
      queryFn: () => new Promise<never>(() => {}),
    });

    await invalidateAfterMutation(client, api.getCreateAccountMutationKey());

    expect(isInvalidated(client, accountsKey)).toBe(true);
    expect(isInvalidated(client, ["/api/debts"])).toBe(false);
  });

  test.each([true, false])(
    "refreshes an older in-flight response after a write (cached %s)",
    async (cached) => {
      const client = new QueryClient();
      const before = Promise.withResolvers<number>();
      const read = vi.fn().mockReturnValueOnce(before.promise).mockResolvedValue(150);
      if (cached) {
        client.setQueryData(accountsKey, 90);
      }
      const observer = new QueryObserver(client, { queryKey: accountsKey, queryFn: read });
      const stop = observer.subscribe(() => {});

      try {
        await invalidateAfterMutation(client, api.getCreateAccountMutationKey());
        before.resolve(100);
        await vi.waitFor(() => expect(client.getQueryData(accountsKey)).toBe(150));
        expect(read).toHaveBeenCalledTimes(2);
      } finally {
        stop();
        client.clear();
      }
    },
  );

  test.each([[api.getLoginMutationKey()], [api.getSaveDashboardLayoutMutationKey()], [undefined]])(
    "leaves the cache alone for %j",
    async (mutationKey) => {
      const client = seededClient();

      await invalidateAfterMutation(client, mutationKey);

      expect(isInvalidated(client, accountsKey)).toBe(false);
      expect(isInvalidated(client, goalsKey)).toBe(false);
    },
  );
});
