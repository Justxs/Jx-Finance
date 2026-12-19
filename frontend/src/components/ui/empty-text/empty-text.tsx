import type { ComponentProps, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button/button";
import { smallMarkPath, smallMarkViewBox } from "@/lib/brand-mark-paths";
import { cn } from "@/lib/utils";

interface Props extends ComponentProps<"p"> {
  filtered?: boolean;
  size?: "default" | "sm";
  action?: ReactNode;
  onClearFilters?: () => void;
}

export function EmptyText({
  filtered = false,
  size = "default",
  action,
  onClearFilters,
  className,
  children,
  ...props
}: Readonly<Props>) {
  const { t } = useTranslation();
  const clearFilters = onClearFilters ? (
    <Button type="button" variant="outline" size="sm" onClick={onClearFilters}>
      {t("filters.clearAll")}
    </Button>
  ) : null;
  const shownAction = filtered ? clearFilters : action;

  return (
    <p
      data-slot="empty-text"
      className={cn(
        "text-sm text-muted-foreground",
        size === "sm" ? "py-2" : "py-6",
        (size !== "sm" || shownAction) && "flex flex-wrap items-center gap-x-3 gap-y-2",
        className,
      )}
      {...props}
    >
      {size === "sm" ? null : (
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent"
        >
          <svg viewBox={smallMarkViewBox} className="h-4.5 w-auto fill-primary/60">
            <path d={smallMarkPath} />
          </svg>
        </span>
      )}
      {filtered ? t("filters.noMatches") : children}
      {shownAction}
    </p>
  );
}
