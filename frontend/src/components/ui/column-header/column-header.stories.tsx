import preview from "#.storybook/preview";
import { useState } from "react";
import { TextColumnFilter } from "@/components/ui/column-filter/column-filter";
import type { SortDirection } from "@/lib/sort";
import { withWidth } from "@/storybook/decorators";
import { ColumnHeader } from "./column-header";

function SortableExample({ withFilter }: Readonly<{ withFilter?: boolean }>) {
  const [sort, setSort] = useState<string | undefined>();
  const [direction, setDirection] = useState<SortDirection>("asc");
  const [search, setSearch] = useState("");

  function handleSort(key: string) {
    setDirection(sort === key && direction === "asc" ? "desc" : "asc");
    setSort(key);
  }

  return (
    <div className="flex gap-8 text-sm font-medium text-muted-foreground">
      <ColumnHeader
        label="Date"
        sortKey="date"
        activeSort={sort}
        direction={direction}
        onSort={handleSort}
      />
      <ColumnHeader
        label="Description"
        sortKey="description"
        activeSort={sort}
        direction={direction}
        onSort={handleSort}
        filter={
          withFilter ? (
            <TextColumnFilter label="Description" value={search} onChange={setSearch} />
          ) : undefined
        }
      />
    </div>
  );
}

const meta = preview.meta({
  title: "UI/ColumnHeader",
  component: ColumnHeader,
  args: { label: "Amount", sortKey: "amount", onSort: () => {} },
  decorators: [withWidth("text-sm font-medium text-muted-foreground")],
});

export const Default = meta.story();

export const SortedAscending = meta.story({
  args: { activeSort: "amount", direction: "asc" },
});

export const SortedDescending = meta.story({
  args: { activeSort: "amount", direction: "desc" },
});

export const NotSortable = meta.story({
  args: { sortKey: undefined, onSort: undefined },
});

export const WithFilter = meta.story({
  args: {
    filter: <TextColumnFilter label="Amount" value="" onChange={() => {}} />,
  },
});

export const WithActiveFilter = meta.story({
  args: {
    activeSort: "amount",
    direction: "desc",
    filter: <TextColumnFilter label="Amount" value="42" onChange={() => {}} />,
  },
});

export const LongLabel = meta.story({
  args: { label: "Remaining budget after planned recurring bills" },
});

export const InteractiveSorting = meta.story({
  render: () => <SortableExample />,
});

export const InteractiveSortingWithFilter = meta.story({
  render: () => <SortableExample withFilter />,
});
