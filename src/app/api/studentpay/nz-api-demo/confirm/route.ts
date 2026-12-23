import { canonicalConfirm, canonicalGet } from "@/lib/nz-enrolment/canonical";
import {
  nzApiDemoApiBaseUrl,
  nzApiDemoApiKey,
  nzApiDemoProviderCode,
  nzApiDemoSubmissionsEnabled,
} from "@/lib/nz-api-demo/access";
import { readNzApiDemoSession } from "@/lib/nz-api-demo/session";
import { sameOriginOrConfigured } from "@/lib/nz-enrolment/validation";

export const runtime = "nodejs";

type ConfirmBody = {
  paymentPlanAccepted?: boolean;
  informationConfirmed?: boolean;
  privacyConsentAccepted?: boolean;
  providerStudentAgreementAccepted?: boolean;
};

export async function POST(request: Request) {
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
  if (!session?.checkoutId || !session.checkoutToken) {
    return Response.json(
      { success: false, error: { code: "SESSION_EXPIRED", message: "Start the enrolment again." } },
      { status: 404 },
    );
  }

  const body = (await request.json()) as ConfirmBody;
  if (
    body.informationConfirmed !== true ||
    body.privacyConsentAccepted !== true ||
    body.providerStudentAgreementAccepted !== true ||
    (session.paymentOption === "payment_plan" && body.paymentPlanAccepted !== true)
  ) {
    return Response.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Accept the agreements and confirm the student details before submitting.",
        },
      },
      { status: 400 },
    );
  }

  const apiBaseUrl = nzApiDemoApiBaseUrl();
  const apiKey = nzApiDemoApiKey();
  let ddaId = session.ddaId;
  let opportunityId = session.opportunityId;

  if (session.paymentOption === "payment_plan") {
    const status = await canonicalGet({
      apiBaseUrl,
      apiKey,
      checkoutId: session.checkoutId,
    });
    if (status.body.direct_debit?.setup_complete !== true) {
      return Response.json(
        {
          success: false,
          error: {
            code: "DIRECT_DEBIT_INCOMPLETE",
            message: "Finish bank authorisation before confirming.",
          },
        },
        { status: 409 },
      );
    }
    ddaId = status.body.direct_debit?.dda_id || status.body.records?.dda_id || ddaId;
    opportunityId = status.body.records?.opportunity_id || opportunityId;
  }

  const payload =
    session.paymentOption === "pay_in_full"
      ? {
          payment_option: "pay_in_full" as const,
          provider: {
            provider_code: nzApiDemoProviderCode(),
            provider_order_id: session.providerOrderId,
          },
          checkout: {
            checkout_id: session.checkoutId,
            ...(opportunityId ? { opportunity_id: opportunityId } : {}),
          },
          declarations: {
            information_confirmed: true,
            privacy_consent_accepted: true,
            provider_student_agreement_accepted: true,
            ...(session.agreementVersion
              ? {
                  agreements: {
                    provider_student: {
                      version: session.agreementVersion,
                      key: session.agreementKey,
                      content_hash: session.agreementHash,
                    },
                  },
                }
              : {}),
          },
        }
      : {
          provider: {
            provider_code: nzApiDemoProviderCode(),
            provider_order_id: session.providerOrderId,
          },
          checkout: {
            checkout_id: session.checkoutId,
            checkout_token: session.checkoutToken,
            opportunity_id: opportunityId,
            dda_id: ddaId,
          },
          payment: {
            payment_method: "studentpay_payment_plan",
            first_payment_date: session.firstPaymentDate,
            deposit_confirmed: true,
          },
          declarations: {
            payment_plan_accepted: true,
            information_confirmed: true,
            privacy_consent_accepted: true,
            provider_student_agreement_accepted: true,
            ...(session.agreementVersion
              ? {
                  agreements: {
                    provider_student: {
                      version: session.agreementVersion,
                      key: session.agreementKey,
                      content_hash: session.agreementHash,
                    },
                  },
                }
              : {}),
          },
        };

  const upstream = await canonicalConfirm({
    apiBaseUrl,
    apiKey,
    checkoutId: session.checkoutId,
    userAgent: request.headers.get("user-agent") || undefined,
    payload,
  });

  if (!upstream.body.success) {
    return Response.json(
      {
        success: false,
        error: {
          code: upstream.body.error?.code || "UPSTREAM_ERROR",
          message: upstream.body.error?.message || "Enrolment could not be confirmed.",
        },
      },
      { status: upstream.httpStatus || 502 },
    );
  }

  return Response.json({
    success: true,
    checkout_status: upstream.body.checkout?.status || "confirmed",
    already_confirmed: Boolean(
      (upstream.body as { already_confirmed?: boolean }).already_confirmed,
    ),
  });
}
