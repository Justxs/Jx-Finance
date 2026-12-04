import { useTranslation } from "react-i18next";
import { FirstDayOfWeek } from "@/api/generated/model";
import { defineAppFieldGroup } from "@/components/form";
import { FormGrid } from "@/components/ui/form-grid/form-grid";
import { optionsOf } from "@/lib/options";

const regionalFieldGroup = defineAppFieldGroup(({ strict }) => ({
  defaultLanguage: strict<string>(),
  firstDayOfWeek: strict<FirstDayOfWeek>(),
}));

interface Props {
  fields: typeof regionalFieldGroup.fields;
}

const languages = ["en", "lt"] as const;

function RegionalFieldsGroup({ fields }: Readonly<Props>) {
  const { t } = useTranslation();

  return (
    <FormGrid className="mt-4 max-w-3xl">
      <fields.Field name="defaultLanguage">
        {(field) => (
          <field.SelectFieldControl
            id="settings-language"
            label={t("settings.regional.language")}
            options={optionsOf(languages, (language) =>
              t(`settings.regional.languages.${language}`),
            )}
          />
        )}
      </fields.Field>

      <fields.Field name="firstDayOfWeek">
        {(field) => (
          <field.SelectFieldControl
            id="settings-first-day"
            label={t("settings.regional.firstDayOfWeek")}
            options={optionsOf(Object.values(FirstDayOfWeek), (day) =>
              t(`settings.regional.days.${day}`),
            )}
          />
        )}
      </fields.Field>
    </FormGrid>
  );
}

export const RegionalFields = regionalFieldGroup.bindComponent(RegionalFieldsGroup, "fields");
