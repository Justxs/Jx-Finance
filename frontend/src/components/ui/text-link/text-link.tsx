import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Props = ComponentProps<"a"> & { tone?: "default" | "warning" };

function TextAnchor({ className, children, tone, ...props }: Readonly<Props>) {
  return (
    <a
      data-slot="text-link"
      className={cn(
        "rounded-sm font-medium underline-offset-4 focus-ring hover:underline",
        tone === "warning" ? "inline-flex items-center gap-1.5 text-expense" : "text-primary",
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

export const TextLink = createLink(TextAnchor);
