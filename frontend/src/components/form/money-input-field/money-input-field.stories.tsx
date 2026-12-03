import preview from "#.storybook/preview";
import { expect, fireEvent } from "storybook/test";
import { z } from "zod";
import { useAppForm } from "@/components/form/app-form";
import { isPositiveMoney } from "@/lib/validation";

interface DemoProps {
  initial?: string;
  hint?: string;
}

function Demo({ initial = "", hint }: Readonly<DemoProps>) {
  const form = useAppForm({
    defaultValues: { amount: initial },
    validators: [
      {
        run: z.object({
          amount: z.string().refine(isPositiveMoney, "Enter a positive amount."),
        }),
        triggers: ["change"],
      },
    ],
  });

  return (
    <div className="w-72">
      <form.Field name="amount">
        {(field) => <field.MoneyInputField id="demo-amount" label="Amount" hint={hint} />}
      </form.Field>
    </div>
  );
}

const meta = preview.meta({
  title: "Components/Form/MoneyInputField",
  component: Demo,
});

export const Default = meta.story();

export const Filled = meta.story({ args: { initial: "1084,20" } });

export const WithHint = meta.story({
  args: { hint: "Leave empty when there was no fee." },
});

export const Invalid = meta.story({
  play: async ({ canvas }) => {
    await fireEvent.change(canvas.getByLabelText("Amount"), {
      target: { value: "-5x" },
    });
    await expect(await canvas.findByText("Enter a positive amount.")).toHaveAttribute(
      "id",
      "demo-amount-error",
    );
  },
});
