import "server-only";
import type { Enquiry } from "@/lib/enquiry";

/**
 * The one place enquiries leave the site. Set ENQUIRY_WEBHOOK_URL to any endpoint that accepts
 * a JSON POST (Zapier, Make, n8n, a CRM, your own API). Returns false if nothing was delivered,
 * and the form then tells the visitor so.
 */
export async function deliver(enquiry: Enquiry): Promise<boolean> {
  const url = process.env.ENQUIRY_WEBHOOK_URL;
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...enquiry, receivedAt: new Date().toISOString() }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Enquiry webhook answered", res.status);
    return res.ok;
  } catch (error) {
    console.error("Enquiry webhook failed", error instanceof Error ? error.name : error);
    return false;
  }
}
