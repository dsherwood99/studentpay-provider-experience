import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { getNzCourse, getNzCoursesForProvider } from "./courses.ts";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  GENERIC_MAX_RECURRING_INSTALMENTS,
  getHostedProductMode,
  academyNzDemoConfigured,
  isNzCheckoutRouteEnabled,
  isNzEnrolmentProductAvailable,
  requireNzEnrolmentSessionSecret,
  resolveNzApiBaseUrl,
} from "./environment.ts";
import { getNzTenantBySlug } from "./tenants.ts";
import { getTenantApiKey } from "./secrets.ts";

const managed = [
  "HOSTED_PRODUCT_MODE",
  "STUDENTPAY_ENV",
  "NZ_STUDENTPAY_API_BASE_URL",
  "NZ_ENROLMENT_SESSION_SECRET",
  "ENROLMENT_CHECKOUT_SESSION_SECRET",
  "STUDENTPAY_PROVIDER_CODE",
  "ACADEMY_PROVIDER_CODE",
  "PROVIDER_API_KEY_OLI_NZ",
  "PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO",
  "E13_INTERNAL_CANARY_HOSTED_ENABLED",
  "NZ_HOSTED_TENANT_SLUG",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_ENV",
];

const previous: Record<string, string | undefined> = {};

function snapshotEnv() {
  for (const name of managed) {
    previous[name] = process.env[name];
    delete process.env[name];
  }
}

function restoreEnv() {
  for (const name of managed) {
    if (previous[name] === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = previous[name];
    }
  }
}

beforeEach(snapshotEnv);
afterEach(restoreEnv);

