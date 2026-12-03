import assert from "node:assert/strict";
import { test } from "node:test";
import { claimMilestones } from "../src/lib/claim-milestones.ts";
const shippedAt = "2026-01-02T12:00:00Z",
  caseClosedAt = "2026-01-06T15:00:00Z";
test("shipped open claims use shipment time and ignore old resolutionDate", () => {
  assert.deepEqual(
    claimMilestones({
      status: "remedy_issued",
      remedyType: "replacement",
      resolutionDate: shippedAt,
      replacement: { shipment: { shippedAt } },
      fulfillmentCompletedAt: "2026-01-04T00:00:00Z",
    }),
    [{ label: "claims.milestone.shipped", at: shippedAt }],
  );
});
test("closed cases display independent shipment and real closure dates", () => {
  assert.deepEqual(
    claimMilestones({
      status: "resolved",
      remedyType: "replacement",
      caseClosedAt,
      replacement: { shipment: { shippedAt } },
    }),
    [
      { label: "claims.milestone.shipped", at: shippedAt },
      { label: "claims.milestone.closed", at: caseClosedAt },
    ],
  );
});
test("legacy fulfillment remains visible with accurate refund and replacement labels", () => {
  for (const type of ["refund", "replacement"])
    assert.deepEqual(
      claimMilestones({
        status: "remedy_issued",
        remedyType: type,
        fulfillmentCompletedAt: shippedAt,
      }),
      [
        {
          label:
            type === "refund"
              ? "claims.milestone.refundCompleted"
              : "claims.milestone.replacementCompleted",
          at: shippedAt,
        },
      ],
    );
});
test("old or invalid dates do not fabricate closure, including after a reopening", () => {
  assert.deepEqual(
    claimMilestones({
      status: "resolved",
      remedyType: "replacement",
      resolutionDate: shippedAt,
    }),
    [],
  );
  assert.deepEqual(
    claimMilestones({
      status: "remedy_issued",
      remedyType: "replacement",
      caseClosedAt,
    }),
    [],
  );
  assert.deepEqual(
    claimMilestones({
      status: "closed",
      remedyType: "replacement",
      caseClosedAt: "invalid",
      fulfillmentCompletedAt: "invalid",
    }),
    [],
  );
});
