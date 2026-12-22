import {
  IconButtonSkeleton,
  Skeleton,
  TextSkeleton,
  rowWidth,
} from "@/components/ui/skeleton/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table/table";
import { cn } from "@/lib/utils";
import { SELECT_WIDTH, ledgerColumnWidths } from "./ledger-column-widths";
import { useWideLedger } from "./use-wide-ledger";

interface SkeletonProps {
  rows: number;
  className?: string;
}

export function TransactionsTableSkeleton({ rows, className }: Readonly<SkeletonProps>) {
  const wide = useWideLedger();
  const columnIds = [
    "date",
    "description",
    "categoryId",
    ...(wide ? ["accountId"] : []),
    "amount",
    "actions",
  ];

  return (
    <div data-slot="table-skeleton" aria-hidden="true" className={cn("-mx-3", className)}>
      <Table
        columns={[SELECT_WIDTH, ...ledgerColumnWidths(columnIds, false)]}
        className={wide ? "min-w-233" : "min-w-200"}
      >
        <TableHeader>
          <TableRow>
            <TableHead className="pr-0">
              <Skeleton className="size-4 rounded-md" />
            </TableHead>
            {columnIds.map((id) => (
              <TableHead key={id}>
                {id === "actions" ? null : (
                  <TextSkeleton
                    size="xs"
                    width="w-16"
                    className={id === "amount" ? "justify-end" : undefined}
                  />
                )}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rows }, (_, row) => (
            <TableRow key={row}>
              <TableCell className="pr-0">
                <Skeleton className="size-4 rounded-md" />
              </TableCell>
              <TableCell>
                <TextSkeleton size="sm" width="w-20" />
              </TableCell>
              <TableCell>
                <TextSkeleton size="sm" width={rowWidth(row)} />
                <TextSkeleton size="xs" width="w-1/3" />
              </TableCell>
              <TableCell>
                <div className="flex h-8 items-center">
                  <Skeleton className="h-[0.7em] w-3/5 rounded-sm" />
                </div>
              </TableCell>
              {wide ? (
                <TableCell>
                  <TextSkeleton size="sm" width="w-3/5" />
                </TableCell>
              ) : null}
              <TableCell>
                <TextSkeleton size="sm" width="w-16" className="justify-end" />
              </TableCell>
              <TableCell>
                <div className="flex justify-end">
                  <IconButtonSkeleton />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
