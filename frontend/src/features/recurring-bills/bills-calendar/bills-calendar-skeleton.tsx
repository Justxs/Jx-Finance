import { SummaryStatsSkeleton } from "@/components/summary-stats/summary-stats";
import { Section } from "@/components/ui/section/section";
import { Skeleton } from "@/components/ui/skeleton/skeleton";

export function BillsCalendarSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <SummaryStatsSkeleton />
      <Section>
        <Skeleton className="h-120 w-full" />
      </Section>
    </div>
  );
}
