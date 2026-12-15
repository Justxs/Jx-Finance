import { useState } from "react";
import { hasServerErrorCode } from "@/lib/form-server-errors";

export function useEditVersion(current: number | undefined, error: unknown) {
  const [read, setRead] = useState({ version: current, error });
  if (
    read.version !== current &&
    error !== read.error &&
    hasServerErrorCode(error, "conflict.stale")
  ) {
    setRead({ version: current, error });
  }

  return read.version;
}
