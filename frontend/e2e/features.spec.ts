import { expect, setFeature, test } from "./support";

test("turning a feature off hides it and redirects its address until it is turned on again", async ({
  page,
}) => {
  const wealthTabs = page.getByRole("navigation", { name: "Wealth" });
  const dashboard = page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Dashboard" });

  try {
    await page.goto("/settings?section=features");
    const investments = page.getByRole("checkbox", { name: "Investments" });
    await expect(investments).toBeChecked();
    await investments.click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("You have unsaved changes.")).toBeHidden();

    await page.goto("/net-worth");
    await expect(wealthTabs.getByRole("link", { name: "Net worth" })).toBeVisible();
    await expect(wealthTabs.getByRole("link", { name: "Investments" })).toHaveCount(0);
    await page.goto("/investments");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(dashboard).toHaveAttribute("aria-current", "page");

    await page.goto("/settings?section=features");
    await expect(investments).not.toBeChecked();
    await investments.click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("You have unsaved changes.")).toBeHidden();

    await page.goto("/investments");
    await expect(page).toHaveURL(/\/investments$/);
    await expect(wealthTabs.getByRole("link", { name: "Investments" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  } finally {
    await setFeature(page.request, "investments", true);
  }
});
