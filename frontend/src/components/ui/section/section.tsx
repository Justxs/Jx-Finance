import { type ComponentProps, type ReactNode, useId } from "react";
import type { Rows } from "@/components/ui/rows/rows";
import type { SplitColumns } from "@/components/ui/split-columns/split-columns";
import { type PolymorphicProps, splitAs } from "@/lib/polymorphic";
import { cn } from "@/lib/utils";

const surface =
  "min-w-0 rounded-xl border-2 border-edge bg-card p-4 shadow-pop sm:p-6 [:is([data-surface],[role=dialog])_&]:rounded-none [:is([data-surface],[role=dialog])_&]:border-0 [:is([data-surface],[role=dialog])_&]:bg-transparent [:is([data-surface],[role=dialog])_&]:p-0 [:is([data-surface],[role=dialog])_&]:shadow-none";

type SectionProps = PolymorphicProps<"section", "div" | "form" | typeof Rows | typeof SplitColumns>;

export function Section({ className, ...props }: Readonly<SectionProps>) {
  const slot = { "data-slot": "section", "data-surface": "", className: cn(surface, className) };

  const { Component, rest } = splitAs(props, "section");
  return <Component {...slot} {...rest} />;
}

export function SectionTitle({
  className,
  children,
  level = 2,
  ...props
}: Readonly<ComponentProps<"h2"> & { level?: 2 | 3 }>) {
  const Heading = level === 3 ? "h3" : "h2";

  return (
    <Heading
      data-slot="section-title"
      className={cn("text-lg leading-6 font-extrabold", className)}
      {...props}
    >
      {children}
    </Heading>
  );
}

interface SectionHeaderProps {
  title: ReactNode;
  titleClassName?: string;
  children?: ReactNode;
}

export function SectionHeader({ title, titleClassName, children }: Readonly<SectionHeaderProps>) {
  return (
    <div
      data-slot="section-header"
      className="mb-2 flex flex-wrap items-center justify-between gap-3"
    >
      <SectionTitle className={titleClassName}>{title}</SectionTitle>
      {children}
    </div>
  );
}

const bodyGaps = { sm: "mt-2", md: "mt-4" } as const;

interface TitledSectionProps {
  title: ReactNode;
  titleId?: string;
  description?: ReactNode;
  bodyGap?: keyof typeof bodyGaps;
  hidden?: boolean;
  className?: string;
  children: ReactNode;
}

export function TitledSection({
  title,
  titleId,
  description,
  bodyGap,
  hidden,
  className,
  children,
}: Readonly<TitledSectionProps>) {
  const generatedId = useId();
  const id = titleId ?? generatedId;

  return (
    <Section aria-labelledby={id} hidden={hidden} className={className}>
      <SectionTitle id={id}>{title}</SectionTitle>
      {description ? (
        <p id={`${id}-description`} className="mt-1 max-w-prose text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {bodyGap ? <div className={bodyGaps[bodyGap]}>{children}</div> : children}
    </Section>
  );
}
