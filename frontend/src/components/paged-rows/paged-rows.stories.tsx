import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import { withWidth } from "@/storybook/decorators";
import { PagedRows } from "./paged-rows";

const names = ["Everyday → Savings", "Savings → Everyday", "Everyday → Investments"];

const meta = preview.meta({
  title: "Components/PagedRows",
  component: PagedRows,
  args: {
    paging: { page: 1, setPage: fn(), stale: false },
    pages: 3,
    count: names.length,
    emptyText: "No transfers yet.",
    children: names.map((name) => (
      <li key={name} className="py-2.5 text-sm">
        {name}
      </li>
    )),
  },
  decorators: [withWidth("panel")],
});

export const Default = meta.story();

export const LastPage = meta.story({
  args: { paging: { page: 3, setPage: fn(), stale: false } },
});

export const SinglePage = meta.story({ args: { pages: 1 } });

export const Stale = meta.story({
  args: { paging: { page: 2, setPage: fn(), stale: true } },
});

export const Empty = meta.story({
  args: { count: 0, pages: 1, children: null },
});
