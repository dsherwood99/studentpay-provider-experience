import { cookies } from "next/headers";
import { jsonError } from "@/lib/nz-enrolment/errors";
import { sameOriginOrConfigured } from "@/lib/nz-enrolment/validation";
import {
  NZ_API_DEMO_ACCESS_COOKIE,
  nzApiDemoAccessCookieOptions,
  nzApiDemoAccessCookieValue,
  nzApiDemoAccessTokenMatches,
  nzApiDemoProductionReady,
} from "@/lib/nz-api-demo/access";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!sameOriginOrConfigured(request)) {
    return jsonError(403, "TENANT_MISMATCH", "Invalid request origin.");
  }
  if (!nzApiDemoProductionReady()) {
    return jsonError(404, "PROVIDER_NOT_FOUND");
  }

  let body: { accessCode?: string };
  try {
    body = (await request.json()) as { accessCode?: string };
  } catch {
    return jsonError(400, "VALIDATION_ERROR", "Invalid JSON.");
  }

  if (!nzApiDemoAccessTokenMatches(body.accessCode || "")) {
    return jsonError(403, "TENANT_MISMATCH", "This enrolment is restricted.");
  }

  const cookieValue = nzApiDemoAccessCookieValue();
  if (!cookieValue) {
    return jsonError(503, "NOT_CONFIGURED");
  }

  const store = await cookies();
  store.set(NZ_API_DEMO_ACCESS_COOKIE, cookieValue, nzApiDemoAccessCookieOptions());
  return Response.json({ success: true });
}
