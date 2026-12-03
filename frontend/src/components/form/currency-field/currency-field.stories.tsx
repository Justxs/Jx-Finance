import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import type { Currency } from "@/api/generated/model";
import { useAppForm } from "@/components/form/app-form";

interface DemoProps {
  hint?: string;
  all?: boolean;
}

function Demo({ hint, all }: Readonly<DemoProps>) {
  const defaultValues: { currency: Currency } = { currency: "eur" };
  const form = useAppForm({ defaultValues });

  return (
    <div className="w-72">
      <form.Field name="currency">
        {(field) => (
          <field.CurrencyField
            id="demo-currency"
            label="Currency"
            hint={hint}
            all={all}
            preferred={["eur"]}
          />
        )}
      </form.Field>
    </div>
  );
}

const meta = preview.meta({
  title: "Components/Form/CurrencyField",
  component: Demo,
});

export const Default = meta.story();

export const AllCurrencies = meta.story({ args: { all: true } });

export const WithHint = meta.story({
  args: { hint: "Cannot be changed later." },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox", { name: "Currency" })).toHaveAttribute(
      "aria-describedby",
      "demo-currency-hint",
    );
  },
});
