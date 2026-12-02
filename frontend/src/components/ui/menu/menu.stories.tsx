import preview from "#.storybook/preview";
import { Copy, EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button/button";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu";

const meta = preview.meta({
  title: "UI/Menu",
  component: Menu,
});

function Example({ defaultOpen = false }: Readonly<{ defaultOpen?: boolean }>) {
  return (
    <Menu defaultOpen={defaultOpen}>
      <MenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label="Actions: Groceries" />}
      >
        <EllipsisVertical />
      </MenuTrigger>
      <MenuContent>
        <MenuItem>
          <Copy />
          Duplicate
        </MenuItem>
        <MenuItem disabled>
          <Pencil />
          Edit
        </MenuItem>
        <MenuSeparator />
        <MenuItem destructive>
          <Trash2 />
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

export const Default = meta.story({ render: () => <Example /> });

export const Open = meta.story({ render: () => <Example defaultOpen /> });
