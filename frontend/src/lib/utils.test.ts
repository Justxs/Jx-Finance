import { expect, test } from "vite-plus/test";
import { cn } from "./utils";

test("the theme's own text sizes and durations merge as sizes and durations, not as colours", () => {
  expect(cn("text-2xs text-muted-foreground", "text-stat")).toBe("text-muted-foreground text-stat");
  expect(cn("duration-quick", "duration-slow")).toBe("duration-slow");
});
