import type { ConsumerClaim } from "./api-client";

type MilestoneClaim = Pick<
  ConsumerClaim,
  | "status"
  | "remedyType"
  | "replacement"
  | "caseClosedAt"
  | "fulfillmentCompletedAt"
>;
export interface ClaimMilestone {
  label: string;
  at: string;
}
function reliableDate(value: string | null | undefined): value is string {
  return Boolean(value && Number.isFinite(new Date(value).getTime()));
}
/** Old resolutionDate values may be shipment timestamps. Never infer closure from them. */
export function claimMilestones(claim: MilestoneClaim): ClaimMilestone[] {
  const milestones: ClaimMilestone[] = [];
  const shippedAt = claim.replacement?.shipment?.shippedAt;
  if (reliableDate(shippedAt))
    milestones.push({ label: "claims.milestone.shipped", at: shippedAt });
  else if (reliableDate(claim.fulfillmentCompletedAt))
    milestones.push({
      label:
        claim.remedyType === "refund"
          ? "claims.milestone.refundCompleted"
          : "claims.milestone.replacementCompleted",
      at: claim.fulfillmentCompletedAt,
    });
  if (
    ["resolved", "closed"].includes(claim.status) &&
    reliableDate(claim.caseClosedAt)
  )
    milestones.push({
      label: "claims.milestone.closed",
      at: claim.caseClosedAt,
    });
  return milestones;
}
