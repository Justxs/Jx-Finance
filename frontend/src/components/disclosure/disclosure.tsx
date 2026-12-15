import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  className?: string;
}

export function Disclosure({
  summary,
  children,
  defaultOpen = false,
  onToggle,
  className,
}: Readonly<Props>) {
  return (
    <details
      className={cn("group", className)}
      open={defaultOpen}
      onToggle={(event) => onToggle?.(event.currentTarget.open)}
    >
      <summary className="w-fit cursor-pointer rounded-sm py-1 text-sm font-medium text-muted-foreground focus-ring hover:text-foreground pointer-coarse:py-3">
        {summary}
      </summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}
