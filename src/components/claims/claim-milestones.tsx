"use client";
import { useI18n } from "@/lib/i18n/provider";
import { claimMilestones } from "@/lib/claim-milestones";
import type { ConsumerClaim } from "@/lib/api-client";

export function ClaimMilestones({
  claim,
  compact = false,
}: {
  claim: ConsumerClaim;
  compact?: boolean;
}) {
  const { t, locale } = useI18n();
  const milestones = claimMilestones(claim);
  if (!milestones.length) return null;
  return (
    <div
      className={
        compact
          ? "contents"
          : "card-surface p-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-secondary"
      }
      aria-label={t("claims.milestones")}
    >
      {milestones.map((milestone) => (
        <span key={milestone.label}>
          {t(milestone.label)}:{" "}
          <time dateTime={milestone.at}>
            {new Date(milestone.at).toLocaleDateString(locale)}
          </time>
        </span>
      ))}
    </div>
  );
}
