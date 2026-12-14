import { timingSafeEqual } from "node:crypto";

import { hostedApiHeaders } from "@/lib/au-enrolment/academy-course-list";
import { payNowStaffHostAllowed, payNowStaffReference } from "@/lib/au-enrolment/pay-now-staff";

export const runtime = "nodejs";

function requestHosts(request: Request) {
  return [request.headers.get("host") || "", request.headers.get("x-forwarded-host") || ""].join(",");
}

function bypassPresented(request: Request) {
  const expected = (process.env.VERCEL_AUTOMATION_BYPASS_SECRET || "").trim();
  const presented = (request.headers.get("x-vercel-protection-bypass") || "").trim();
  if (!expected || presented.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(presented), Buffer.from(expected));
}

function hidden(gate: string) {
  return Response.json({ ok: false, gate }, { status: 404, headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  if (!payNowStaffHostAllowed(requestHosts(request)) && !bypassPresented(request)) {
    return Response.json({
      ok: false,
      gate: "host",
      host: request.headers.get("host") || "",
      forwarded: request.headers.get("x-forwarded-host") || "",
    }, { status: 404, headers: { "cache-control": "no-store" } });
  }
  const url = (process.env.AU_ENROLMENT_API_URL || "").trim().replace(/\/$/, "");
  const key = (process.env.AU_ENROLMENT_API_KEY || "").trim();
  if (!url || !key) return hidden("config");
  let reference = "";
  try {
    const body = await request.json();
    reference = payNowStaffReference(String(body?.reference || "")) || "";
  } catch {
    reference = "";
  }
  if (!reference) return hidden("reference");
  const response = await fetch(`${url}/api/au/pay-now-reconcile`, {
    method: "POST",
    headers: hostedApiHeaders(key, "enrol.academyaustralia.com", { "content-type": "application/json" }),
    body: JSON.stringify({ reference }),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  return Response.json({
    status: response.status,
    ok: payload.ok === true,
    charged: payload.charged === true,
    reason: payload.reason || null,
    message: payload.message || null,
    payment_id: payload.payment_id || null,
    opportunity_id: payload.opportunity_id || payload.salesforce?.opportunity_id || null,
    agreement_id: payload.agreement_id || payload.salesforce?.agreement_id || null,
  }, { status: response.status, headers: { "cache-control": "no-store" } });
}
