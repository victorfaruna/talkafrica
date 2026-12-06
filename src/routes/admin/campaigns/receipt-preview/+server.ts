import type { RequestHandler } from "./$types";
import { requireSuperAdmin } from "$lib/server/admin-auth";
import { renderDonationReceipt } from "$lib/server/email/donation-receipt";
import { CAMPAIGN_SLUG } from "$lib/campaign";

// A server route must check access itself; page layouts do not protect endpoints.
export const GET: RequestHandler = ({ locals }) => {
  requireSuperAdmin(locals);
  const receipt = renderDonationReceipt(
    {
      status: "success",
      amount: 100000,
      currency: "NGN",
      donorName: null,
      isAnonymous: true,
      reference: "PREVIEW-0001",
      paidAt: new Date("2026-12-06T12:00:00Z"),
      channel: "card",
      campaignTitle: "Equip The Story Tellers",
      campaignSlug: CAMPAIGN_SLUG,
    },
    true,
  );
  return new Response(receipt.html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'",
    },
  });
};
