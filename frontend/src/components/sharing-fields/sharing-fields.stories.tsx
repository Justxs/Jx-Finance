import preview from "#.storybook/preview";
import { expect, waitFor } from "storybook/test";
import { getHouseholdsMockHandler } from "@/api/generated/households/households.msw";
import type { Scope } from "@/api/generated/model";
import { useAppForm } from "@/components/form";
import { FormGrid } from "@/components/ui/form-grid/form-grid";
import { withHandlers } from "@/storybook/handlers";
import { chooseOption } from "@/storybook/interactions";
import { SharingFields } from "./sharing-fields";

interface DemoProps {
  scope: Scope;
}

interface Values {
  scope: Scope;
  householdId: string;
}

function Demo({ scope }: Readonly<DemoProps>) {
  const defaultValues: Values = { scope, householdId: "" };
  const form = useAppForm({ defaultValues });

  return (
    <FormGrid className="w-xl">
      <SharingFields
        form={form}
        fields={{ scope: "scope", householdId: "householdId" }}
        idPrefix="demo"
      />
    </FormGrid>
  );
}

const meta = preview.meta({
  title: "Components/SharingFields",
  component: Demo,
  args: { scope: "personal" },
});

export const Personal = meta.story({
  play: async ({ canvas }) => {
    const visibility = await canvas.findByRole("combobox", {
      name: "Visibility",
    });
    await expect(visibility).toHaveAttribute("id", "demo-scope");
    await expect(canvas.queryByRole("combobox", { name: "Household" })).toBeNull();

    await chooseOption(visibility, "Shared");

    await expect(await canvas.findByRole("combobox", { name: "Household" })).toHaveAttribute(
      "id",
      "demo-household",
    );
  },
});

export const Shared = meta.story({ args: { scope: "shared" } });

export const NoHouseholds = meta.story({
  parameters: withHandlers(getHouseholdsMockHandler([])),
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector("[data-slot=form-grid]")).toBeEmptyDOMElement(),
    );
  },
});
