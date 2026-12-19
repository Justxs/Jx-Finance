import { useRouter } from "@tanstack/react-router";
import { RotateCw } from "lucide-react";
import { use } from "react";
import { useTranslation } from "react-i18next";
import { BrandMark } from "@/components/brand/brand";
import { ErrorDetails } from "@/components/error-details/error-details";
import { CaughtErrorContext, RetryContext } from "@/components/error-state/error-state";
import { PageHeader } from "@/components/page-header/page-header";
import { Button } from "@/components/ui/button/button";

interface Props {
  title?: string;
  error?: unknown;
}

function reloadPage() {
  globalThis.location.reload();
}

export function RouteError({ title, error }: Readonly<Props>) {
  const router = useRouter();
  const { t } = useTranslation();
  const boundaryRetry = use(RetryContext);
  const caught = use(CaughtErrorContext);

  function retry() {
    boundaryRetry?.();
    void router.invalidate();
  }

  const Heading = title ? "h2" : "h1";

  const message = (
    <div role="alert" className="max-w-md">
      <Heading className="text-lg leading-6 font-semibold text-balance">
        {title ? t("errors.loadFailedNamed", { subject: title }) : t("errors.pageFailedTitle")}
      </Heading>
      <p className="mt-2 text-sm text-pretty text-muted-foreground">{t("errors.pageFailedBody")}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button type="button" onClick={retry}>
          <RotateCw aria-hidden="true" />
          {t("errors.retry")}
        </Button>
        <Button type="button" variant="outline" onClick={reloadPage}>
          {t("errors.reload")}
        </Button>
      </div>
      <ErrorDetails error={error ?? caught} />
    </div>
  );

  if (title) {
    return (
      <div className="space-y-5">
        <PageHeader title={title} />
        {message}
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-start justify-center gap-6 px-4 py-10">
      <span
        aria-hidden="true"
        className="flex size-24 items-center justify-center rounded-full bg-accent"
      >
        <BrandMark className="h-12" />
      </span>
      {message}
    </div>
  );
}
