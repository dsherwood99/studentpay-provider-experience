import { createHmac, timingSafeEqual } from "node:crypto";
import { jsonError } from "../nz-enrolment/errors.ts";
import {
  ACADEMY_NZ_DEMO_TENANT,
  academyNzDemoConfigured,
  getHostedProductMode,
  isAcademyNzDemoDeployment,
  isAcademyNzHostedProjectDeployment,
  requireNzEnrolmentSessionSecret,
} from "../nz-enrolment/environment.ts";
import {
  NZ_API_DEMO_COURSE_SLUG,
  NZ_API_DEMO_HOSTED_COURSE_SLUG,
} from "./course.ts";

export const NZ_API_DEMO_ACCESS_COOKIE = "academy_nz_api_demo_access";

const ACCESS_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 8;

function configuredAccessToken(): string {
  return process.env.ACADEMY_NZ_API_DEMO_ACCESS_TOKEN?.trim() || "";
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function nzApiDemoAccessTokenConfigured(): boolean {
  return configuredAccessToken().length >= 16;
}

export function nzApiDemoAccessTokenMatches(candidate: string): boolean {
  const expected = configuredAccessToken();
  if (expected.length < 16) {
    return false;
  }
  return safeEqual(candidate.trim(), expected);
}

export function nzApiDemoAccessCookieOptions() {
  return {
    httpOnly: true,
    secure:
      process.env.STUDENTPAY_ENV?.trim().toLowerCase() === "production" ||
      process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: ACCESS_COOKIE_MAX_AGE_SECONDS,
  };
}

export function nzApiDemoAccessCookieValue(): string | null {
  const token = configuredAccessToken();
  if (token.length < 16) {
    return null;
  }
  const secret = requireNzEnrolmentSessionSecret();
  if (secret.error || !secret.secret) {
    return null;
  }
  return createHmac("sha256", secret.secret).update(token).digest("base64url");
}

export function nzApiDemoAccessCookieMatches(
  presented: string | undefined | null,
): boolean {
  const expected = nzApiDemoAccessCookieValue();
  if (!expected || !presented) {
    return false;
  }
  return safeEqual(presented, expected);
}

/**
 * Production Academy NZ API demo. Sandbox is not an acceptance path.
 * Requires the production NZ API, Academy NZ key, session secret, and
 * a server-side access token so the $5 path stays internal.
 */
export function nzApiDemoProductionReady(): boolean {
  return academyNzDemoConfigured() && nzApiDemoAccessTokenConfigured();
}

export function isAcademyNzApiDemoCourseSlug(courseSlug: string | undefined): boolean {
  return courseSlug?.trim().toLowerCase() === NZ_API_DEMO_COURSE_SLUG;
}

export function academyNzCheckoutCourseAllowed(
  providerSlug: string,
  courseSlug?: string,
): boolean {
  if (providerSlug !== ACADEMY_NZ_DEMO_TENANT) {
    return true;
  }

  const hostedAcademyNz =
    isAcademyNzHostedProjectDeployment() ||
    (isAcademyNzDemoDeployment() && getHostedProductMode() === "nz_enrolment");
  if (hostedAcademyNz) {
    if (!courseSlug) {
      return true;
    }
    return courseSlug.trim().toLowerCase() === NZ_API_DEMO_HOSTED_COURSE_SLUG;
  }

  if (getHostedProductMode() === "academy") {
    if (!courseSlug) {
      return false;
    }
    return isAcademyNzApiDemoCourseSlug(courseSlug);
  }

  return true;
}

export function academyNzApiDemoAdmissionError(
  providerSlug: string,
  courseSlug: string | undefined,
  accessGranted: boolean,
): Response | null {
  if (!academyNzCheckoutCourseAllowed(providerSlug, courseSlug)) {
    return jsonError(404, "CHECKOUT_NOT_FOUND", "Course not found.");
  }
  if (
    providerSlug === ACADEMY_NZ_DEMO_TENANT &&
    isAcademyNzApiDemoCourseSlug(courseSlug)
  ) {
    if (!nzApiDemoProductionReady()) {
      return jsonError(404, "PROVIDER_NOT_FOUND");
    }
    if (!accessGranted) {
      return jsonError(403, "TENANT_MISMATCH", "This enrolment is restricted.");
    }
  }
  return null;
}
