import { canonicalGet } from "@/lib/nz-enrolment/canonical";
import {
  nzApiDemoApiBaseUrl,
  nzApiDemoApiKey,
  nzApiDemoSubmissionsEnabled,
} from "@/lib/nz-api-demo/access";
import {
  readNzApiDemoSession,
  writeNzApiDemoSession,
} from "@/lib/nz-api-demo/session";
import { sameOriginOrConfigured } from "@/lib/nz-enrolment/validation";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!sameOriginOrConfigured(request)) {
    return Response.json(
      { success: false, error: { code: "INVALID_ORIGIN", message: "Invalid request origin." } },
      { status: 403 },
    );
  }
  if (!nzApiDemoSubmissionsEnabled()) {
    return Response.json(
      {
        success: false,
        error: {
          code: "NZ_API_DEMO_SUBMISSIONS_CLOSED",
          message: "This New Zealand demonstration is not open for enrolment submission.",
        },
      },
      { status: 403 },
    );
  }

  const session = await readNzApiDemoSession();
  if (!session?.checkoutId) {
    return Response.json(
      { success: false, error: { code: "SESSION_EXPIRED", message: "Start the enrolment again." } },
      { status: 404 },
    );
  }

  const upstream = await canonicalGet({
    apiBaseUrl: nzApiDemoApiBaseUrl(),
    apiKey: nzApiDemoApiKey(),
    checkoutId: session.checkoutId,
  });

  if (!upstream.body.success) {
    return Response.json(
      {
        success: false,
        error: {
          code: upstream.body.error?.code || "UPSTREAM_ERROR",
          message: upstream.body.error?.message || "Could not read the enrolment status.",
        },
      },
      { status: upstream.httpStatus || 502 },
    );
  }

  const ddaId =
    upstream.body.direct_debit?.dda_id ||
    upstream.body.records?.dda_id ||
    session.ddaId;
  if (ddaId && ddaId !== session.ddaId) {
    await writeNzApiDemoSession({ ...session, ddaId });
  }

  return Response.json({
    success: true,
    setup_complete: upstream.body.direct_debit?.setup_complete === true,
    checkout_status: upstream.body.checkout?.status || null,
    card_payment_status: upstream.body.card_payment?.stripe_status || null,
  });
}
