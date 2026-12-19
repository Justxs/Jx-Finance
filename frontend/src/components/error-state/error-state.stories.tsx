import preview from "#.storybook/preview";
import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";
import { Card } from "@/components/ui/card/card";
import { ErrorState } from "./error-state";

function RetryExample() {
  const [attempts, setAttempts] = useState(0);

  return (
    <div>
      <ErrorState onRetry={() => setAttempts(attempts + 1)} />
      <p className="text-xs text-muted-foreground">Attempts: {attempts}</p>
    </div>
  );
}

const meta = preview.meta({
  title: "Components/ErrorState",
  component: ErrorState,
  args: { onRetry: fn() },
  decorators: [
    (Story) => (
      <Card as="section" className="w-[min(90vw,32rem)] p-5">
        <Story />
      </Card>
    ),
  ],
});

export const Default = meta.story({
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
});

export const WithoutRetry = meta.story({
  args: { onRetry: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("Could not load this.");
    await expect(canvas.queryByRole("button")).toBeNull();
  },
});

export const CountsRetries = meta.story({ render: () => <RetryExample /> });
