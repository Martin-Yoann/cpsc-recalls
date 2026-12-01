"use client";
import { useState } from "react";
import { Copy, ExternalLink, PackageCheck } from "lucide-react";
import type { ReplacementPublicView } from "@/lib/api-client";
function officialLink(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
export function ReplacementProgress({
  replacement,
}: {
  replacement: ReplacementPublicView | null | undefined;
}) {
  const [copyState, setCopyState] = useState("");
  if (!replacement) return null;
  if (replacement.fulfillmentStatus === "legacy_review")
    return (
      <section className="card-surface p-5">
        <h2 className="text-lg leading-snug font-semibold sm:text-xl">
          Replacement information
        </h2>
        <p className="mt-2 text-sm text-secondary">
          Please contact support if you need help confirming the shipping
          details of this earlier claim.
        </p>
      </section>
    );
  const shipment = replacement.shipment;
  const tracking = officialLink(shipment?.trackingUrl);
  const homepage = officialLink(shipment?.trackingHomepageUrl);
  return (
    <section
      className="card-surface p-5 space-y-4"
      aria-label="Replacement progress"
    >
      <div className="flex items-center gap-2">
        <PackageCheck className="h-5 w-5 shrink-0" />
        <h2 className="text-lg leading-snug font-semibold sm:text-xl">
          {shipment ? "Replacement shipped" : "Replacement pending shipment"}
        </h2>
      </div>
      {replacement.items.length > 0 && (
        <ul className="space-y-1">
          {replacement.items.map((item, index) => (
            <li className="text-sm" key={`${index}:${item.name}`}>
              {item.name}{" "}
              <span className="font-semibold">× {item.quantity}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-secondary">
        You do not need to return your old product.
      </p>
      {shipment ? (
        <>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-secondary">Carrier</dt>
              <dd className="font-medium">{shipment.carrierName}</dd>
            </div>
            <div>
              <dt className="text-secondary">Tracking number</dt>
              <dd className="flex flex-wrap items-center gap-3">
                <span className="font-mono break-all">
                  {shipment.trackingNumber}
                </span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-brand"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        shipment.trackingNumber,
                      );
                      setCopyState("Tracking number copied.");
                    } catch {
                      setCopyState(
                        "Copy unavailable. Select the tracking number and copy it manually.",
                      );
                    }
                  }}
                >
                  <Copy size={14} />
                  Copy number
                </button>
              </dd>
            </div>
            <div>
              <dt className="text-secondary">Shipped at</dt>
              <dd>{new Date(shipment.shippedAt).toLocaleString("en-US")}</dd>
            </div>
          </dl>
          <p role="status" className="text-xs text-secondary">
            {copyState}
          </p>
          {tracking ? (
            <a
              href={tracking}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-brand"
            >
              Track on the carrier website
              <ExternalLink size={15} />
            </a>
          ) : homepage ? (
            <div>
              <p className="text-xs text-secondary mb-2">
                Copy your tracking number and enter it on the carrier website.
              </p>
              <a
                href={homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-brand"
              >
                Open carrier website for manual tracking
                <ExternalLink size={15} />
              </a>
            </div>
          ) : (
            <p className="text-xs text-secondary">
              An official tracking link is not available. Contact support if you
              need assistance.
            </p>
          )}
          <p className="text-xs text-secondary">
            Shipping details are recorded by our team. Shipment does not confirm
            delivery. The carrier website provides any available transit
            updates.
          </p>
        </>
      ) : (
        <p className="text-sm text-secondary">
          We will notify you by email after your replacement has been
          dispatched.
        </p>
      )}
    </section>
  );
}
