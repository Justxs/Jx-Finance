import { screen } from "@testing-library/react";
import { expect, test } from "vite-plus/test";
import type { AuditEventResponse } from "@/api/generated/model";
import { householdAuditEvents } from "@/storybook/fixtures";
import { renderWithQuery } from "@/test/query";
import { sentenceKey } from "./activity-sentences";
import { ActivityEvent } from "./household-activity";

function eventAt(index: number): AuditEventResponse {
  const found = householdAuditEvents[index];
  if (!found) {
    throw new Error(`no fixture at ${index}`);
  }
  return found;
}

function renderEvent(event: AuditEventResponse) {
  return renderWithQuery(
    <ul>
      <ActivityEvent event={event} />
    </ul>,
  );
}

test("an edit names who changed what and lists each field with its old and new value", () => {
  renderEvent(eventAt(0));

  expect(screen.getByText("Transaction")).toBeInTheDocument();
  expect(screen.getByText("Šarūnas Kazlauskas changed Maxima, 42.18 EUR")).toBeInTheDocument();
  expect(
    screen.getByText("amount 40.00 EUR → 42.18 EUR, category Maistas → Maisto prekės"),
  ).toBeInTheDocument();
  expect(screen.getByRole("time")).toHaveAttribute("datetime", "2026-09-18T18:20:00Z");
});

test("an empty old value reads as none and an unknown field keeps its own name", () => {
  renderEvent({
    ...eventAt(10),
    changes: [
      { field: "tags", from: null, to: "Atostogos" },
      { field: "somethingNew", from: "a", to: "b" },
    ],
  });

  expect(screen.getByText("tags none → Atostogos, somethingNew a → b")).toBeInTheDocument();
});

test("a row without an actor name is attributed to a former user", () => {
  renderEvent({ ...eventAt(1), actorName: "" });

  expect(screen.getByText("A former user added Maxima, 40.00 EUR")).toBeInTheDocument();
});

test("a change made through an API token names the token after the member", () => {
  renderEvent({ ...eventAt(1), viaToken: "Home Assistant" });

  expect(
    screen.getByText("Šarūnas Kazlauskas, through Home Assistant, added Maxima, 40.00 EUR"),
  ).toBeInTheDocument();
});

test("the sentence depends on the kind for households, archived accounts and bulk edits", () => {
  const base = eventAt(0);

  expect(sentenceKey({ ...base, action: "updated", entityId: null })).toBe("bulkUpdated");
  expect(sentenceKey({ ...base, action: "deleted", entityKind: "account" })).toBe("archived");
  expect(sentenceKey({ ...base, action: "created", entityKind: "household" })).toBe(
    "createdHousehold",
  );
  expect(sentenceKey({ ...base, action: "deleted", entityKind: "household" })).toBe(
    "deletedHousehold",
  );
  expect(sentenceKey({ ...base, action: "restored", entityKind: "household" })).toBe(
    "restoredHousehold",
  );
  expect(sentenceKey({ ...base, action: "renamed", entityKind: "household" })).toBe("renamed");
  expect(sentenceKey({ ...base, action: "shared", entityKind: "account" })).toBe("shared");
});

test("a member joining or leaving by themselves reads as joined or left", () => {
  const base = { ...eventAt(0), entityKind: "member" as const };
  const self = { ...base, entityId: base.actorUserId };

  expect(sentenceKey({ ...self, action: "memberAdded" })).toBe("memberJoined");
  expect(sentenceKey({ ...self, action: "memberRemoved" })).toBe("memberLeft");
  expect(sentenceKey({ ...base, action: "memberRemoved", entityId: crypto.randomUUID() })).toBe(
    "memberRemoved",
  );
});

test("a file added, removed and restored reads as attached, removed and restored", () => {
  const base = eventAt(0);

  expect(sentenceKey({ ...base, action: "created", entityKind: "attachment" })).toBe(
    "createdAttachment",
  );
  expect(sentenceKey({ ...base, action: "deleted", entityKind: "attachment" })).toBe(
    "deletedAttachment",
  );
  expect(sentenceKey({ ...base, action: "restored", entityKind: "attachment" })).toBe(
    "restoredAttachment",
  );

  renderEvent({
    ...base,
    action: "created",
    entityKind: "attachment",
    description: "receipt.png, Maxima, 40.00 EUR",
  });

  expect(screen.getByText(/attached receipt\.png, Maxima, 40\.00 EUR/)).toBeInTheDocument();
});
