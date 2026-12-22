import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/components/ui/button/button";
import { LandingShell, landingColumn } from "@/features/landing/landing-shell/landing-shell";
import {
  BudgetCard,
  ImportCard,
  NetWorthCard,
  ReminderCard,
  SettleUpCard,
  SignInCard,
  TripCard,
} from "@/features/landing/showcase/showcase";
import { cn } from "@/lib/utils";

export const featureGroups = [
  {
    key: "everyday",
    features: ["accounts", "import", "rules", "learned", "receipts", "recurring"],
  },
  { key: "organise", features: ["tags", "groups", "payeeNames", "places", "search"] },
  { key: "plan", features: ["budgets", "goals", "forecast", "loans"] },
  { key: "household", features: ["sharing", "settleUp", "people", "activity", "currencies"] },
  { key: "wealth", features: ["netWorth", "investments", "prices", "taxes"] },
  {
    key: "review",
    features: ["reports", "monthClose", "reconcile", "unusual", "digest", "notifications"],
  },
  {
    key: "yours",
    features: ["dashboard", "look", "undo", "export", "backups", "tools", "security"],
  },
] as const;

export const featureCount = featureGroups.reduce(
  (total, group) => total + group.features.length,
  0,
);

type FeatureGroup = (typeof featureGroups)[number];

const groupVisuals = {
  everyday: ImportCard,
  organise: TripCard,
  plan: BudgetCard,
  household: SettleUpCard,
  wealth: NetWorthCard,
  review: ReminderCard,
  yours: SignInCard,
} as const;

function GroupSection({ group }: Readonly<{ group: FeatureGroup }>) {
  const { t } = useTranslation();
  const titleId = useId();
  const Visual = groupVisuals[group.key];

  return (
    <section
      id={group.key}
      aria-labelledby={titleId}
      className="grid scroll-mt-4 gap-x-16 gap-y-6 py-12 lg:grid-cols-[5fr_8fr] lg:py-16"
    >
      <div className="lg:sticky lg:top-8 lg:self-start">
        <h2 id={titleId} className="font-serif text-page-title font-display">
          {t(`landing.featuresPage.groups.${group.key}`)}
        </h2>
        <Visual className="mt-5 max-w-sm" />
      </div>
      <ul className="grid gap-x-10 xl:grid-cols-2">
        {group.features.map((feature) => (
          <li
            key={feature}
            id={feature}
            className="scroll-mt-8 border-t py-4 first:border-t-0 first:pt-0 xl:nth-2:border-t-0 xl:nth-2:pt-0"
          >
            <h3 className="text-base font-semibold">
              {t(`landing.featuresPage.items.${feature}.title`)}
            </h3>
            <p className="mt-0.5 max-w-prose text-sm text-muted-foreground">
              {t(`landing.featuresPage.items.${feature}.text`)}
            </p>
            <p className="mt-1.5 max-w-prose text-sm">
              <span className="font-medium">{t("landing.featuresPage.example")}</span>{" "}
              {t(`landing.featuresPage.items.${feature}.example`)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FeaturesPage() {
  const { t } = useTranslation();

  const hero = (
    <div className={cn(landingColumn, "pt-12 pb-14 on-hero sm:pt-16 lg:pt-24 lg:pb-20")}>
      <h1 className="max-w-[18ch] font-serif text-stat-lg font-display text-balance sm:text-display-sm lg:text-display">
        {t("landing.featuresPage.title")}
      </h1>
      <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-muted-foreground">
        {t("landing.featuresPage.lead")}
      </p>
      <nav aria-label={t("landing.featuresPage.jump")} className="mt-8">
        <ul className="flex flex-wrap gap-2">
          {featureGroups.map((group) => (
            <li key={group.key}>
              <Link
                to="/features"
                hash={group.key}
                className={buttonVariants({ variant: "outline" })}
              >
                {t(`landing.featuresPage.groups.${group.key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );

  return (
    <LandingShell hero={hero}>
      <div className={cn(landingColumn, "pb-4")}>
        <div className="divide-y divide-border">
          {featureGroups.map((group) => (
            <GroupSection key={group.key} group={group} />
          ))}
        </div>
      </div>
    </LandingShell>
  );
}
