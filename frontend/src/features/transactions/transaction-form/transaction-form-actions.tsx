import { Ellipsis } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu/menu";
import type { TransactionFormApi } from "./use-transaction-form";

interface Props {
  form: TransactionFormApi;
  editing: boolean;
  pending: boolean;
  anotherPending: boolean;
  onAnother?: () => void;
  onCancel?: () => void;
}

export function TransactionFormActions({
  form,
  editing,
  pending,
  anotherPending,
  onAnother,
  onCancel,
}: Readonly<Props>) {
  const { t } = useTranslation();

  return (
    <form.FormActions
      span
      submitLabel={editing ? t("actions.save") : t("actions.add")}
      pending={pending && !anotherPending}
      disabled={pending}
      onCancel={onCancel}
    >
      {onAnother ? (
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <>
              <Menu>
                <MenuTrigger
                  render={
                    <Button
                      type="button"
                      className="sm:hidden"
                      variant="outline"
                      aria-label={t("transactions.moreActions")}
                      disabled={pending}
                      pending={pending && anotherPending}
                    />
                  }
                >
                  <Ellipsis />
                </MenuTrigger>
                <MenuContent>
                  <MenuItem disabled={isSubmitting || pending} onClick={onAnother}>
                    {t("transactions.saveAndAddAnother")}
                  </MenuItem>
                </MenuContent>
              </Menu>
              <Button
                className="max-sm:hidden"
                type="button"
                variant="outline"
                pending={pending && anotherPending}
                disabled={isSubmitting || pending}
                onClick={onAnother}
              >
                {t("transactions.saveAndAddAnother")}
              </Button>
            </>
          )}
        </form.Subscribe>
      ) : null}
    </form.FormActions>
  );
}
