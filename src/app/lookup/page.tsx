"use client";
import { useI18n } from "@/lib/i18n/provider";
import { message, type MessageInput } from '@/lib/i18n/translate';


import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";

import { caseStatusLookup, type CaseStatusLookupOk } from "@/lib/api-client";
import { LookupForm } from "@/components/lookup/lookup-form";
import { LookupResult } from "@/components/lookup/lookup-result";
import { cn } from "@/lib/utils";

// The contract returns an identical 404 for an unknown reference and a
// mismatched email, so both cases share one neutral message by design.
const NOT_FOUND_MESSAGE = {
  title: "ui.no.matching.record.found.2fc52c",
  body: "ui.check.your.case.reference.and.email.address.700c63",
};

export default function LookupPage() {
  const { t } = useI18n();
  const [result, setResult] = useState<CaseStatusLookupOk | null>(null);
  const [failure, setFailure] = useState<typeof NOT_FOUND_MESSAGE | null>(null);
  const [genericError, setGenericError] = useState<MessageInput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const lastSearch=useRef<{caseReference:string;email:string}|null>(null);
  const request=useRef({version:0});
  const handleSearch = useCallback(async (caseReference: string, email: string) => {
    const current=++request.current.version;
    lastSearch.current={caseReference,email};
    setIsLoading(true);
    setResult(null);
    setFailure(null);
    setGenericError(null);

    try {
      const response = await caseStatusLookup({ caseReference, email });

      if(current!==request.current.version)return;
      if (response.ok) {
        setResult(response.data);
        return;
      }

      if (response.status === 404) {
        setFailure(NOT_FOUND_MESSAGE);
        return;
      }

      setGenericError(
        response.status === 429
          ? "ui.too.many.attempts.please.wait.about.a.20c06b"
          : message('error.lookup', { reference: response.error.requestId ?? '—' }),
      );
    } catch {
      if(current!==request.current.version)return;
      setGenericError("ui.could.not.reach.the.recall.service.please.ba84c6");
    } finally {
      if(current===request.current.version)setIsLoading(false);
    }
  },[]);
  useEffect(()=>{const epoch=request.current;const refresh=()=>{const query=lastSearch.current;if(query)void handleSearch(query.caseReference,query.email);};window.addEventListener('focus',refresh);return()=>{epoch.version++;window.removeEventListener('focus',refresh);};},[handleSearch]);

  return (
    <main className="min-h-[calc(100vh-64px)] bg-slate-50">
      <div className="container-content flex min-h-[calc(100vh-64px)] items-center justify-center py-12 sm:py-16">
        <section className="w-full max-w-[560px]">

          {/* =================================================
              Header
          ================================================== */}

          <div className="text-center">

            <div
              className={cn(
                "mx-auto inline-flex items-center gap-2",
                "text-[12px] font-medium",
                "text-[#163A5F]"
              )}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{t("ui.koi.recall.ccd6c2")}</span>
            </div>

            <h1
              className={cn(
                "mt-4",
                "text-[34px] leading-[1.1]",
                "font-bold tracking-[-0.025em]",
                "text-slate-900",
                "sm:text-[40px]"
              )}
            >
              {t("ui.check.your.recall.status.8f1244")}</h1>

            <p
              className={cn(
                "mx-auto mt-3 max-w-md",
                "text-[15px] leading-6",
                "text-slate-500"
              )}
            >
              {t("ui.enter.your.case.reference.and.the.email.118b47")}</p>
          </div>

          {/* =================================================
              Result / Lookup Form
          ================================================== */}

          <div
            className={cn(
              "mt-8",
              "rounded-[4px]",
              "border border-slate-200",
              "bg-white",
              "p-6",
              "shadow-[0_4px_18px_rgba(15,23,42,0.05)]",
              result ? "sm:p-8" : "sm:p-8"
            )}
          >
            {result ? (
              <div className="space-y-4"><LookupResult result={result}/><button type="button" className="text-sm underline" onClick={()=>{const query=lastSearch.current;if(query)void handleSearch(query.caseReference,query.email);}}>Refresh current status</button><button type="button" className="ml-4 text-sm underline" onClick={()=>{request.current.version++;lastSearch.current=null;setResult(null);}}>Check another claim</button></div>
            ) : (
              <>
                <LookupForm
                  onSearch={handleSearch}
                  isLoading={isLoading}
                />

                {/* Not Found (identical response for unknown reference or
                    mismatched email — one message for both by design). */}

                {failure && (
                  <div
                    className={cn(
                      "mt-4",
                      "border border-slate-200",
                      "rounded-[3px]",
                      "bg-slate-50",
                      "px-4 py-3"
                    )}
                  >
                    <p className="text-[13px] font-semibold text-slate-800">
                      {t(failure.title)}
                    </p>

                    <p className="mt-0.5 text-[12px] leading-5 text-slate-500">
                      {t(failure.body)}
                    </p>
                  </div>
                )}

                {genericError && (
                  <div
                    className={cn(
                      "mt-4",
                      "border border-red-200",
                      "rounded-[3px]",
                      "bg-red-50",
                      "px-4 py-3"
                    )}
                  >
                    <p className="text-[13px] leading-5 text-red-700">
                      {t(genericError)}
                    </p>
                  </div>
                )}

                {/* Security */}

                <div
                  className={cn(
                    "mt-5 flex items-start gap-2",
                    "border-t border-slate-200",
                    "pt-4"
                  )}
                >
                  <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />

                  <p className="text-[11px] leading-5 text-slate-500">
                    {t("ui.your.information.is.encrypted.and.only.used.72cdc1")}</p>
                </div>
              </>
            )}
          </div>

          {/* =================================================
              Secondary Action
          ================================================== */}

          {!result && (
            <div className="mt-6 text-center">
              <span className="text-[13px] text-slate-500">
                {t("ui.don.t.have.a.claim.yet.c8b47a")}</span>{t(" ")}

              <Link
                href="/recalls/music-lollipop-demo-2026"
                className={cn(
                  "inline-flex items-center gap-1",
                  "text-[13px] font-semibold",
                  "text-[#163A5F]",
                  "transition-colors",
                  "hover:text-[#1D4F7A]"
                )}
              >
                {t("ui.file.a.new.claim.29e2c2")}<ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

        </section>
      </div>
    </main>
  );
}
