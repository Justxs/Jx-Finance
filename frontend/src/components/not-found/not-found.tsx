import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { BrandMark } from "@/components/brand/brand";
import { buttonVariants } from "@/components/ui/button/button";

export function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-start justify-center gap-6 px-4 py-10">
      <span
        aria-hidden="true"
        className="flex size-24 items-center justify-center rounded-full bg-accent"
      >
        <BrandMark className="h-12" />
      </span>
      <div>
        <p className="text-sm font-display text-primary">404</p>
        <h1 className="mt-1 text-lg leading-6 font-display text-balance">
          {t("errors.notFoundTitle")}
        </h1>
        <p className="mt-2 text-sm text-pretty text-muted-foreground">{t("errors.notFoundBody")}</p>
        <Link to="/dashboard" className={buttonVariants({ className: "mt-5" })}>
          {t("errors.notFoundHome")}
        </Link>
      </div>
    </div>
  );
}
