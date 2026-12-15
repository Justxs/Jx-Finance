import { renderHook } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import { ApiError } from "@/api/client";
import { useEditVersion } from "./use-edit-version";

test("a background refresh cannot advance an open editor past a concurrent edit", () => {
  const initialProps: { version: number; error: ApiError | null } = { version: 1, error: null };
  const { result, rerender } = renderHook(({ version, error }) => useEditVersion(version, error), {
    initialProps,
  });

  rerender({ version: 2, error: null });
  expect(result.current).toBe(1);
  rerender({ version: 2, error: new ApiError({ status: 400 }) });
  expect(result.current).toBe(1);
  const conflict = new ApiError({ status: 409, code: "conflict.stale" });
  rerender({ version: 2, error: conflict });
  expect(result.current).toBe(2);
  rerender({ version: 3, error: conflict });
  expect(result.current).toBe(2);
});
