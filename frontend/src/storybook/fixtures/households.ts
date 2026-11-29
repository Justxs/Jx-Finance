import type {
  HouseholdInvitationResponse,
  HouseholdMemberResponse,
  HouseholdResponse,
  ReceivedInvitationResponse,
  Scope,
} from "@/api/generated/model";
import { FIXTURE_TODAY, ids } from "./base";
import { currentUser, longNameUser, memberUser } from "./users";

export const householdMembers: HouseholdMemberResponse[] = [
  {
    userId: ids.users.ruta,
    email: currentUser.email,
    displayName: currentUser.displayName,
    role: "owner",
  },
  {
    userId: ids.users.sarunas,
    email: memberUser.email,
    displayName: memberUser.displayName,
    role: "member",
  },
];

export const pendingInvitations: HouseholdInvitationResponse[] = [
  {
    id: ids.invitations.grandmother,
    email: "ona.kazlauskiene@example.lt",
    role: "member",
    invitedAt: `${FIXTURE_TODAY}T08:15:00Z`,
  },
];

export const familyHousehold: HouseholdResponse = {
  id: ids.households.family,
  name: "Kazlauskų šeima",
  myRole: "owner",
  members: householdMembers,
  invitations: pendingInvitations,
};

export const gardenHousehold: HouseholdResponse = {
  id: ids.households.garden,
  name: "Sodininkų bendrija „Ąžuolynas“ – bendros išlaidos, kelio remontas ir vandentiekio fondas",
  myRole: "member",
  members: [
    {
      userId: ids.users.zygimantas,
      email: longNameUser.email,
      displayName: longNameUser.displayName,
      role: "owner",
    },
    {
      userId: ids.users.ruta,
      email: currentUser.email,
      displayName: currentUser.displayName,
      role: "member",
    },
    {
      userId: ids.users.sarunas,
      email: memberUser.email,
      displayName: memberUser.displayName,
      role: "member",
    },
  ],
  invitations: [],
};

export const households: HouseholdResponse[] = [familyHousehold, gardenHousehold];

export const receivedInvitations: ReceivedInvitationResponse[] = [
  {
    id: ids.invitations.friends,
    householdId: ids.households.friends,
    householdName: "Draugų butas Vilniuje",
    invitedBy: longNameUser.displayName,
    role: "member",
    invitedAt: `${FIXTURE_TODAY}T09:40:00Z`,
  },
];

interface Shareable {
  scope: Scope;
  householdId: string | null;
  isMine: boolean;
}

export function sharedByPartner<T extends Shareable>(record: T): T {
  return { ...record, scope: "shared", householdId: familyHousehold.id, isMine: false };
}
