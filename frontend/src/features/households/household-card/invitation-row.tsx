import { MailX } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { HouseholdInvitationResponse } from "@/api/generated/model";
import { RowActions } from "@/components/row-actions/row-actions";
import { RowTransition } from "@/components/row-transition/row-transition";
import { Tag } from "@/components/ui/tag/tag";

interface Props {
  invitation: HouseholdInvitationResponse;
  onWithdraw: () => void;
  withdrawPending: boolean;
  withdrawDisabled: boolean;
}

export function InvitationRow({
  invitation,
  onWithdraw,
  withdrawPending,
  withdrawDisabled,
}: Readonly<Props>) {
  const { t } = useTranslation();

  return (
    <RowTransition>
      <li className="flex flex-col gap-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 wrap-break-word">
          <p className="text-sm font-medium">{invitation.email}</p>
          <p className="text-xs text-muted-foreground">
            {t("households.pendingInvitations.waiting")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Tag tone={invitation.role === "owner" ? "accent" : "neutral"}>
            {t(`households.roles.${invitation.role}`)}
          </Tag>
          <RowActions
            label={invitation.email}
            actions={[
              {
                icon: MailX,
                label: t("households.pendingInvitations.withdraw"),
                onSelect: onWithdraw,
                pending: withdrawPending,
                disabled: withdrawDisabled,
                destructive: true,
              },
            ]}
          />
        </div>
      </li>
    </RowTransition>
  );
}
