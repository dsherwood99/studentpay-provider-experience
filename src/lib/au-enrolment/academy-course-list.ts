import { headers } from "next/headers";
import type { CatalogueCourseView } from "@/types/catalogue";
import { toAcademyCatalogueView } from "@/lib/au-enrolment/academy-catalogue-path";

export type HostedCourseList =
  | { status: "unavailable" }
  | { status: "closed" }
  | {
      status: "ready";
      providerCode: string;
      providerName: string;
      listingPath: string;
      categoryColour: string;
      courses: CatalogueCourseView[];
    };

export function hostedApiHeaders(key: string, host: string, extra: Record<string, string> = {}) {
  const headers: Record<string, string> = {
    authorization: `Bearer ${key}`,
    accept: "application/json",
    "x-studentpay-checkout-host": host,
    ...extra,
  };
  const bypass = (process.env.AU_ENROLMENT_PROTECTION_BYPASS || "").trim();
  if (bypass) headers["x-vercel-protection-bypass"] = bypass;
  return headers;
}

function enrolmentApi() {
  const url = (process.env.AU_ENROLMENT_API_URL || "").trim().replace(/\/$/, "");
  const key = (process.env.AU_ENROLMENT_API_KEY || "").trim();
  let host = "";

  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    host = "";
  }

  const apiHostAllowed = host === "api.studentpay.com.au" || host.endsWith(".vercel.app") || host === "127.0.0.1" || host === "localhost";
  if (process.env.AU_ENROLMENT_ENABLED !== "true" || !key || !apiHostAllowed) {
    return null;
  }

  return { url, key };
}

function normaliseConnectedHost(value: string) {
  return value.trim().toLowerCase().replace(/:\d+$/, "");
}

/**
 * The provider follows the hostname that reached this deployment.
 * A caller-supplied forwarding header, checkout header, or query
 * provider is not used.
 */
export function trustedCheckoutHostFrom(headerList: { get(name: string): string | null }) {
  const forwarded = headerList.get("x-forwarded-host") || "";
  const platformHost = forwarded
    .split(",")
    .map((part) => normaliseConnectedHost(part))
    .filter(Boolean)
    .at(-1) || "";
  if (platformHost) return platformHost;
  return normaliseConnectedHost(headerList.get("host") || "");
}

export async function checkoutRequestHost() {
  return trustedCheckoutHostFrom(await headers());
}

function hostedSegment(providerCode: string) {
  if (providerCode === "OLI") return "oli-au";
  return providerCode.toLowerCase().replace(/_/g, "-");
}

function viewFor(providerCode: string, course: Parameters<typeof toAcademyCatalogueView>[0]) {
  const slug = String(course.slug || "");
  if (!/^[a-z0-9-]{3,80}$/.test(slug) || slug.includes("--")) return null;
  const checkoutPath = String(course.checkoutPath || "");
  const segment = hostedSegment(providerCode);
  const expected = providerCode === "ACADEMYAU"
    ? `/enrol/academy-australia-au/${slug}`
    : `/enrol/${segment}/${slug}`;
  const alternate = providerCode === "ACADEMYAU" ? "" : `/checkout/${segment}/${slug}`;
  const ready = course.checkoutReady !== false;
  const pathMatches = checkoutPath === expected || checkoutPath === alternate;
  if (ready && !pathMatches) return null;
  if (!ready && checkoutPath !== "" && !pathMatches) return null;
  const view = toAcademyCatalogueView({
    ...course,
    checkoutPath: `/enrol/academy-australia-au/${slug}`,
    checkoutReady: ready,
  });
  if (!view) return null;
  return {
    ...view,
    providerCode,
    checkoutPath: ready ? checkoutPath : "",
    checkoutReady: ready,
  };
}

export async function listHostedAuCourses(options: { reviewProvider?: "OLI" } = {}): Promise<HostedCourseList> {
  const api = enrolmentApi();
  const host = await checkoutRequestHost();
  const review = options.reviewProvider === "OLI" ? "?review=oli" : "";

  if (!api || !host) {
    return { status: "unavailable" };
  }

  try {
    const response = await fetch(
      `${api.url}/api/au/provider-checkout${review}`,
      {
        headers: hostedApiHeaders(api.key, host),
        cache: "no-store",
      },
    );
    const body = await response.json();

    if (response.status === 404 && body?.reason === "hostname_not_verified") {
      return { status: "closed" };
    }

    if (!response.ok || !Array.isArray(body?.courses) || !body?.provider?.code) {
      return { status: "unavailable" };
    }

    const providerCode = String(body.provider.code);
    const courses = body.courses
      .map((course: Parameters<typeof toAcademyCatalogueView>[0]) => viewFor(providerCode, course))
      .filter((course: CatalogueCourseView | null): course is CatalogueCourseView => course !== null);

    return {
      status: "ready",
      providerCode,
      providerName: String(body.provider.name || providerCode),
      listingPath: String(body.provider.listingPath || "/courses"),
      categoryColour: String(body.provider.colours?.primary || body.provider.colours?.accent || ""),
      courses,
    };
  } catch {
    return { status: "unavailable" };
  }
}
