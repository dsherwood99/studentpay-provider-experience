import { getStudentpayEnv } from "../nz-enrolment/environment.ts";

/**
 * Live NZD $5 enrolments stay closed.
 *
 * Sandbox submission can be turned on with
 * ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED=true while STUDENTPAY_ENV=sandbox.
 * Production stays closed even if that flag is set. A later owner-approved
 * release can open a restricted production path. This module does not.
 */
export function nzApiDemoSubmissionsEnabled(): boolean {
  if (getStudentpayEnv() !== "sandbox") {
    return false;
  }
  return (
    process.env.ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED?.trim().toLowerCase() ===
    "true"
  );
}

export function nzApiDemoProviderCode(): string {
  if (getStudentpayEnv() === "production") {
    return "ACADEMYAU_NZ_DEMO";
  }
  return (
    process.env.ACADEMY_NZ_API_DEMO_PROVIDER_CODE?.trim() || "ACADEMY_NZ_TEST"
  );
}

export function nzApiDemoApiKey(): string {
  const providerCode = nzApiDemoProviderCode();
  const specific =
    process.env[`PROVIDER_API_KEY_${providerCode}`]?.trim() || "";
  if (specific) {
    return specific;
  }
  if (providerCode === "ACADEMYAU_NZ_DEMO") {
    return process.env.PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO?.trim() || "";
  }
  return "";
}

export function nzApiDemoApiBaseUrl(): string {
  return process.env.NZ_STUDENTPAY_API_BASE_URL?.trim().replace(/\/$/, "") || "";
}