describe("NZ hosted product and environment isolation", () => {
  it("A. nz_enrolment sandbox + sandbox API is available", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "sandbox";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://sandbox-api.studentpay.co.nz";
    process.env.NZ_ENROLMENT_SESSION_SECRET = "sandbox-session-secret-key";

    assert.equal(isNzEnrolmentProductAvailable(), true);
    assert.equal(resolveNzApiBaseUrl().url, "https://sandbox-api.studentpay.co.nz");
    assert.ok(getNzCourse("oli", "certification-course"));
    assert.ok(getNzTenantBySlug("fixture-institute"));
  });

  it("only exposes the Academy NZ demo on its dedicated NZ production deployment", () => {
    const slug = "academy-australia-nz";
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "production";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://api.studentpay.co.nz";

    assert.equal(getNzTenantBySlug(slug), undefined);
    process.env.NZ_HOSTED_TENANT_SLUG = slug;
    assert.equal(getNzTenantBySlug(slug)?.providerCode, "ACADEMYAU_NZ_DEMO");
    assert.equal(getNzTenantBySlug(slug)?.supportPhone, "1300 000 000");
    assert.equal(getNzTenantBySlug("bela-nz"), undefined);

    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://sandbox-api.studentpay.co.nz";
    assert.equal(getNzTenantBySlug(slug), undefined);
    process.env.STUDENTPAY_ENV = "sandbox";
    assert.equal(getNzTenantBySlug(slug), undefined);
  });

  it("does not expose the Academy NZ demo on the Australian Academy deployment", () => {
    process.env.HOSTED_PRODUCT_MODE = "academy";
    process.env.STUDENTPAY_ENV = "production";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://api.studentpay.co.nz";
    process.env.NZ_HOSTED_TENANT_SLUG = "academy-australia-nz";
    assert.equal(getNzTenantBySlug("academy-australia-nz"), undefined);
    assert.equal(academyNzDemoConfigured(), false);
    assert.equal(isNzEnrolmentProductAvailable(), false);
  });

  it("exposes only the Academy NZ demo on the Academy host when the NZ service is configured", () => {
    process.env.HOSTED_PRODUCT_MODE = "academy";
    process.env.STUDENTPAY_ENV = "production";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://api.studentpay.co.nz";
    process.env.PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO = "academy-nz-demo-key";
    process.env.NZ_ENROLMENT_SESSION_SECRET = "academy-nz-session-secret";

    assert.equal(isNzEnrolmentProductAvailable(), false);
    assert.equal(academyNzDemoConfigured(), true);
    assert.equal(isNzCheckoutRouteEnabled("academy-australia-nz"), true);
    assert.equal(isNzCheckoutRouteEnabled("oli"), false);
    assert.equal(isNzCheckoutRouteEnabled("bela-nz"), false);
    assert.equal(
      getNzTenantBySlug("academy-australia-nz")?.providerCode,
      "ACADEMYAU_NZ_DEMO",
    );
    assert.equal(getNzTenantBySlug("bela-nz"), undefined);
    assert.equal(resolveNzApiBaseUrl().url, "https://api.studentpay.co.nz");
  });

  it("binds the dedicated Academy NZ Vercel project without matching the AU demo host", () => {
    process.env.STUDENTPAY_ENV = "production";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://api.studentpay.co.nz";
    process.env.VERCEL_URL = "studentpay-academy-nz-enrolment.vercel.app";

    assert.equal(getHostedProductMode(), "nz_enrolment");
    assert.equal(
      getNzTenantBySlug("academy-australia-nz")?.providerCode,
      "ACADEMYAU_NZ_DEMO",
    );
    assert.equal(getNzTenantBySlug("bela-nz"), undefined);

    process.env.VERCEL_URL = "studentpay-academy-australia-demo.vercel.app";
    assert.equal(getNzTenantBySlug("academy-australia-nz"), undefined);
  });

  it("A2. sandbox Preview may target the NZ API Preview host", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "sandbox";
    process.env.NZ_STUDENTPAY_API_BASE_URL =
      "https://studentpay-nz-api-sandbox-git-cursor-oli-con-479571-student-pay.vercel.app";

    assert.equal(
      resolveNzApiBaseUrl().url,
      "https://studentpay-nz-api-sandbox-git-cursor-oli-con-479571-student-pay.vercel.app",
    );
  });

  it("A3. production cannot use a sandbox or Preview API host", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "production";
    process.env.NZ_STUDENTPAY_API_BASE_URL =
      "https://studentpay-nz-api-sandbox-git-cursor-oli-con-479571-student-pay.vercel.app";
    assert.equal(resolveNzApiBaseUrl().error, "NZ_API_PRODUCTION_INVALID");
  });

  it("A4b. confirm uses the bound session course and does not refetch the catalogue first", () => {
    const srcRoot = path.resolve(fileURLToPath(new URL(".", import.meta.url)), "../..");
    const confirmRoute = readFileSync(
      path.join(srcRoot, "app/api/enrolment-checkout/confirm/route.ts"),
      "utf8",
    );
    const requestContext = readFileSync(
      path.join(srcRoot, "lib/nz-enrolment/request-context.ts"),
      "utf8",
    );
    const checkout = readFileSync(
      path.join(srcRoot, "components/nz-enrolment/EnrolmentCheckout.tsx"),
      "utf8",
    );
    assert.match(confirmRoute, /resolveConfirmCourseContext\(session\.providerSlug, session\.courseSlug\)/);
    assert.match(confirmRoute, /catalogue_ms/);
    assert.match(confirmRoute, /pe_ms/);
    assert.match(requestContext, /source: "local"/);
    assert.match(requestContext, /resolveAuthoritativeCourseContext/);
    assert.match(checkout, /data-confirm-pe-ms/);
    assert.match(checkout, /data-confirm-catalogue-ms/);
  });

  it("A4. sandbox environment probe reports the resolved API host and 404s in production", () => {
    const srcRoot = path.resolve(fileURLToPath(new URL(".", import.meta.url)), "../..");
    const probe = readFileSync(
      path.join(srcRoot, "app/api/enrolment-checkout/environment/route.ts"),
      "utf8",
    );
    assert.match(probe, /getStudentpayEnv\(\) !== "sandbox"/);
    assert.match(probe, /NZ_ENVIRONMENT_PROBE_TOKEN/);
    assert.match(probe, /status: 404/);
    assert.match(probe, /api_base_url/);
    assert.match(probe, /api_git_commit_sha/);
    assert.match(probe, /\/v1\/environment/);
    assert.doesNotMatch(probe, /api_key|Authorization|Bearer/);
  });

  it("B. nz_enrolment production exposes approved OLI catalogue", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "production";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://api.studentpay.co.nz";

    const courses = getNzCoursesForProvider("oli");
    assert.equal(courses.length, 64);
    assert.ok(getNzCourse("oli", "certificate-in-psychology-counselling"));
    assert.equal(getNzCourse("oli", "certification-course"), undefined);
  });

  it("C. Bela deployment mode does not enable NZ product", () => {
    process.env.STUDENTPAY_PROVIDER_CODE = "BELA";
    assert.equal(getHostedProductMode(), "bela");
    assert.equal(isNzEnrolmentProductAvailable(), false);
    assert.equal(resolveNzApiBaseUrl().error, "NZ_HOSTED_PRODUCT_DISABLED");
  });

  it("D. Academy deployment mode does not enable NZ product", () => {
    process.env.ACADEMY_PROVIDER_CODE = "ACADEMYAU";
    assert.equal(getHostedProductMode(), "academy");
    assert.equal(isNzEnrolmentProductAvailable(), false);
  });

  it("E. production NZ mode + sandbox API fails closed", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "production";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://sandbox-api.studentpay.co.nz";
    assert.equal(resolveNzApiBaseUrl().error, "NZ_API_PRODUCTION_SANDBOX_MISMATCH");
  });

  it("F. production NZ mode + missing API base fails closed", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "production";
    assert.equal(resolveNzApiBaseUrl().error, "NZ_API_BASE_REQUIRED");
  });

  it("G. production NZ mode + missing session secret fails closed", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "production";
    assert.equal(requireNzEnrolmentSessionSecret().error, "SESSION_NOT_CONFIGURED");
    process.env.STUDENTPAY_ENV = "sandbox";
    assert.equal(requireNzEnrolmentSessionSecret().error, "SESSION_NOT_CONFIGURED");
    const source = readFileSync(
      path.join(path.resolve(fileURLToPath(new URL(".", import.meta.url))), "environment.ts"),
      "utf8",
    );
    assert.doesNotMatch(source, /nz-enrolment-checkout-dev-secret/);
  });

  it("H. missing provider key fails closed", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "sandbox";
    const tenant = getNzTenantBySlug("oli");
    assert.ok(tenant);
    assert.equal(getTenantApiKey(tenant!), "");
  });

  it("I. fixture-institute is unavailable in production", () => {
    process.env.STUDENTPAY_ENV = "production";
    assert.equal(getNzTenantBySlug("fixture-institute"), undefined);
    assert.equal(getNzCourse("fixture-institute", "example-certificate"), undefined);
  });

  it("I2. Bela NZ hosted tenant stays hidden on an unbound production host", () => {
    process.env.STUDENTPAY_ENV = "production";
    assert.equal(getNzTenantBySlug("bela-nz"), undefined);
    assert.equal(getNzCourse("bela-nz", "lash-business-bundle"), undefined);
    process.env.STUDENTPAY_ENV = "sandbox";
    assert.ok(getNzTenantBySlug("bela-nz"));
    assert.equal(getNzTenantBySlug("bela-nz")?.providerCode, "BELA_NZ");
  });

  it("I2a. the dedicated Bela project serves Bela when the slug is unset", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "production";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "studentpay-nz-bela-enrolment.vercel.app";
    assert.equal(getNzTenantBySlug("bela-nz")?.providerCode, "BELA_NZ");
    assert.equal(getNzTenantBySlug("oli"), undefined);
    assert.equal(getNzCourse("bela-nz", "lash-business-bundle")?.slug, "lash-business-bundle");
  });

  it("I2b. a dedicated production host serves only the bound tenant", () => {
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.STUDENTPAY_ENV = "production";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://api.studentpay.co.nz";
    process.env.NZ_HOSTED_TENANT_SLUG = "bela-nz";

    assert.equal(getNzTenantBySlug("bela-nz")?.providerCode, "BELA_NZ");
    assert.equal(getNzCourse("bela-nz", "lash-business-bundle")?.courseCode, "BELA_LASH_BUSINESS_BUNDLE");
    assert.equal(getNzTenantBySlug("oli"), undefined);
    assert.equal(getNzCourse("oli", "certificate-in-psychology-counselling"), undefined);
    assert.equal(getNzCourse("bela-nz", "certificate-in-psychology-counselling"), undefined);
    assert.equal(getNzCoursesForProvider("oli").length, 0);
  });

  it("I3. internal E13 canary is Production-flagged and not the default tenant", () => {
    process.env.STUDENTPAY_ENV = "production";
    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://api.studentpay.co.nz";
    assert.equal(getNzTenantBySlug("studentpay-internal-e13"), undefined);
    process.env.E13_INTERNAL_CANARY_HOSTED_ENABLED = "true";
    assert.equal(
      getNzTenantBySlug("studentpay-internal-e13")?.providerCode,
      "STUDENTPAY_INTERNAL_E13_CANARY",
    );
    assert.equal(getNzCourse("studentpay-internal-e13", "e13-prod-canary-001")?.courseCode, "E13_PROD_CANARY_001");
    assert.equal(getNzCoursesForProvider("oli").length, 64);
  });

  it("J. sandbox certification fixture is unavailable in production", () => {
    process.env.STUDENTPAY_ENV = "production";
    assert.equal(getNzCourse("oli", "certification-course"), undefined);
  });

  it("J2. OLI admin test course is sandbox-only and absent from Production OLI", () => {
    process.env.STUDENTPAY_ENV = "sandbox";
    assert.equal(getNzCourse("oli", "studentpay-test-course")?.courseCode, "OLI_TEST_001");
    process.env.STUDENTPAY_ENV = "production";
    assert.equal(getNzCourse("oli", "studentpay-test-course"), undefined);
    const productionOli = getNzCoursesForProvider("oli");
    assert.equal(productionOli.length, 64);
    assert.equal(
      productionOli.some((course) => course.courseCode === "OLI_TEST_001"),
      false,
    );
  });

  it("uses a generic Salesforce-aligned instalment ceiling, not an OLI 52-week demo cap", () => {
    assert.equal(GENERIC_MAX_RECURRING_INSTALMENTS, 400);
  });

  it("recognises the Bela preview project without Production env vars", () => {
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = "studentpay-nz-bela-enrolment-git-review.vercel.app";
    assert.equal(getHostedProductMode(), "nz_enrolment");
    assert.equal(isNzEnrolmentProductAvailable(), true);
    assert.equal(getNzTenantBySlug("bela-nz")?.providerCode, "BELA_NZ");
    assert.equal(getNzTenantBySlug("oli"), undefined);
  });

  it("does not turn Production into the Bela preview when hosted mode is unset", () => {
    process.env.VERCEL_ENV = "production";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "studentpay-nz-bela-enrolment.vercel.app";
    process.env.VERCEL_URL = "studentpay-nz-bela-enrolment.vercel.app";
    assert.equal(getHostedProductMode(), "generic");
    assert.equal(isNzEnrolmentProductAvailable(), false);
  });
});
