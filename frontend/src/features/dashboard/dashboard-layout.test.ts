import { describe, expect, test } from "vite-plus/test";
import { DashboardCard } from "@/api/generated/model";
import { type LayoutDraft, moveCard, setCardShown, shownCards } from "./dashboard-layout";

const draft: LayoutDraft = { order: Object.values(DashboardCard), hidden: [] };

describe("shownCards", () => {
  test("keeps the saved order and leaves out hidden cards", () => {
    expect(shownCards({ order: ["accounts", "summary"], hidden: ["summary"] })).toEqual([
      "accounts",
    ]);
  });
});

describe("moveCard", () => {
  test("swaps a card with its neighbour", () => {
    expect(moveCard(draft, "monthlyTrend", "up").order.slice(1, 3)).toEqual([
      "monthlyTrend",
      "summary",
    ]);
  });

  test("leaves the first card where it is when moved up", () => {
    expect(moveCard(draft, "gettingStarted", "up")).toBe(draft);
  });
});

describe("setCardShown", () => {
  test("hides and shows a card once", () => {
    const hidden = setCardShown(setCardShown(draft, "budgets", false), "budgets", false);

    expect(hidden.hidden).toEqual(["budgets"]);
    expect(setCardShown(hidden, "budgets", true).hidden).toEqual([]);
  });
});
