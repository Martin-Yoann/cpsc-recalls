"use client";

import { Mail, Phone } from "lucide-react";
import { CUSTOMER_SUPPORT } from "@/lib/customer-support";
import { useI18n } from "@/lib/i18n/provider";

export function CustomerSupportContact() {
  const { t } = useI18n();
  return (
    <div className="min-w-0 space-y-3 text-sm" data-customer-support>
      <div className="flex items-start gap-2">
        <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p>
            {t("support.tollFree")}{" "}
            <a
              className="font-medium underline underline-offset-4"
              href={CUSTOMER_SUPPORT.telephoneHref}
            >
              {CUSTOMER_SUPPORT.phone}
            </a>
          </p>
          <p className="mt-1 text-xs leading-relaxed opacity-80">
            {t("support.days")}
            <br />
            {t("support.hours")}
          </p>
        </div>
      </div>
      <a
        className="flex items-start gap-2 underline underline-offset-4"
        href={`mailto:${CUSTOMER_SUPPORT.email}`}
      >
        <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 break-all">{CUSTOMER_SUPPORT.email}</span>
      </a>
    </div>
  );
}
