import { configuredDeploymentProviderCode } from "../provider-experience/provider-bindings.ts";

export const NZ_SANDBOX_API_BASE_URL = "https://sandbox-api.studentpay.co.nz";
export const NZ_PRODUCTION_API_BASE_URL = "https://api.studentpay.co.nz";

/**
 * Matches Salesforce ChargeScheduleOriginationService.MAX_RECURRING_SCHEDULES.
 * This is a generic operational ceiling, not an OLI catalogue length.
 */
export const GENERIC_MAX_RECURRING_INSTALMENTS = 400;

export type StudentpayEnv = "sandbox" | "production";
export type HostedProductMode =
  | "nz_enrolment"
  | "bela"
  | "academy"
  | "generic";

export type NzEnvErrorCode =
  | "NZ_HOSTED_PRODUCT_DISABLED"
  | "STUDENTPAY_ENV_REQUIRED"
  | "NZ_API_BASE_REQUIRED"
  | "NZ_API_PRODUCTION_SANDBOX_MISMATCH"
  | "NZ_API_PRODUCTION_INVALID"
  | "NZ_API_SANDBOX_PRODUCTION_MISMATCH"
  | "SESSION_NOT_CONFIGURED";

export function getStudentpayEnv(): StudentpayEnv | null {
  const value = process.env.STUDENTPAY_ENV?.trim().toLowerCase();
  if (value === "production" || value === "sandbox") {
    return value;
  }
  return null;
}

/**
 * Optional dedicated NZ Hosted deployment.
 * Unset keeps the shared production default (first non-sandbox tenant).
 * When set, only this tenant slug is visible on the deployment.
 */
const BELA_HOSTED_PROJECT_HOST = "studentpay-nz-bela-enrolment";
const ACADEMY_NZ_HOSTED_PROJECT_HOST = "studentpay-academy-nz-enrolment";

