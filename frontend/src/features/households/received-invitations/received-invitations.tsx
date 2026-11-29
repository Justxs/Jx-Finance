import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  useAcceptHouseholdInvitation,
  useDeclineHouseholdInvitation,
  useHouseholdInvitationsSuspense,
} from "@/api/generated";
import type { ReceivedInvitationResponse } from "@/api/generated/model";
import { Button } from "@/components/ui/button/button";
import { Rows } from "@/components/ui/rows/rows";
import { Section, SectionHeader } from "@/components/ui/section/section";
import { Tag } from "@/components/ui/tag/tag";

export function ReceivedInvitations() {
  const { t } = useTranslation();
  const invitations = useHouseholdInvitationsSuspense().data;
  const accept = useAcceptHouseholdInvitation({
    mutation: {
      onSuccess: (household) => {
        toast.success(t("households.received.joined", { name: household.name }));
      },
    },
  });
  const decline = useDeclineHouseholdInvitation();
  const busy = accept.isPending || decline.isPending;
  const accepting = accept.isPending ? accept.variables?.invitationId : null;
  const declining = decline.isPending ? decline.variables?.invitationId : null;

  if (invitations.length === 0) {
    return null;
  }

  return (
    <Section>
      <SectionHeader title={t("households.received.title")} />
      <Rows>
        {invitations.map((invitation) => (
          <InvitationItem
            key={invitation.id}
            invitation={invitation}
            busy={busy}
            accepting={accepting === invitation.id}
            declining={declining === invitation.id}
            onAccept={() => accept.mutate({ invitationId: invitation.id })}
            onDecline={() => decline.mutate({ invitationId: invitation.id })}
          />
        ))}
      </Rows>
    </Section>
  );
}

interface ItemProps {
  invitation: ReceivedInvitationResponse;
  busy: boolean;
  accepting: boolean;
  declining: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

function InvitationItem({
  invitation,
  busy,
  accepting,
  declining,
  onAccept,
  onDecline,
}: Readonly<ItemProps>) {
  const { t } = useTranslation();

  return (
    <li className="flex flex-col gap-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 wrap-break-word">
        <p className="text-sm font-medium">{invitation.householdName}</p>
        <p className="text-xs text-muted-foreground">
          {t("households.received.invitedBy", { name: invitation.invitedBy })}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Tag tone={invitation.role === "owner" ? "accent" : "neutral"}>
          {t(`households.roles.${invitation.role}`)}
        </Tag>
        <Button
          variant="outline"
          size="sm"
          aria-label={`${t("households.received.decline")}: ${invitation.householdName}`}
          aria-busy={declining}
          disabled={busy}
          onClick={onDecline}
        >
          {t("households.received.decline")}
        </Button>
        <Button
          size="sm"
          aria-label={`${t("households.received.accept")}: ${invitation.householdName}`}
          aria-busy={accepting}
          disabled={busy}
          onClick={onAccept}
        >
          {t("households.received.accept")}
        </Button>
      </div>
    </li>
  );
}
