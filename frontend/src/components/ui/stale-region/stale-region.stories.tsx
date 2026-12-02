import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import { Rows } from "@/components/ui/rows/rows";
import { StaleRegion } from "./stale-region";

const meta = preview.meta({
  title: "UI/StaleRegion",
  component: StaleRegion,
  args: { stale: false },
  render: (args) => (
    <StaleRegion {...args} className="w-80">
      <Rows aria-label="Transactions">
        <li className="flex justify-between py-2 text-sm">
          <span>Groceries</span>
          <span className="text-expense tabular-nums">−42,10 €</span>
        </li>
        <li className="flex justify-between py-2 text-sm">
          <span className="text-muted-foreground">Salary</span>
          <span className="text-income tabular-nums">+2 100,00 €</span>
        </li>
      </Rows>
    </StaleRegion>
  ),
});

export const Fresh = meta.story();

export const Stale = meta.story({
  args: { stale: true },
  play: async ({ canvas }) => {
    const list = canvas.getByRole("list", { name: "Transactions" });
    const region = list.parentElement;
    await expect(region).toHaveAttribute("aria-busy", "true");
    await expect(getComputedStyle(list).opacity).toBe("1");
  },
});