function hostedProjectSignal(): string {
  return [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

/**
 * True on the dedicated Bela NZ Vercel project. Preview deployments often
 * expose the project name on VERCEL_URL while the production domain is custom.
 */
export function isBelaHostedProjectDeployment(): boolean {
  return hostedProjectSignal().includes(BELA_HOSTED_PROJECT_HOST);
}

/**
 * True on the dedicated Academy Australia NZ Vercel project. Must not match
 * the Australian Academy demo project (`studentpay-academy-australia-demo`).
 */
export function isAcademyNzHostedProjectDeployment(): boolean {
  return hostedProjectSignal().includes(ACADEMY_NZ_HOSTED_PROJECT_HOST);
}

export function configuredNzHostedTenantSlug(): string | null {
  const value = process.env.NZ_HOSTED_TENANT_SLUG?.trim().toLowerCase() || "";
  if (value) {
    return value;
  }
  if (isBelaHostedProjectDeployment()) {
    return "bela-nz";
  }
  if (isAcademyNzHostedProjectDeployment()) {
    return "academy-australia-nz";
  }
  return null;
}

export const ACADEMY_NZ_DEMO_TENANT = "academy-australia-nz";
export const ACADEMY_NZ_DEMO_PROVIDER_CODE = "ACADEMYAU_NZ_DEMO";

/**
 * Australian Academy host, with the New Zealand production enrolment service
 * configured. This does not turn the rest of the NZ catalogue on.
 */
export function academyNzDemoConfigured(): boolean {
  if (getHostedProductMode() !== "academy") {
    return false;
  }
  if (getStudentpayEnv() !== "production") {
    return false;
  }
  const api =
    process.env.NZ_STUDENTPAY_API_BASE_URL?.trim().replace(/\/$/, "") || "";
  if (api !== NZ_PRODUCTION_API_BASE_URL) {
    return false;
  }
  if (!process.env.PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO?.trim()) {
    return false;
  }
  const secret =
    process.env.NZ_ENROLMENT_SESSION_SECRET?.trim() ||
    process.env.ENROLMENT_CHECKOUT_SESSION_SECRET?.trim() ||
    "";
  return secret.length >= 16;
}

export function isAcademyHostedNzCheckout(providerSlug: string): boolean {
  return (
    getHostedProductMode() === "academy" &&
    providerSlug === ACADEMY_NZ_DEMO_TENANT
  );
}

export function isNzCheckoutRouteEnabled(providerSlug: string): boolean {
  if (isNzEnrolmentProductAvailable()) {
    return true;
  }
  return (
    academyNzDemoConfigured() && providerSlug === ACADEMY_NZ_DEMO_TENANT
  );
}

export function isAcademyNzDemoDeployment(): boolean {
  if (academyNzDemoConfigured()) {
    return true;
  }
  return (
    configuredNzHostedTenantSlug() === ACADEMY_NZ_DEMO_TENANT &&
    getHostedProductMode() === "nz_enrolment" &&
    getStudentpayEnv() === "production" &&
    process.env.NZ_STUDENTPAY_API_BASE_URL?.trim().replace(/\/$/, "") ===
      NZ_PRODUCTION_API_BASE_URL
  );
}

export function isProductionAppEnv(): boolean {
  return getStudentpayEnv() === "production";
}

export function allowSandboxFixtures(): boolean {
  return getStudentpayEnv() === "sandbox";
}

/**
 * Hosted internal $1 Production canary. Off unless explicitly enabled.
 * Never listed as the default Production tenant.
 */
export function isInternalE13CanaryHostedEnabled(): boolean {
  const flag = process.env.E13_INTERNAL_CANARY_HOSTED_ENABLED?.trim().toLowerCase();
  if (flag !== "true" && flag !== "1" && flag !== "yes" && flag !== "on") {
    return false;
  }
  return getStudentpayEnv() === "production";
}

/**
 * Sandbox-only Hosted Pay in Full UI preview. Never on in Production.
 * Does not enable OLI Production Pay Now or bypass PIC/API gates.
 */
export function isSandboxPayInFullHostedPreviewEnabled(): boolean {
  const flag = process.env.E13_SANDBOX_PAY_IN_FULL_HOSTED_PREVIEW?.trim().toLowerCase();
  if (flag !== "true" && flag !== "1" && flag !== "yes" && flag !== "on") {
    return false;
  }
  return getStudentpayEnv() === "sandbox";
}

export function getHostedProductMode(): HostedProductMode {
  const configured = process.env.HOSTED_PRODUCT_MODE?.trim().toLowerCase();
  if (configured === "nz_enrolment") {
    return "nz_enrolment";
  }
  if (configured === "bela") {
    return "bela";
  }
  if (configured === "academy") {
    return "academy";
  }

  // Preview on the Bela NZ project does not receive the Production-only
  // hosted env vars. Recognise that project without copying any secret.
  // An explicit mode, including on Production, is left untouched.
  if (
    !configured &&
    process.env.VERCEL_ENV === "preview" &&
    isBelaHostedProjectDeployment() &&
    !configuredDeploymentProviderCode()
  ) {
    return "nz_enrolment";
  }

  if (
    !configured &&
    isAcademyNzHostedProjectDeployment() &&
    !configuredDeploymentProviderCode()
  ) {
    return "nz_enrolment";
  }

  const bound = configuredDeploymentProviderCode();
  if (bound === "BELA") {
    return "bela";
  }
  if (bound === "ACADEMYAU") {
    return "academy";
  }
  return "generic";
}

export function isNzEnrolmentProductAvailable(): boolean {
  return getHostedProductMode() === "nz_enrolment";
}

export function resolveNzApiBaseUrl(): {
  url?: string;
  error?: NzEnvErrorCode;
} {
  if (!isNzEnrolmentProductAvailable() && !academyNzDemoConfigured()) {
    return { error: "NZ_HOSTED_PRODUCT_DISABLED" };
  }

  const env = getStudentpayEnv();
  if (!env) {
    return { error: "STUDENTPAY_ENV_REQUIRED" };
  }

  const configured = process.env.NZ_STUDENTPAY_API_BASE_URL?.trim().replace(
    /\/$/,
    "",
  );
  if (!configured) {
    return { error: "NZ_API_BASE_REQUIRED" };
  }

  if (env === "production") {
    if (configured === NZ_SANDBOX_API_BASE_URL) {
      return { error: "NZ_API_PRODUCTION_SANDBOX_MISMATCH" };
    }
    if (configured !== NZ_PRODUCTION_API_BASE_URL) {
      return { error: "NZ_API_PRODUCTION_INVALID" };
    }
  }

  if (env === "sandbox" && configured === NZ_PRODUCTION_API_BASE_URL) {
    return { error: "NZ_API_SANDBOX_PRODUCTION_MISMATCH" };
  }

  return { url: configured };
}

export function requireNzEnrolmentSessionSecret(): {
  secret?: string;
  error?: NzEnvErrorCode;
} {
  const secret =
    process.env.NZ_ENROLMENT_SESSION_SECRET?.trim() ||
    process.env.ENROLMENT_CHECKOUT_SESSION_SECRET?.trim() ||
    "";

  if (isProductionAppEnv()) {
    if (secret.length < 16) {
      return { error: "SESSION_NOT_CONFIGURED" };
    }
    return { secret };
  }

  if (secret.length >= 16) {
    return { secret };
  }

  if (isNzEnrolmentProductAvailable() && getStudentpayEnv() === "sandbox") {
    if (secret.length < 16) {
      return { error: "SESSION_NOT_CONFIGURED" };
    }
  }

  return { secret: secret || "nz-enrolment-checkout-dev-secret" };
}
