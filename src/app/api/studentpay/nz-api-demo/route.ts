import { randomUUID } from "node:crypto";
import {
  canonicalCreate,
  extractCheckoutToken,
  extractSetupUrl,
} from "@/lib/nz-enrolment/canonical";
import { validateStudentDetails, sanitiseStudent } from "@/lib/nz-enrolment/validation";
import {
  nzApiDemoApiBaseUrl,
  nzApiDemoApiKey,
  nzApiDemoProviderCode,
  nzApiDemoSubmissionsEnabled,
} from "@/lib/nz-api-demo/access";
import {
  NZ_API_DEMO_COURSE_CODE,
  NZ_API_DEMO_COURSE_NAME,
  NZ_API_DEMO_COURSE_SLUG,
  NZ_API_DEMO_ENROL_PATH,
  NZ_API_DEMO_INSTALMENT_COUNT,
  NZ_API_DEMO_PRICE_CENTS,
  NZ_API_DEMO_UPFRONT_CENTS,
  nzApiDemoAmountsMeetProcessorMinimums,
  nzApiDemoFirstPaymentDateError,
} from "@/lib/nz-api-demo/course";
import { writeNzApiDemoSession } from "@/lib/nz-api-demo/session";
import { centsToApiAmount } from "@/lib/nz-enrolment/plan-math";
import { publicCardPayment, hostedStripePublishableKeyIsSafe } from "@/lib/nz-enrolment/pay-in-full";
import { sameOriginOrConfigured } from "@/lib/nz-enrolment/validation";
import { loadNzApiDemoAgreement } from "@/lib/nz-api-demo/agreement";

export const runtime = "nodejs";

type CreateBody = {
  paymentOption?: string;
  firstPaymentDate?: string;
  student?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    mobile?: string;
    dateOfBirth?: string;
    addressLine1?: string;
    suburb?: string;
    city?: string;
    region?: string;
    postcode?: string;
  };
};

function closed() {
  return Response.json(
    {
      success: false,
      error: {
        code: "NZ_API_DEMO_SUBMISSIONS_CLOSED",
        message:
          "This New Zealand demonstration is not open for enrolment submission.",
      },
    },
    { status: 403 },
  );
}

