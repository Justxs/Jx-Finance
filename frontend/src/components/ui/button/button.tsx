import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2Icon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { Tooltip } from "@/components/ui/tooltip/tooltip";
import { cn } from "@/lib/utils";

const buttonStyles = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border-2 border-transparent bg-clip-padding text-sm font-bold whitespace-nowrap focus-ring transition-[color,background-color,border-color,box-shadow,translate] duration-base ease-spring select-none hover:not-aria-[haspopup]:-translate-y-px focus-visible:border-ring active:not-aria-[haspopup]:translate-y-0.5 active:not-aria-[haspopup]:shadow-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-expense aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 dark:aria-invalid:ring-destructive/40 pointer-coarse:min-h-11 pointer-coarse:min-w-11 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-press hover:bg-primary/90 active:not-aria-[haspopup]:translate-y-[3px]",
        outline:
          "border-edge bg-card shadow-pop-sm hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 dark:aria-pressed:border-primary dark:aria-pressed:bg-accent",
        ghost:
          "hover:bg-muted hover:text-foreground hover:not-aria-[haspopup]:translate-y-0 aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        "ghost-destructive":
          "text-muted-foreground hover:translate-y-0 hover:bg-muted hover:text-expense focus-visible:text-expense dark:hover:bg-muted/50",
        "outline-destructive":
          "border-edge bg-card text-expense shadow-pop-sm hover:bg-muted hover:text-expense aria-expanded:bg-muted dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        destructive:
          "bg-destructive text-destructive-foreground shadow-press-destructive hover:bg-destructive/90 focus-visible:border-destructive/40 focus-visible:ring-destructive/30 active:not-aria-[haspopup]:translate-y-[3px]",
        link: "rounded-sm border-0 whitespace-normal text-primary underline-offset-4 hover:underline hover:not-aria-[haspopup]:translate-y-0 active:not-aria-[haspopup]:translate-y-0",
        "link-muted":
          "rounded-sm border-0 font-normal whitespace-normal text-muted-foreground underline-offset-4 hover:text-foreground hover:underline hover:not-aria-[haspopup]:translate-y-0 active:not-aria-[haspopup]:translate-y-0",
      },
      size: {
        default: "h-9 gap-1.5 px-4",
        sm: "h-8 gap-1 px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-1.5 px-4",
        icon: "size-9",
        "icon-sm": "size-8",
        "icon-handle": "size-6 rounded-full [&_svg:not([class*='size-'])]:size-3.5",
        inline: "gap-1",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function buttonVariants(props?: Parameters<typeof buttonStyles>[0]) {
  return cn(buttonStyles(props));
}

function Button({
  className,
  variant = "default",
  size = "default",
  pending,
  disabled,
  tooltip,
  tooltipSide,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonStyles> & {
    pending?: boolean;
    tooltip?: ReactNode;
    tooltipSide?: ComponentProps<typeof Tooltip>["side"];
  }) {
  const iconOnly = typeof size === "string" && size.startsWith("icon");
  const hint = tooltip ?? (iconOnly ? props["aria-label"] : undefined);

  const button = (
    <ButtonPrimitive
      data-slot="button"
      className={buttonVariants({ variant, size, className })}
      disabled={disabled || pending}
      focusableWhenDisabled={pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending ? (
        <>
          <Loader2Icon className="absolute animate-spin" aria-hidden="true" />
          <span className="contents text-transparent [&_svg]:opacity-0">{children}</span>
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  );

  return (
    <Tooltip content={hint} side={tooltipSide}>
      {button}
    </Tooltip>
  );
}

export { Button, buttonVariants };
