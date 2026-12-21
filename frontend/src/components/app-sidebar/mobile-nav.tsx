import { Link, useLocation } from "@tanstack/react-router";
import { Plus, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AccountMenu } from "@/components/account-menu/account-menu";
import { Brand } from "@/components/brand/brand";
import { HouseholdSwitcher } from "@/components/household-switcher/household-switcher";
import { NotificationBellSlot } from "@/components/notification-bell/notification-bell";
import { QueryBoundary } from "@/components/query-boundary/query-boundary";
import { Button, buttonVariants } from "@/components/ui/button/button";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { type NavItem, centerInStrip, isEntryActive, navEntries } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { setCommandPaletteOpen } from "@/stores/command-palette-store";
import { navLinkActiveClass, navLinkClass } from "./nav-link-class";

interface Props {
  pages: readonly NavItem[];
}

export function MobileNav({ pages }: Readonly<Props>) {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-0.5 border-b bg-sidebar px-4 sm:px-6 md:hidden print:hidden">
        <Link to="/dashboard" className="mr-auto flex min-h-11 min-w-0 items-center">
          <Brand size="sm" />
        </Link>
        <Link
          to="/transactions"
          search={{ new: true }}
          aria-label={t("shortcuts.newTransaction")}
          className={buttonVariants({ variant: "ghost", size: "icon" })}
        >
          <Plus aria-hidden="true" />
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("commandPalette.title")}
          tooltipSide="bottom"
          onClick={() => setCommandPaletteOpen(true)}
        >
          <Search aria-hidden="true" />
        </Button>
        <QueryBoundary fallback={null} error={null}>
          <HouseholdSwitcher collapsed tooltipSide="bottom" className="w-auto shrink-0" />
        </QueryBoundary>
        <NotificationBellSlot />
        <QueryBoundary
          fallback={
            <div className="p-1.5">
              <Skeleton className="size-8 rounded-md" />
            </div>
          }
          error={null}
        >
          <AccountMenu compact side="bottom" align="end" />
        </QueryBoundary>
      </header>

      <nav
        aria-label={t("nav.main")}
        className="relative flex gap-1 overflow-x-auto border-b bg-sidebar px-2 py-1.5 md:hidden print:hidden"
      >
        {navEntries(pages).map((entry, index) => {
          const active = isEntryActive(entry, pathname);
          return (
            <Link
              key={entry.to}
              ref={active ? centerInStrip : undefined}
              to={entry.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                navLinkClass,
                "shrink-0 px-3 py-2 pointer-coarse:py-3",
                active && navLinkActiveClass,
              )}
              style={{ "--nav-link": `nav-strip-${index}` }}
            >
              {t(entry.key)}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
