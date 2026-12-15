import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { AccountResponse } from "@/api/generated/model";
import { FieldShell } from "@/components/form/field-shell/field-shell";
import { FormActions } from "@/components/form/form-actions/form-actions";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button/button";
import { Input } from "@/components/ui/input/input";
import { readPreferences, savePreferences } from "@/stores/preferences";

interface Props {
  accounts: AccountResponse[];
  onClose: () => void;
}

export function ShortAccountNames({ accounts, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const [aliases, setAliases] = useState(() => readPreferences().accountAliases);

  function save() {
    const accountAliases = { ...readPreferences().accountAliases };
    for (const { id } of accounts) {
      const name = aliases[id]?.trim();
      if (name) {
        accountAliases[id] = name;
      } else {
        delete accountAliases[id];
      }
    }
    savePreferences({ accountAliases });
    onClose();
  }

  return (
    <Modal title={t("transactions.shortNames")} open onOpenChange={onClose}>
      <div className="space-y-4">
        {accounts.map(({ id, name }) => (
          <FieldShell key={id} id={id} label={name}>
            <Input
              id={id}
              value={aliases[id] ?? ""}
              placeholder={name}
              onChange={(event) => setAliases({ ...aliases, [id]: event.target.value })}
            />
          </FieldShell>
        ))}
        <FormActions onCancel={onClose}>
          <Button type="button" onClick={save}>
            {t("actions.save")}
          </Button>
        </FormActions>
      </div>
    </Modal>
  );
}
