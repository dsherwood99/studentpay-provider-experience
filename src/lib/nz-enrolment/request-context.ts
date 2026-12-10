import { cookies } from "next/headers";
import { resolveAuthoritativeHostedCourseBySlug } from "./api-catalogue-overlay.ts";
import { getNzCourse } from "./courses.ts";
import { jsonError } from "./errors.ts";
import {
  ACADEMY_NZ_DEMO_TENANT,
  academyNzDemoConfigured,
  isNzEnrolmentProductAvailable,
  resolveNzApiBaseUrl,
} from "./environment.ts";
import { getTenantApiKey } from "./secrets.ts";
import {
  decodeNzCheckoutSession,
  encodeNzCheckoutSession,
  NZ_ENROLMENT_SESSION_COOKIE,
  NzSessionConfigError,
  nzSessionCookieOptions,
  sessionProviderMismatch,
} from "./session.ts";
import { getNzTenantBySlug } from "./tenants.ts";
import type { NzCheckoutSession, NzCourse, NzTenant } from "./types.ts";

export function assertNzHostedProductReady(
  providerSlug?: string,
): Response | null {
  const admitted =
    isNzEnrolmentProductAvailable() ||
    (academyNzDemoConfigured() && providerSlug === ACADEMY_NZ_DEMO_TENANT);
  if (!admitted) {
    return jsonError(404, "PROVIDER_NOT_FOUND");
  }
  const api = resolveNzApiBaseUrl();
  if (api.error || !api.url) {
    return jsonError(503, api.error || "NOT_CONFIGURED");
  }
  return null;
}

export function requireNzApiBaseUrl():
  | { url: string }
  | { error: Response } {
  if (!isNzEnrolmentProductAvailable() && !academyNzDemoConfigured()) {
    return { error: jsonError(404, "PROVIDER_NOT_FOUND") };
  }
  const api = resolveNzApiBaseUrl();
  if (api.error || !api.url) {
    return { error: jsonError(503, api.error || "NOT_CONFIGURED") };
  }
  return { url: api.url };
}

export async function readNzSession(): Promise<NzCheckoutSession | null> {
  const store = await cookies();
  try {
    return decodeNzCheckoutSession(store.get(NZ_ENROLMENT_SESSION_COOKIE)?.value);
  } catch (error) {
    if (error instanceof NzSessionConfigError) {
      return null;
    }
    throw error;
  }
}

export async function writeNzSession(session: NzCheckoutSession): Promise<void> {
  const store = await cookies();
  store.set(
    NZ_ENROLMENT_SESSION_COOKIE,
    encodeNzCheckoutSession(session),
    nzSessionCookieOptions(),
  );
}

export function resolveTenantContext(providerSlug: string): {
  tenant?: NzTenant;
  error?: Response;
} {
  const blocked = assertNzHostedProductReady(providerSlug);
  if (blocked) {
    return { error: blocked };
  }
  const tenant = getNzTenantBySlug(providerSlug);
  if (!tenant) {
    return { error: jsonError(404, "PROVIDER_NOT_FOUND") };
  }
  return { tenant };
}

export function resolveCourseContext(
  providerSlug: string,
  courseSlug: string,
): {
  tenant?: NzTenant;
  course?: NzCourse;
  error?: Response;
} {
  const tenantResult = resolveTenantContext(providerSlug);
  if (tenantResult.error || !tenantResult.tenant) {
    return tenantResult;
  }
  const course = getNzCourse(providerSlug, courseSlug);
  if (!course) {
    return { error: jsonError(404, "CHECKOUT_NOT_FOUND", "Course not found.") };
  }
  return { tenant: tenantResult.tenant, course };
}

export async function resolveAuthoritativeCourseContext(
  providerSlug: string,
  courseSlug: string,
): Promise<{
  tenant?: NzTenant;
  course?: NzCourse;
  error?: Response;
}> {
  const tenantResult = resolveTenantContext(providerSlug);
  if (tenantResult.error || !tenantResult.tenant) {
    return tenantResult;
  }
  const resolved = await resolveAuthoritativeHostedCourseBySlug(
    tenantResult.tenant,
    courseSlug,
  );
  if (resolved.status === "not_found") {
    return { error: jsonError(404, "CHECKOUT_NOT_FOUND", "Course not found.") };
  }
  if (resolved.status === "unavailable") {
    return { error: jsonError(503, "COURSE_CONFIGURATION_UNAVAILABLE") };
  }
  return { tenant: resolved.tenant, course: resolved.course };
}

/**
 * Confirm already has a bound checkout. Agreement hashes and setup-complete
 * are fail-closed on the NZ API, so skip the catalogue round-trip when the
 * local course listing is present. Fall back to Salesforce overlay if not.
 */
export async function resolveConfirmCourseContext(
  providerSlug: string,
  courseSlug: string,
): Promise<{
  tenant?: NzTenant;
  course?: NzCourse;
  error?: Response;
  source: "local" | "authoritative";
}> {
  const local = resolveCourseContext(providerSlug, courseSlug);
  if (local.tenant && local.course && !local.error) {
    return { tenant: local.tenant, course: local.course, source: "local" };
  }
  const remote = await resolveAuthoritativeCourseContext(providerSlug, courseSlug);
  return { ...remote, source: "authoritative" };
}

export function requireTenantKey(tenant: NzTenant): {
  apiKey?: string;
  error?: Response;
} {
  const apiKey = getTenantApiKey(tenant);
  if (!apiKey) {
    return { error: jsonError(503, "NOT_CONFIGURED") };
  }
  return { apiKey };
}

export {
  resolveReusableSession,
  sessionAppliesToCourse,
} from "./session.ts";

export function assertSessionTenant(
  session: NzCheckoutSession | null,
  providerSlug: string,
): Response | null {
  if (!session) {
    return null;
  }
  if (sessionProviderMismatch(session, providerSlug)) {
    return jsonError(403, "TENANT_MISMATCH");
  }
  return null;
}