export async function POST(request: Request) {
  if (!sameOriginOrConfigured(request)) {
    return Response.json(
      {
        success: false,
        error: { code: "INVALID_ORIGIN", message: "Invalid request origin." },
      },
      { status: 403 },
    );
  }
  if (!nzApiDemoSubmissionsEnabled()) {
    return closed();
  }
  if (!nzApiDemoAmountsMeetProcessorMinimums()) {
    return Response.json(
      {
        success: false,
        error: {
          code: "DEMO_AMOUNT_BELOW_MINIMUM",
          message: "The demonstration amounts do not meet the existing payment minimums.",
        },
      },
      { status: 500 },
    );
  }

  const apiBaseUrl = nzApiDemoApiBaseUrl();
  const apiKey = nzApiDemoApiKey();
  const providerCode = nzApiDemoProviderCode();
  if (!apiBaseUrl || !apiKey) {
    return Response.json(
      {
        success: false,
        error: {
          code: "NZ_API_DEMO_NOT_CONFIGURED",
          message: "The New Zealand enrolment API is not configured for this demonstration.",
        },
      },
      { status: 503 },
    );
  }

  let body: CreateBody;
  try {
    body = (await request.json()) as CreateBody;
  } catch {
    return Response.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid JSON." },
      },
      { status: 400 },
    );
  }
  const paymentOption =
    body.paymentOption === "pay_in_full" ? "pay_in_full" : "payment_plan";
  const student = {
    firstName: body.student?.firstName || "",
    lastName: body.student?.lastName || "",
    email: body.student?.email || "",
    mobile: body.student?.mobile || "",
    dateOfBirth: body.student?.dateOfBirth || "",
    streetAddress: body.student?.addressLine1 || "",
    suburb: body.student?.suburb || "",
    city: body.student?.city || body.student?.suburb || "",
    region: body.student?.region || "",
    postcode: body.student?.postcode || "",
    country: "New Zealand",
  };
  const fieldErrors = validateStudentDetails(student);
  if (Object.keys(fieldErrors).length > 0) {
    return Response.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: Object.values(fieldErrors)[0],
          fields: fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  const firstPaymentDate = body.firstPaymentDate?.trim() || "";
  if (paymentOption === "payment_plan") {
    const dateError = nzApiDemoFirstPaymentDateError(firstPaymentDate);
    if (dateError) {
      return Response.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: dateError },
        },
        { status: 400 },
      );
    }
  }

  const origin = new URL(request.url).origin;
  const providerOrderId = `ACADEMY-NZ-API-${randomUUID()}`;
  const cleanStudent = sanitiseStudent(student);
  const shared = {
    provider: {
      provider_code: providerCode,
      provider_order_id: providerOrderId,
      provider_name: "Academy Australia",
      success_url: `${origin}${NZ_API_DEMO_ENROL_PATH}`,
      cancel_url: `${origin}${NZ_API_DEMO_ENROL_PATH}`,
    },
    student: {
      first_name: cleanStudent.firstName,
      last_name: cleanStudent.lastName,
      email: cleanStudent.email,
      mobile: cleanStudent.mobile,
      date_of_birth: cleanStudent.dateOfBirth,
      address: {
        street_address: cleanStudent.streetAddress,
        suburb: cleanStudent.suburb,
        city: cleanStudent.city,
        state: cleanStudent.region,
        postcode: cleanStudent.postcode,
        country: "New Zealand",
      },
    },
    course: {
      course_code: NZ_API_DEMO_COURSE_CODE,
      course_name: NZ_API_DEMO_COURSE_NAME,
      slug: NZ_API_DEMO_COURSE_SLUG,
    },
  };

  const payload =
    paymentOption === "pay_in_full"
      ? {
          payment_option: "pay_in_full" as const,
          ...shared,
        }
      : {
          ...shared,
          pricing: {
            course_price: centsToApiAmount(NZ_API_DEMO_PRICE_CENTS),
            upfront_payment: centsToApiAmount(NZ_API_DEMO_UPFRONT_CENTS),
            amount_to_finance: centsToApiAmount(NZ_API_DEMO_PRICE_CENTS),
          },
          plan: {
            payment_type: "interest_free_payment_plan" as const,
            payment_frequency: "Weekly" as const,
            number_of_instalments: NZ_API_DEMO_INSTALMENT_COUNT,
            instalment_amount: centsToApiAmount(250),
            first_payment_date: firstPaymentDate,
            regular_instalment_amount: centsToApiAmount(250),
          },
        };

  const upstream = await canonicalCreate({
    apiBaseUrl,
    apiKey,
    payload,
    idempotencyKey: providerOrderId,
  });

  if (!upstream.body.success) {
    return Response.json(
      {
        success: false,
        error: {
          code: upstream.body.error?.code || "UPSTREAM_ERROR",
          message:
            upstream.body.error?.message ||
            "StudentPay could not start this enrolment.",
        },
      },
      { status: upstream.httpStatus || 502 },
    );
  }

  const checkoutId =
    upstream.body.checkout?.checkout_id || upstream.body.checkout?.id || "";
  const checkoutToken = extractCheckoutToken(upstream.body);
  const setupUrl = extractSetupUrl(upstream.body);

  if (paymentOption === "pay_in_full") {
    const publishableKey = upstream.body.card_payment?.publishable_key || null;
    if (!hostedStripePublishableKeyIsSafe(publishableKey)) {
      return Response.json(
        {
          success: false,
          error: {
            code: "STRIPE_KEY_REFUSED",
            message: "The card payment key does not match this environment.",
          },
        },
        { status: 503 },
      );
    }
  }

  const agreement = await loadNzApiDemoAgreement();
  try {
    await writeNzApiDemoSession({
      providerOrderId,
      checkoutId,
      checkoutToken,
      opportunityId: upstream.body.records?.opportunity_id || "",
      ddaId: upstream.body.direct_debit?.dda_id || upstream.body.records?.dda_id || "",
      paymentOption,
      firstPaymentDate,
      studentFirstName: cleanStudent.firstName,
      agreementVersion: agreement?.version || "",
      agreementKey: agreement?.key || "",
      agreementHash: agreement?.content_hash || "",
    });
  } catch {
    return Response.json(
      {
        success: false,
        error: {
          code: "SESSION_NOT_CONFIGURED",
          message: "The enrolment session is not configured.",
        },
      },
      { status: 503 },
    );
  }

  return Response.json({
    success: true,
    payment_option: paymentOption,
    checkout_id: checkoutId,
    setup_url: paymentOption === "payment_plan" ? setupUrl : null,
    card_payment:
      paymentOption === "pay_in_full"
        ? publicCardPayment(upstream.body.card_payment)
        : null,
  });
}
