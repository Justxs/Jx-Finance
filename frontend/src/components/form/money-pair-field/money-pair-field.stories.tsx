import preview from "#.storybook/preview";
import { expect, fireEvent } from "storybook/test";
import type { Currency } from "@/api/generated/model";
import { useAppForm } from "@/components/form/app-form";
import { MoneyPairField } from "./money-pair-field";

interface DemoProps {
  hint?: string;
  disabled?: boolean;
}

interface Values {
  sent: string;
  sentCurrency: Currency;
}

function Demo({ hint, disabled }: Readonly<DemoProps>) {
  const defaultValues: Values = { sent: "", sentCurrency: "eur" };
  const form = useAppForm({ defaultValues });

  return (
    <div className="w-72">
      <MoneyPairField
        form={form}
        fields={{ amount: "sent", currency: "sentCurrency" }}
        id="demo-pair"
        label="Amount sent"
        currencyLabel="Currency sent"
        hint={hint}
        disabled={disabled}
      />
    </div>
  );
}

const meta = preview.meta({
  title: "Components/Form/MoneyPairField",
  component: Demo,
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await fireEvent.change(canvas.getByLabelText("Amount sent"), {
      target: { value: "12.50" },
    });
    await expect(canvas.getByLabelText("Amount sent")).toHaveValue("12.50");
  },
});

export const WithHint = meta.story({
  args: { hint: "Charged on top of the amount." },
});

export const Disabled = meta.story({ args: { disabled: true } });
