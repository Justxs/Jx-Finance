import {
  Bookmark,
  Rows3,
  Tag,
  Download,
  Ellipsis,
  FileUp,
  ListChecks,
  NotebookPen,
} from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  AccountResponse,
  CategoryResponse,
  TagResponse,
  UncategorizedSuggestionsParams,
} from "@/api/generated/model";
import { ExportMenu } from "@/components/export-menu/export-menu";
import { Button } from "@/components/ui/button/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu/menu";
import type { PopoverControl } from "@/components/ui/popover/popover";
import { SavedFilters } from "@/features/transactions/saved-filters/saved-filters";
import { TransactionTemplates } from "@/features/transactions/transaction-templates/transaction-templates";
import { UncategorizedSuggestionsDialog } from "@/features/transactions/uncategorized-suggestions/uncategorized-suggestions-dialog";
import type { TransactionFilters } from "@/features/transactions/use-transaction-filters";
import { useFeature } from "@/hooks/use-settings";
import type { TransactionDraft } from "@/lib/transaction-draft";
import { savePreferences, usePreferences } from "@/stores/preferences";
import { ShortAccountNames } from "./short-account-names";

interface Props {
  filters: TransactionFilters;
  filterParams: UncategorizedSuggestionsParams;
  accounts: AccountResponse[];
  categories: CategoryResponse[];
  tags: TagResponse[];
  exportUrl: string;
  exportPdfUrl: string;
  onUseTemplate: (draft: TransactionDraft) => void;
  onImport?: () => void;
}

type Panel = "savedFilters" | "templates" | "export";

export function TransactionsToolbar({
  filters,
  filterParams,
  accounts,
  categories,
  tags,
  exportUrl,
  exportPdfUrl,
  onUseTemplate,
  onImport,
}: Readonly<Props>) {
  const { t } = useTranslation();
  const learnedCategories = useFeature("learnedCategories");
  const [suggesting, setSuggesting] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const { compactLedger } = usePreferences();
  const [naming, setNaming] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const canSuggest = learnedCategories && filterParams.uncategorized;

  function control(name: Panel): PopoverControl {
    return {
      open: panel === name,
      onOpenChange: (open) => {
        setPanel(open ? name : null);
      },
      anchor: moreRef,
    };
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <div hidden>
        <SavedFilters
          filters={filters}
          accounts={accounts}
          categories={categories}
          tags={tags}
          control={control("savedFilters")}
        />
        <TransactionTemplates onUse={onUseTemplate} control={control("templates")} />
        <ExportMenu csvUrl={exportUrl} pdfUrl={exportPdfUrl} control={control("export")} />
      </div>
      <Menu>
        <MenuTrigger ref={moreRef} render={<Button type="button" variant="outline" />}>
          <Ellipsis />
          {t("transactions.moreActions")}
        </MenuTrigger>
        <MenuContent>
          {canSuggest ? (
            <MenuItem onClick={() => setSuggesting(true)}>
              <ListChecks />
              {t("transactions.uncategorizedSuggestions.open")}
            </MenuItem>
          ) : null}
          <MenuItem onClick={() => setPanel("savedFilters")}>
            <Bookmark />
            {t("transactions.savedFilters")}
          </MenuItem>
          <MenuItem onClick={() => setPanel("templates")}>
            <NotebookPen />
            {t("transactions.templates")}
          </MenuItem>
          <MenuItem onClick={() => setPanel("export")}>
            <Download />
            {t("export.button")}
          </MenuItem>
          {onImport ? (
            <MenuItem className="sm:hidden" disabled={accounts.length === 0} onClick={onImport}>
              <FileUp />
              {t("imports.open")}
            </MenuItem>
          ) : null}
          <MenuItem
            className="max-md:hidden"
            onClick={() => savePreferences({ compactLedger: !compactLedger })}
          >
            <Rows3 />
            {t(compactLedger ? "transactions.comfortableRows" : "transactions.compactRows")}
          </MenuItem>
          <MenuItem disabled={accounts.length === 0} onClick={() => setNaming(true)}>
            <Tag />
            {t("transactions.shortNames")}
          </MenuItem>
        </MenuContent>
      </Menu>
      {naming ? <ShortAccountNames accounts={accounts} onClose={() => setNaming(false)} /> : null}
      {canSuggest ? (
        <UncategorizedSuggestionsDialog
          filter={filterParams}
          categories={categories}
          open={suggesting}
          onOpenChange={setSuggesting}
        />
      ) : null}
    </div>
  );
}
