import { forwardableAuCoursePath } from "@/lib/au-enrolment/academy-catalogue-path";
import { hostedApiHeaders, trustedCheckoutHostFrom } from "@/lib/au-enrolment/academy-course-list";

export const runtime = "nodejs";

const HELD = {
  success: false,
  error: {
    code: "AU_ENROLMENT_NOT_ACTIVATED",
    message: "This Academy Australia enrolment is held and cannot be submitted.",
  },
};

function held() {
  return Response.json(HELD, { status: 403, headers: { "cache-control": "no-store" } });
}

function enrolmentConfig() {
  const url = (process.env.AU_ENROLMENT_API_URL || "").trim().replace(/\/$/, "");
  const key = (process.env.AU_ENROLMENT_API_KEY || "").trim();
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    host = "";
  }
  const configured = process.env.AU_ENROLMENT_ENABLED === "true" && (
    host === "api.studentpay.com.au" || host.endsWith(".vercel.app") || host === "127.0.0.1" || host === "localhost"
  ) && key.length > 0;
  return { configured, url, key };
}

function unavailable() {
  return Response.json(
    {
      ok: false,
      activated: false,
      message: "The Australian enrolment service is not configured, so no plan was created.",
    },
    { status: 409, headers: { "cache-control": "no-store" } },
  );
}

function checkoutHost(request: Request) {
  return trustedCheckoutHostFrom(request.headers);
}

function enrolmentBody(body: Record<string, unknown>, coursePath: string) {
  const forwarded: Record<string, unknown> = { coursePath };
  for (const [key, value] of Object.entries(body)) {
    if (key === "host" || key === "checkoutHost" || key === "provider" || key === "providerCode" || key === "coursePath") continue;
    forwarded[key] = value;
  }
  return forwarded;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const enrolmentId = requestUrl.searchParams.get("id") || "";
  if (enrolmentId) {
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(enrolmentId)) return held();
    const host = checkoutHost(request);
    const config = enrolmentConfig();
    if (!config.configured || !host) return unavailable();
    const recovery = request.headers.get("x-enrolment-recovery") || "";
    try {
      const response = await fetch(
        `${config.url}/api/au/enrolments?id=${encodeURIComponent(enrolmentId)}`,
        {
          headers: hostedApiHeaders(config.key, host, recovery ? { "x-enrolment-recovery": recovery } : {}),
          cache: "no-store",
        },
      );
      const body = await response.json();
      return Response.json(body, { status: response.status, headers: { "cache-control": "no-store" } });
    } catch {
      return Response.json(
        { ok: false, message: "The enrolment could not be read. Nothing further was submitted." },
        { status: 503, headers: { "cache-control": "no-store" } },
      );
    }
  }
  const course = requestUrl.searchParams.get("course") || "";
  const review = requestUrl.searchParams.get("review") === "oli" ? "&review=oli" : "";
  if (!/^[a-z0-9-]{3,80}$/.test(course) || course.includes("--")) return held();
  const host = checkoutHost(request);
  const config = enrolmentConfig();
  if (!config.configured || !host) return unavailable();
  try {
    const response = await fetch(
      `${config.url}/api/au/provider-checkout?course=${encodeURIComponent(course)}${review}`,
      {
        headers: hostedApiHeaders(config.key, host),
        cache: "no-store",
      },
    );
    const body = await response.json();
    return Response.json(body, { status: response.status, headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json(
      { ok: false, message: "The course price could not be confirmed. Nothing was submitted." },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return held();
  }
  const path = forwardableAuCoursePath(String(body.coursePath || ""));
  if (!path) return held();
  const host = checkoutHost(request);
  const config = enrolmentConfig();
  if (!config.configured || !host) return unavailable();
  const idempotency = request.headers.get("idempotency-key") || "";
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(idempotency)) {
    return Response.json(
      { ok: false, activated: false, message: "Invalid enrolment request." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  try {
    const response = await fetch(`${config.url}/api/au/enrolments`, {
      method: "POST",
      headers: {
        ...hostedApiHeaders(config.key, host, {
          "content-type": "application/json",
          "idempotency-key": idempotency,
          "x-original-forwarded-for": request.headers.get("x-forwarded-for") || "",
          "x-original-user-agent": request.headers.get("user-agent") || "",
        }),
        ...(request.headers.get("x-enrolment-recovery")
          ? { "x-enrolment-recovery": request.headers.get("x-enrolment-recovery") || "" }
          : {}),
      },
      body: JSON.stringify(enrolmentBody(body, path)),
      cache: "no-store",
    });
    const payload = await response.json();
    return Response.json(payload, { status: response.status, headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json(
      {
        ok: false,
        activated: false,
        retryable: true,
        message: "Enrolment could not be confirmed. No plan was created. You can try again.",
      },
      { status: 409, headers: { "cache-control": "no-store" } },
    );
  }
}
