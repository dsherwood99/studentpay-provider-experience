import { hostedApiHeaders } from "@/lib/au-enrolment/academy-course-list";
import { payNowStaffContact, payNowStaffHostAllowed, payNowStaffReference } from "@/lib/au-enrolment/pay-now-staff";

export const runtime = "nodejs";

function requestHosts(request: Request) {
  return [request.headers.get("x-forwarded-host") || "", request.headers.get("host") || ""].join(",");
}

function hidden(gate: string) {
  return Response.json({ ok: false, gate }, { status: 404, headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  if (!payNowStaffHostAllowed(requestHosts(request))) return hidden("host");
  const url = (process.env.AU_ENROLMENT_API_URL || "").trim().replace(/\/$/, "");
  const key = (process.env.AU_ENROLMENT_API_KEY || "").trim();
  if (!url || !key) return hidden("config");
  let reference = "";
  let contactId = "";
  try {
    const body = await request.json();
    reference = payNowStaffReference(String(body?.reference || "")) || "";
    if (body?.contactId) contactId = payNowStaffContact(String(body.contactId)) || "";
    if (body?.contactId && !contactId) return hidden("contact");
  } catch {
    reference = "";
  }
  if (!reference) return hidden("reference");
  const response = await fetch(`${url}/api/au/pay-now-reconcile`, {
    method: "POST",
    headers: hostedApiHeaders(key, "enrol.academyaustralia.com", { "content-type": "application/json" }),
    body: JSON.stringify(contactId ? { reference, contactId } : { reference }),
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
