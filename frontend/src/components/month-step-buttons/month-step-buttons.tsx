import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode, Ref } from "react";
import { Button } from "@/components/ui/button/button";
import { shiftMonth } from "@/lib/calendar";

interface Props {
  month: string;
  earliest?: string;
  latest: string;
  previousLabel: string;
  nextLabel: string;
  previousRef?: Ref<HTMLButtonElement>;
  focusableWhenDisabled?: boolean;
  children?: ReactNode;
  onChange: (month: string) => void;
}

export function MonthStepButtons({
  month,
  earliest,
  latest,
  previousLabel,
  nextLabel,
  previousRef,
  focusableWhenDisabled = false,
  children,
  onChange,
}: Readonly<Props>) {
  const previous = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);

  return (
    <>
      <Button
        ref={previousRef}
        type="button"
        variant="ghost"
        size="icon"
        aria-label={previousLabel}
        disabled={earliest !== undefined && previous < earliest}
        focusableWhenDisabled={focusableWhenDisabled}
        onClick={() => onChange(previous)}
      >
        <ChevronLeft />
      </Button>
      {children}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={nextLabel}
        disabled={next > latest}
        focusableWhenDisabled={focusableWhenDisabled}
        onClick={() => onChange(next)}
      >
        <ChevronRight />
      </Button>
    </>
  );
}
