import preview from "#.storybook/preview";
import { expect, userEvent } from "storybook/test";
import { ApiError } from "@/api/client";
import { ErrorDetails } from "./error-details";

const meta = preview.meta({
  title: "Components/ErrorDetails",
  component: ErrorDetails,
  args: { error: new TypeError("Failed to fetch") },
});

export const Default = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Technical details"));
    await expect(canvas.getByText(/TypeError: Failed to fetch/)).toBeVisible();
  },
});

export const ServerProblem = meta.story({
  args: {
    error: new ApiError({
      status: 500,
      title: "Internal Server Error",
      detail: "Database timeout",
    }),
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Technical details"));
    await expect(canvas.getByText(/HTTP 500/)).toHaveTextContent("ApiError: Database timeout");
  },
});

export const ThrownValue = meta.story({
  args: { error: "Unexpected response" },
});

export const NothingCaught = meta.story({
  args: { error: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Technical details")).toBeNull();
  },
});
