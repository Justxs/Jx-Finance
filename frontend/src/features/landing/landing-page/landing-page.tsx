import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/components/ui/button/button";
import { featureCount, featureGroups } from "@/features/landing/features-page/features-page";
import {
  ExternalLink,
  LandingShell,
  SOURCE_URL,
  landingColumn,
} from "@/features/landing/landing-shell/landing-shell";
import { SampleLedger } from "@/features/landing/sample-ledger/sample-ledger";
import { BudgetCard, ImportCard, NetWorthCard } from "@/features/landing/showcase/showcase";
import { useNumberFormat } from "@/hooks/use-formatters";
import { cn } from "@/lib/utils";

const facts = [
  { key: "bank", figure: 0 },
  { key: "privacy", figure: 0 },
  { key: "currencies", figure: 30 },
  { key: "languages", figure: 2 },
  { key: "price", figure: 0, price: true },
] as const;

const steps = ["download", "check", "see"] as const;

function HowItWorks() {
  const { t } = useTranslation();
  const titleId = useId();
  const number = useNumberFormat();

  return (
    <section
      aria-labelledby={titleId}
      className={cn(landingColumn, "pt-12 pb-12 sm:pb-16 lg:pt-56")}
    >
      <h2 id={titleId} className="font-serif text-page-title font-display">
        {t("landing.steps.title")}
      </h2>
      <ol className="mt-5 grid gap-x-12 gap-y-6 border-t border-rule pt-6 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-4 sm:flex-col sm:gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-edge bg-card text-lg font-extrabold tabular-nums shadow-pop-sm"
            >
              {number.format(index + 1)}
            </span>
            <div>
              <h3 className="text-base font-semibold">{t(`landing.steps.${step}.title`)}</h3>
              <p className="mt-1 max-w-prose text-sm text-muted-foreground">
                {t(`landing.steps.${step}.text`)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Statement() {
  const { t } = useTranslation();
  const titleId = useId();
  const number = useNumberFormat();
  const euros = useNumberFormat({
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  return (
    <section aria-labelledby={titleId} className={cn(landingColumn, "pb-12 sm:pb-16")}>
      <h2 id={titleId} className="font-serif text-page-title font-display">
        {t("landing.statement.title")}
      </h2>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 border-y border-rule py-2 lg:grid-cols-5 lg:gap-x-0 lg:divide-x lg:divide-border lg:py-0">
        {facts.map((fact) => (
          <div
            key={fact.key}
            className="flex flex-col py-4 last:col-span-2 lg:px-6 lg:py-6 lg:first:pl-0 lg:last:col-span-1 lg:last:pr-0"
          >
            <dt className="text-sm font-semibold">{t(`landing.statement.${fact.key}.label`)}</dt>
            <dd className="order-first font-serif text-stat font-display tabular-nums">
              {"price" in fact ? euros.format(fact.figure) : number.format(fact.figure)}
            </dd>
            <dd className="mt-1 max-w-prose text-sm text-muted-foreground">
              {t(`landing.statement.${fact.key}.text`)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function FeatureOverview() {
  const { t } = useTranslation();
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={cn(landingColumn, "pb-12 sm:pb-16")}>
      <h2 id={titleId} className="font-serif text-page-title font-display">
        {t("landing.overview")}
      </h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {featureGroups.map((group) => (
          <li
            key={group.key}
            className="relative flex flex-col rounded-xl border-2 border-edge bg-card p-5 text-card-foreground shadow-pop transition duration-base ease-spring has-[a:hover]:-translate-y-0.5 has-[a:hover]:shadow-pop-lg"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-base font-semibold">
                <Link
                  to="/features"
                  search={{ group: group.key }}
                  className="rounded-sm focus-ring after:absolute after:inset-0 after:rounded-xl"
                >
                  {t(`landing.featuresPage.groups.${group.key}`)}
                </Link>
              </h3>
              <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {group.features.map((feature, index) => (
                <span key={feature}>
                  {index > 0 ? " " : null}
                  <span className="whitespace-nowrap">
                    {t(`landing.featuresPage.items.${feature}.title`)}
                    {index < group.features.length - 1 ? " ·" : null}
                  </span>
                </span>
              ))}
            </p>
          </li>
        ))}
        <li className="flex items-center justify-center p-5 sm:justify-start lg:justify-center">
          <Link to="/features" className={buttonVariants({ variant: "outline" })}>
            {t("landing.seeFeatures", { count: featureCount })}
            <ArrowRight aria-hidden="true" />
          </Link>
        </li>
      </ul>
    </section>
  );
}

function ShowcaseStage() {
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] sm:items-start lg:-mb-44">
      <SampleLedger />
      <div className="hidden gap-4 sm:grid sm:pt-16">
        <NetWorthCard delay={160} />
        <BudgetCard delay={320} />
        <ImportCard delay={480} />
      </div>
    </div>
  );
}

export function LandingPage() {
  const { t } = useTranslation();

  const hero = (
    <div
      className={cn(
        landingColumn,
        "grid items-start gap-x-12 gap-y-12 pt-12 pb-12 sm:pt-16 lg:grid-cols-[4fr_8fr] lg:pt-20 lg:pb-0",
      )}
    >
      <div className="on-hero lg:pt-4">
        <h1 className="font-serif text-stat-lg font-display text-balance sm:text-display-sm">
          {t("landing.title")}
        </h1>
        <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-muted-foreground">
          {t("landing.lead")}
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/login" className={cn(buttonVariants({ size: "lg" }))}>
            {t("auth.signIn")}
          </Link>
          <ExternalLink
            href={SOURCE_URL}
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            {t("landing.source")}
            <ArrowUpRight aria-hidden="true" />
          </ExternalLink>
        </div>
      </div>
      <ShowcaseStage />
    </div>
  );

  return (
    <LandingShell hero={hero}>
      <HowItWorks />
      <Statement />
      <FeatureOverview />
    </LandingShell>
  );
}
