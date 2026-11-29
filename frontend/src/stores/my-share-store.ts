import type { SpendingShare } from "@/api/generated/model";
import { readPreferences, usePreferences } from "./preferences";

export function useMyShare(): boolean {
  return usePreferences().myShare;
}

export function shareParam(myShare: boolean): SpendingShare | undefined {
  return myShare ? "mine" : undefined;
}

export function useShare(): SpendingShare | undefined {
  return shareParam(useMyShare());
}

export function readShare(): SpendingShare | undefined {
  return shareParam(readPreferences().myShare);
}

export function withShare<T extends object>(params: T, share: SpendingShare | undefined): T;
export function withShare<T extends object>(
  params: T | undefined,
  share: SpendingShare | undefined,
): T | { share: SpendingShare } | undefined;
export function withShare<T extends object>(
  params: T | undefined,
  share: SpendingShare | undefined,
) {
  return share === undefined ? params : { ...params, share };
}
