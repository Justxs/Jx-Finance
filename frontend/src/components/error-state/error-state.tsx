import { CircleAlert, RotateCw } from "lucide-react";
import { createContext, use } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button/button";
import { cn } from "@/lib/utils";

interface Props {
  onRetry?: () => void;
  subject?: string;
  className?: string;
}

export const RetryContext = createContext<(() => void) | undefined>(undefined);

export const CaughtErrorContext = createContext<unknown>(undefined);

export function ErrorState({ onRetry, subject, className }: Readonly<Props>) {
  const { t } = useTranslation();
  const boundaryRetry = use(RetryContext);
  const retry = onRetry ?? boundaryRetry;

  return (
    <div
      role="alert"
      className={cn("flex flex-wrap items-center gap-x-3 gap-y-3 py-2 text-sm", className)}
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-expense"
      >
        <CircleAlert className="size-5" />
      </span>
      <div className="min-w-48 flex-1">
        <p className="font-bold text-foreground">
          {subject ? t("errors.loadFailedNamed", { subject }) : t("errors.loadFailed")}
        </p>
        <p className="mt-0.5 text-muted-foreground">{t("errors.loadHint")}</p>
      </div>
      {retry ? (
        <Button type="button" variant="outline" size="sm" onClick={retry}>
          <RotateCw aria-hidden="true" />
          {t("errors.retry")}
          {subject ? <span className="sr-only">: {subject}</span> : null}
        </Button>
      ) : null}
    </div>
  );
}
