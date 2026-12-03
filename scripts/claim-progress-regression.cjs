/* eslint-disable @typescript-eslint/no-require-imports -- Local browser regression runner. */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const path = require("node:path");
const base = process.env.VERIFICATION_BASE || "http://127.0.0.1:3035";
const target = new URL(base);
if (
  !["127.0.0.1", "localhost"].includes(target.hostname) ||
  target.protocol !== "http:"
)
  throw Error("Use a local verification server.");
const ref = "KOI-R4PG-12345678";
const shippedAt = "2026-01-02T12:00:00.000Z",
  fulfillmentCompletedAt = "2026-01-03T13:00:00.000Z",
  caseClosedAt = "2026-01-08T15:00:00.000Z";
const replacement = {
  fulfillmentStatus: "shipped",
  items: [{ name: "R4 replacement", quantity: 3 }],
  shipment: {
    carrierCode: "test",
    carrierName: "Test carrier",
    trackingNumber: "000R4/+?",
    shippedAt,
    trackingUrl: "https://carrier.example/track?n=000R4%2F%2B%3F",
    trackingHomepageUrl: null,
  },
};
function claim(mode) {
  const baseClaim = {
    id: "r4-fixture",
    claimNumber: ref,
    caseRef: ref,
    campaignId: "r4",
    campaignSlug: "r4",
    campaignTitle: "R4 campaign",
    consumerName: "Test Consumer",
    consumerEmail: "r4@example.invalid",
    consumerPhone: "",
    productName: "R4 product",
    remedyId: "replacement",
    remedyType: "replacement",
    remedyTitle: "Replacement",
    status: "remedy_issued",
    evidenceCount: 0,
    submittedAt: "2025-12-01T00:00:00Z",
    updatedAt: "2026-01-20T00:00:00Z",
    resolutionDate: fulfillmentCompletedAt,
    fulfillmentCompletedAt,
    replacement,
  };
  if (mode === "closed")
    return { ...baseClaim, status: "resolved", caseClosedAt };
  if (mode === "no-closure-event") return { ...baseClaim, status: "resolved" };
  if (mode === "refund")
    return {
      ...baseClaim,
      remedyId: "refund",
      remedyType: "refund",
      remedyTitle: "Refund",
      refundAmount: 12.34,
      replacement: null,
    };
  if (mode === "legacy")
    return {
      ...baseClaim,
      replacement: {
        fulfillmentStatus: "legacy_review",
        items: [],
        shipment: null,
      },
    };
  if (mode === "neutral-closure")
    return {
      ...baseClaim,
      status: "closed",
      caseClosedAt,
      fulfillmentCompletedAt: undefined,
      replacement: null,
    };
  return baseClaim;
}
async function main() {
  let server;
  if (!process.env.VERIFICATION_BASE) {
    server = spawn(
      process.execPath,
      [
        path.resolve("node_modules/next/dist/bin/next"),
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        "3035",
      ],
      { stdio: "ignore", windowsHide: true },
    );
    server.on("error", () => {});
  }
  let browser;
  try {
    if (server) {
      let ready = false;
      for (let i = 0; i < 120; i++) {
        if (server.exitCode !== null)
          throw Error("Owned verification server could not start");
        try {
          ready = (
            await fetch(base + "/claims", { signal: AbortSignal.timeout(1000) })
          ).ok;
        } catch {}
        if (ready) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      if (!ready) throw Error("Verification server not ready");
    }
    browser = await chromium.launch({ headless: true });
    const ctx = await browser.newContext();
    const user = {
      id: "r4-user",
      email: "r4@example.invalid",
      name: "Test Consumer",
      token: "r4-session",
      claimsAccessVerified: true,
      expiresAt: "2099-01-01T00:00:00Z",
    };
    await ctx.addInitScript(
      (user) => localStorage.setItem("koi_auth_user", JSON.stringify(user)),
      user,
    );
    let mode = "open",
      writes = 0;
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const runtime = [];
    page.on("pageerror", (e) => runtime.push(e.message));
    await ctx.route("**/*", async (route) => {
      const request = route.request(),
        url = new URL(request.url());
      if (url.origin === base) return route.continue();
      const headers = {
        "access-control-allow-origin": base,
        "access-control-allow-methods": "*",
        "access-control-allow-headers": "*",
      };
      if (request.method() === "OPTIONS")
        return route.fulfill({ status: 204, headers });
      if (request.method() !== "GET") {
        writes++;
        return route.fulfill({
          status: 403,
          headers,
          body: "No business writes allowed",
        });
      }
      let data;
      if (url.pathname.endsWith("/me"))
        data = {
          user: {
            consumerUserId: user.id,
            email: user.email,
            displayName: user.name,
            claimsAccessVerified: true,
          },
        };
      else if (url.pathname.endsWith("/consumer-auth/claims"))
        data = { claims: [claim(mode)] };
      else if (url.pathname.endsWith("/consumer-auth/claims/" + ref))
        data = { claim: claim(mode) };
      else
        return route.fulfill({
          status: 404,
          headers,
          body: "Blocked external request",
        });
      return route.fulfill({
        status: 200,
        headers,
        contentType: "application/json",
        body: JSON.stringify(data),
      });
    });
    let scenarios = 0;
    for (mode of [
      "open",
      "closed",
      "no-closure-event",
      "refund",
      "legacy",
      "neutral-closure",
    ]) {
      for (const pathname of [
        "/claims",
        "/dashboard/claims",
        "/claims/" + ref,
        "/dashboard/claims/" + ref,
      ]) {
        await page.goto(base + pathname + "?lang=en");
        await page.getByText(ref, { exact: true }).first().waitFor();
        await page.locator("time").first().waitFor();
        const dates = await page.locator("time").evaluateAll((nodes) =>
          nodes.map((node) => ({
            at: node.getAttribute("datetime"),
            text: node.parentElement.textContent,
          })),
        );
        if (["open", "closed", "no-closure-event"].includes(mode))
          assert.ok(
            dates.some(
              (d) =>
                d.at === shippedAt && d.text.includes("Replacement shipped"),
            ),
            JSON.stringify({ mode, pathname, dates }),
          );
        if (["closed", "neutral-closure"].includes(mode))
          assert.ok(
            dates.some(
              (d) => d.at === caseClosedAt && d.text.includes("Case closed"),
            ),
          );
        else assert.ok(!dates.some((d) => d.text.includes("Case closed")));
        if (mode === "refund")
          assert.ok(
            dates.some(
              (d) =>
                d.at === fulfillmentCompletedAt &&
                d.text.includes("Refund completed"),
            ),
          );
        if (mode === "legacy")
          assert.ok(
            dates.some(
              (d) =>
                d.at === fulfillmentCompletedAt &&
                d.text.includes("Replacement fulfillment completed"),
            ),
          );
        if (mode === "open") {
          assert.equal(
            await page.getByText("Resolved", { exact: true }).count(),
            0,
          );
          assert.equal(await page.getByText(/Resolved:/).count(), 0);
        }
        if (pathname.includes(ref) && mode === "open")
          assert.equal(
            await page
              .getByRole("link", { name: "Track on the carrier website" })
              .getAttribute("href"),
            replacement.shipment.trackingUrl,
          );
        scenarios++;
      }
    }
    assert.equal(writes, 0);
    assert.deepEqual(runtime, []);
    await ctx.close();
    const guest = await browser.newContext();
    const stored = claim("closed");
    await guest.addInitScript(
      ({ ref, stored }) =>
        sessionStorage.setItem(
          "koi_guest_claim_access",
          JSON.stringify([
            {
              claimNumber: ref,
              reference: ref,
              savedAt: "2026-01-01T00:00:00Z",
              payload: {
                claim: stored,
                campaignTitle: "R4 campaign",
                productName: "R4 product",
                remedyTitle: "Replacement",
                remedyType: "replacement",
              },
            },
          ]),
        ),
      { ref, stored },
    );
    const guestPage = await guest.newPage();
    await guest.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin === base) return route.continue();
      const headers = {
        "access-control-allow-origin": base,
        "access-control-allow-methods": "*",
        "access-control-allow-headers": "*",
      };
      if (route.request().method() === "OPTIONS")
        return route.fulfill({ status: 204, headers });
      if (url.pathname.endsWith("/case-status-lookups"))
        return route.fulfill({
          status: 200,
          headers,
          contentType: "application/json",
          body: JSON.stringify({
            caseReference: ref,
            campaignTitle: "R4 campaign",
            publicStatus: "resolution_in_progress",
            publicStatusLabel: "Resolution in progress",
            requestedResolution: "Replacement",
            requestedResolutionCode: "replacement",
            approvedResolution: "Replacement",
            approvedResolutionCode: "replacement",
            consumerNextAction: "Wait for the shipment.",
            replacement,
            lastUpdatedAt: "2026-01-20T00:00:00Z",
          }),
        });
      return route.fulfill({
        status: 403,
        headers,
        body: "External requests blocked",
      });
    });
    for (const pathname of ["/claims"]) {
      await guestPage.goto(base + pathname + "?lang=en");
      await guestPage
        .getByText("Saved submission receipt · check current status", {
          exact: true,
        })
        .waitFor();
      assert.equal(await guestPage.locator("time").count(), 0);
      scenarios++;
    }
    await guestPage.goto(base + "/claims/" + ref + "?lang=en");
    await guestPage
      .getByText("Resolution in progress", { exact: true })
      .waitFor();
    await guestPage
      .getByRole("heading", { name: "Replacement shipped", exact: true })
      .waitFor();
    assert.equal(await guestPage.getByText(/Case closed:/).count(), 0);
    assert.equal(
      await guestPage.getByText("Resolved", { exact: true }).count(),
      0,
    );
    scenarios++;
    await guest.close();
    console.log(
      JSON.stringify({
        passed: true,
        scenarios,
        businessWrites: writes,
        coverage:
          "account list/detail, actual shipment vs closure, legacy refund/replacement, missing closure evidence and guest receipts",
      }),
    );
  } finally {
    if (browser) await browser.close();
    if (server) server.kill();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
