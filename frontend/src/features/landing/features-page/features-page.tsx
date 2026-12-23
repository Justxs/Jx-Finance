import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/components/ui/button/button";
import { Tabs, TabsPanel } from "@/components/ui/tabs/tabs";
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

export type FeatureGroupKey = FeatureGroup["key"];

export const featureGroupKeys = featureGroups.map((group) => group.key);

const groupVisuals = {
  everyday: ImportCard,
  organise: TripCard,
  plan: BudgetCard,
  household: SettleUpCard,
  wealth: NetWorthCard,
  review: ReminderCard,
  yours: SignInCard,
} as const;

const groupTab =
  "data-active:border-primary data-active:bg-primary data-active:text-primary-foreground data-active:shadow-press data-active:hover:bg-primary/90 dark:data-active:border-primary dark:data-active:bg-primary";

function GroupPanel({ group }: Readonly<{ group: FeatureGroup }>) {
  const { t } = useTranslation();
  const titleId = useId();
  const Visual = groupVisuals[group.key];

  return (
    <TabsPanel value={group.key} aria-labelledby={titleId} className="pt-0">
      <div className="grid gap-x-12 gap-y-8 py-12 lg:grid-cols-[4fr_8fr] lg:py-16">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <h2 id={titleId} className="font-serif text-page-title font-display">
            {t(`landing.featuresPage.groups.${group.key}`)}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("landing.featuresPage.count", { count: group.features.length })}
          </p>
          <Visual className="mt-5 max-w-sm" />
        </div>
        <ul className="grid content-start gap-4 sm:grid-cols-2">
          {group.features.map((feature) => (
            <li
              key={feature}
              id={feature}
              className="flex scroll-mt-8 flex-col rounded-xl border-2 border-edge bg-card p-5 text-card-foreground shadow-pop"
            >
              <h3 className="text-base font-semibold">
                {t(`landing.featuresPage.items.${feature}.title`)}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(`landing.featuresPage.items.${feature}.text`)}
              </p>
              <div className="mt-auto pt-3">
                <p className="border-t pt-3 text-sm">
                  <span className="font-medium">{t("landing.featuresPage.example")}</span>{" "}
                  {t(`landing.featuresPage.items.${feature}.example`)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </TabsPanel>
  );
}

export function FeaturesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { group = featureGroups[0].key } = useSearch({ from: "/features" });

  function showGroup(next: FeatureGroupKey) {
    void navigate({ to: "/features", search: { group: next }, replace: true, resetScroll: false });
  }

  const hero = (
    <div className={cn(landingColumn, "pt-12 pb-14 on-hero sm:pt-16 lg:pt-24 lg:pb-20")}>
      <h1 className="max-w-[18ch] font-serif text-stat-lg font-display text-balance sm:text-display-sm lg:text-display">
        {t("landing.featuresPage.title")}
      </h1>
      <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-muted-foreground">
        {t("landing.featuresPage.lead")}
      </p>
      <TabsPrimitive.List
        aria-label={t("landing.featuresPage.jump")}
        className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-1.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
      >
        {featureGroups.map((item) => (
          <TabsPrimitive.Tab
            key={item.key}
            value={item.key}
            className={cn(buttonVariants({ variant: "outline" }), groupTab)}
          >
            {t(`landing.featuresPage.groups.${item.key}`)}
          </TabsPrimitive.Tab>
        ))}
      </TabsPrimitive.List>
    </div>
  );

  return (
    <Tabs value={group} onValueChange={(value: FeatureGroupKey) => showGroup(value)}>
      <LandingShell hero={hero}>
        <div className={cn(landingColumn, "pb-4")}>
          {featureGroups.map((item) => (
            <GroupPanel key={item.key} group={item} />
          ))}
        </div>
      </LandingShell>
    </Tabs>
  );
}
