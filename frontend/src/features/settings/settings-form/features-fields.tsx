import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { FeatureFlags } from "@/api/generated/model";
import { defineAppFieldGroup } from "@/components/form";
import { Checkbox } from "@/components/ui/checkbox/checkbox";
import { Rows } from "@/components/ui/rows/rows";
import { Tooltip } from "@/components/ui/tooltip/tooltip";
import type { FeatureKey } from "@/lib/settings";

const featuresFieldGroup = defineAppFieldGroup(({ strict }) => ({
  features: strict<FeatureFlags>(),
}));

interface Props {
  fields: typeof featuresFieldGroup.fields;
}

interface ChipsProps extends Props {
  notes: Partial<Record<FeatureKey, string>>;
}

export const featureKeys = [
  "investments",
  "receiptReading",
  "learnedCategories",
  "locations",
  "apiTokens",
] as const satisfies readonly FeatureKey[];

function FeaturesFieldsGroup({ fields }: Readonly<Props>) {
  const { t } = useTranslation();

  return (
    <Rows className="mt-4 max-w-prose">
      {featureKeys.map((feature) => (
        <fields.Field key={feature} name={`features.${feature}`}>
          {(field) => (
            <li className="py-2.5">
              <field.CheckboxField
                id={`settings-feature-${feature}`}
                label={
                  <span className="min-w-0 wrap-break-word">
                    {t(`settings.features.items.${feature}.name`)}
                  </span>
                }
                hint={t(`settings.features.items.${feature}.hint`)}
              />
            </li>
          )}
        </fields.Field>
      ))}
    </Rows>
  );
}

export const FeaturesFields = featuresFieldGroup.bindComponent(FeaturesFieldsGroup, "fields");

const chipClass =
  "inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-input px-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors duration-base ease-out-expo select-none hover:text-foreground has-data-checked:border-primary/50 has-data-checked:bg-accent has-data-checked:text-foreground dark:bg-input/30 dark:has-data-checked:bg-accent pointer-coarse:h-10";

function FeatureChipsGroup({ fields, notes }: Readonly<ChipsProps>) {
  const { t } = useTranslation();
  const noted = featureKeys.filter((feature) => notes[feature]);

  return (
    <>
      <ul className="mt-6 flex flex-wrap gap-2">
        {featureKeys.map((feature) => (
          <li key={feature}>
            <fields.Field name={`features.${feature}`}>
              {(field) => (
                <Tooltip content={t(`settings.features.items.${feature}.example`)}>
                  <label className={chipClass}>
                    <Checkbox
                      id={`feature-chip-${feature}`}
                      checked={field.value}
                      onCheckedChange={(next) => field.handleChange(next)}
                      aria-describedby={notes[feature] ? `feature-chip-${feature}-note` : undefined}
                    />
                    {t(`settings.features.items.${feature}.name`)}
                    {notes[feature] ? (
                      <TriangleAlert
                        aria-hidden="true"
                        className="size-3.5 text-muted-foreground"
                      />
                    ) : null}
                  </label>
                </Tooltip>
              )}
            </fields.Field>
          </li>
        ))}
      </ul>
      {noted.length > 0 ? (
        <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
          {noted.map((feature) => (
            <li key={feature} id={`feature-chip-${feature}-note`} className="flex gap-2">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                <span className="font-medium text-foreground">
                  {t(`settings.features.items.${feature}.name`)}
                </span>
                {" · "}
                {notes[feature]}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

export const FeatureChips = featuresFieldGroup.bindComponent(FeatureChipsGroup, "fields");
