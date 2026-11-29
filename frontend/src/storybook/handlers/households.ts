import {
  getAcceptHouseholdInvitationMockHandler,
  getCreateHouseholdMockHandler,
  getCreateSettlementMockHandler,
  getCreateSharedExpenseMockHandler,
  getDeclineHouseholdInvitationMockHandler,
  getDeleteHouseholdMockHandler,
  getDeleteSettlementMockHandler,
  getDeleteSharedExpenseMockHandler,
  getHouseholdAuditMockHandler,
  getHouseholdInvitationsMockHandler,
  getHouseholdMockHandler,
  getHouseholdsMockHandler,
  getInviteMemberMockHandler,
  getLeaveHouseholdMockHandler,
  getRemoveMemberMockHandler,
  getSettleUpMockHandler,
  getSettlementsMockHandler,
  getSharedExpensesMockHandler,
  getUpdateHouseholdMockHandler,
  getUpdateMemberRoleMockHandler,
  getUpdateSharedExpenseMockHandler,
  getWithdrawInvitationMockHandler,
} from "@/api/generated/households/households.msw";
import type { AuditEventResponse, HouseholdResponse } from "@/api/generated/model";
import {
  familyHousehold,
  householdAuditEvents,
  householdMembers,
  householdSettlements,
  households,
  receivedInvitations,
  settleUp,
  sharedExpenses,
} from "@/storybook/fixtures";
import { found, query, readBody, text } from "./http";
import type { Body } from "./http";
import { CREATED_AT, NEW_ID } from "./ids";
import { byId, byIdFrom, paginate } from "./lists";

function filterAudit(events: AuditEventResponse[], params: URLSearchParams) {
  const memberId = params.get("memberId");
  const kind = params.get("kind");
  const dateFrom = params.get("dateFrom");
  const dateTo = params.get("dateTo");
  return events.filter(
    (item) =>
      (!memberId || item.actorUserId === memberId) &&
      (!kind || item.entityKind === kind) &&
      (!dateFrom || item.occurredAt.slice(0, 10) >= dateFrom) &&
      (!dateTo || item.occurredAt.slice(0, 10) <= dateTo),
  );
}

function withInvitation(household: HouseholdResponse, body: Body): HouseholdResponse {
  return {
    ...household,
    invitations: [
      ...household.invitations,
      {
        id: NEW_ID,
        email: text(body.email) ?? "naujas.narys@example.lt",
        role: body.role === "owner" ? "owner" : "member",
        invitedAt: CREATED_AT,
      },
    ],
  };
}

function joinedHousehold(invitationId: string): HouseholdResponse {
  const invitation = found(byId(receivedInvitations, invitationId));
  return {
    id: invitation.householdId,
    name: invitation.householdName,
    myRole: invitation.role,
    members: householdMembers.slice(0, 1).map((member) => ({ ...member, role: invitation.role })),
    invitations: [],
  };
}

export const householdHandlers = [
  getHouseholdInvitationsMockHandler(receivedInvitations),
  getAcceptHouseholdInvitationMockHandler(({ params }) => joinedHousehold(params.invitationId)),
  getDeclineHouseholdInvitationMockHandler(),
  getHouseholdsMockHandler(households),
  getCreateHouseholdMockHandler(async ({ request }) => {
    const body = await readBody(request);
    return {
      id: NEW_ID,
      name: text(body.name) ?? "",
      myRole: "owner",
      members: familyHousehold.members.slice(0, 1),
      invitations: [],
    };
  }),
  getHouseholdMockHandler(byIdFrom(households)),
  getUpdateHouseholdMockHandler(async ({ params, request }) => {
    const household = found(byId(households, params.id));
    const body = await readBody(request);
    return { ...household, name: text(body.name) ?? household.name };
  }),
  getDeleteHouseholdMockHandler(),
  getHouseholdAuditMockHandler(({ request }) => {
    const params = query(request);
    return paginate(filterAudit(householdAuditEvents, params), params);
  }),
  getInviteMemberMockHandler(async ({ params, request }) =>
    withInvitation(found(byId(households, params.id)), await readBody(request)),
  ),
  getWithdrawInvitationMockHandler(({ params }) => {
    const household = found(byId(households, params.id));
    return {
      ...household,
      invitations: household.invitations.filter((item) => item.id !== params.invitationId),
    };
  }),
  getLeaveHouseholdMockHandler(),
  getUpdateMemberRoleMockHandler(async ({ params, request }) => {
    const household = found(byId(households, params.id));
    const body = await readBody(request);
    return {
      ...household,
      members: household.members.map((member) =>
        member.userId === params.userId
          ? { ...member, role: body.role === "owner" ? "owner" : "member" }
          : member,
      ),
    };
  }),
  getSettleUpMockHandler(settleUp),
  getSharedExpensesMockHandler(({ request }) => paginate(sharedExpenses, query(request))),
  getSettlementsMockHandler(({ request }) => paginate(householdSettlements, query(request))),
  getCreateSharedExpenseMockHandler(sharedExpenses[0]),
  getUpdateSharedExpenseMockHandler(sharedExpenses[0]),
  getDeleteSharedExpenseMockHandler(),
  getCreateSettlementMockHandler(householdSettlements[0]),
  getDeleteSettlementMockHandler(),
  getRemoveMemberMockHandler(({ params }) => {
    const household = found(byId(households, params.id));
    return {
      ...household,
      members: household.members.filter((member) => member.userId !== params.userId),
    };
  }),
];
