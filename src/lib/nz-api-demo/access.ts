import { jsonError } from "../nz-enrolment/errors.ts";
import {
  ACADEMY_NZ_DEMO_TENANT,
  academyNzDemoConfigured,
  getHostedProductMode,
  isAcademyNzDemoDeployment,
  isAcademyNzHostedProjectDeployment,
} from "../nz-enrolment/environment.ts";
import {
  NZ_API_DEMO_COURSE_SLUG,
  NZ_API_DEMO_HOSTED_COURSE_SLUG,
} from "./course.ts";

export function isAcademyNzApiDemoCourseSlug(courseSlug: string | undefined): boolean {
  return courseSlug?.trim().toLowerCase() === NZ_API_DEMO_COURSE_SLUG;
}

/**
 * Production Academy NZ API demo. Sandbox is not an acceptance path.
 * Requires the production NZ API, Academy NZ key, and session secret.
 */
export function nzApiDemoProductionReady(): boolean {
  return academyNzDemoConfigured();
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
): Response | null {
  if (!academyNzCheckoutCourseAllowed(providerSlug, courseSlug)) {
    return jsonError(404, "CHECKOUT_NOT_FOUND", "Course not found.");
  }
  if (
    providerSlug === ACADEMY_NZ_DEMO_TENANT &&
    isAcademyNzApiDemoCourseSlug(courseSlug) &&
    !nzApiDemoProductionReady()
  ) {
    return jsonError(404, "PROVIDER_NOT_FOUND");
  }
  return null;
}
