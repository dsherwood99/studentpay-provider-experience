import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  NZ_API_DEMO_COURSE_NAME,
  NZ_API_DEMO_INSTALMENT_CENTS,
  NZ_API_DEMO_PRICE_CENTS,
  NZ_CARD_MINIMUM_CENTS,
  NZ_GOCARDLESS_MINIMUM_CENTS,
  defaultNzApiDemoFirstPaymentDate,
  hostedCheckoutReturnPath,
  nzApiDemoAmountsMeetProcessorMinimums,
  nzApiDemoFirstPaymentDateError,
} from "./course.ts";
import {
  academyNzCheckoutCourseAllowed,
  nzApiDemoAccessTokenConfigured,
  nzApiDemoAccessTokenMatches,
  nzApiDemoProductionReady,
} from "./access.ts";
import { resolveHostedPayInFullEligibility } from "../nz-enrolment/pay-in-full.ts";
import { getNzTenantBySlug } from "../nz-enrolment/tenants.ts";

const managed = [
  "HOSTED_PRODUCT_MODE",
  "STUDENTPAY_ENV",
  "NZ_STUDENTPAY_API_BASE_URL",
  "NZ_ENROLMENT_SESSION_SECRET",
  "PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO",
  "ACADEMY_NZ_API_DEMO_ACCESS_TOKEN",
  "ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED",
  "NZ_HOSTED_TENANT_SLUG",
  "VERCEL_URL",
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

function configureAcademyProduction() {
  process.env.HOSTED_PRODUCT_MODE = "academy";
  process.env.STUDENTPAY_ENV = "production";
  process.env.NZ_STUDENTPAY_API_BASE_URL = "https://api.studentpay.co.nz";
  process.env.PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO = "academy-nz-demo-key";
  process.env.NZ_ENROLMENT_SESSION_SECRET = "academy-nz-session-secret";
  process.env.ACADEMY_NZ_API_DEMO_ACCESS_TOKEN = "academy-nz-internal-access";
}

describe("NZ API demo course", () => {
  it("keeps two $2.50 instalments on a $5 plan and meets existing minimums", () => {
    assert.equal(nzApiDemoAmountsMeetProcessorMinimums(), true);
    assert.equal(NZ_API_DEMO_INSTALMENT_CENTS >= NZ_GOCARDLESS_MINIMUM_CENTS, true);
    assert.equal(NZ_API_DEMO_PRICE_CENTS >= NZ_CARD_MINIMUM_CENTS, true);
    assert.equal(NZ_GOCARDLESS_MINIMUM_CENTS, 200);
    assert.equal(NZ_CARD_MINIMUM_CENTS, 500);
    assert.equal(NZ_API_DEMO_COURSE_NAME, "Makeup Artistry — NZ Demo");
  });

  it("defaults the first instalment to a future weekday within 30 days", () => {
    const date = defaultNzApiDemoFirstPaymentDate("2026-12-23");
    assert.equal(nzApiDemoFirstPaymentDateError(date, "2026-12-23"), null);
    assert.equal(date > "2026-12-23", true);
  });

  it("rejects today, weekends, and dates past 30 days", () => {
    assert.equal(
      nzApiDemoFirstPaymentDateError("2026-12-23", "2026-12-23"),
      "Choose a future payment date.",
    );
    assert.equal(
      nzApiDemoFirstPaymentDateError("2026-12-26", "2026-12-23"),
      "Choose a weekday. Weekend dates cannot be selected.",
    );
    assert.equal(
      nzApiDemoFirstPaymentDateError("2026-12-25", "2026-12-23"),
      "Choose a New Zealand banking day. 2026-12-25 is Christmas Day.",
    );
    assert.equal(defaultNzApiDemoFirstPaymentDate("2026-12-18"), "2026-12-29");
    assert.equal(
      nzApiDemoFirstPaymentDateError("2027-02-01", "2026-12-23"),
      "First payment date must be within 30 days.",
    );
  });

  it("opens only the restricted production path", () => {
    process.env.STUDENTPAY_ENV = "sandbox";
    process.env.ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED = "true";
    assert.equal(nzApiDemoProductionReady(), false);

    configureAcademyProduction();
    assert.equal(nzApiDemoProductionReady(), true);
    assert.equal(nzApiDemoAccessTokenConfigured(), true);
    assert.equal(nzApiDemoAccessTokenMatches("academy-nz-internal-access"), true);
    assert.equal(nzApiDemoAccessTokenMatches("wrong-access-code-value"), false);

    process.env.NZ_STUDENTPAY_API_BASE_URL = "https://sandbox-api.studentpay.co.nz";
    assert.equal(nzApiDemoProductionReady(), false);
  });

  it("keeps hosted Academy NZ checkout on makeup-artistry-demo", () => {
    configureAcademyProduction();
    assert.equal(
      academyNzCheckoutCourseAllowed(
        "academy-australia-nz",
        "makeup-artistry-api-demo",
      ),
      true,
    );
    assert.equal(
      academyNzCheckoutCourseAllowed("academy-australia-nz", "makeup-artistry-demo"),
      false,
    );

    process.env.HOSTED_PRODUCT_MODE = "nz_enrolment";
    process.env.NZ_HOSTED_TENANT_SLUG = "academy-australia-nz";
    process.env.VERCEL_URL = "studentpay-academy-nz-enrolment.vercel.app";
    assert.equal(
      academyNzCheckoutCourseAllowed("academy-australia-nz", "makeup-artistry-demo"),
      true,
    );
    assert.equal(
      academyNzCheckoutCourseAllowed(
        "academy-australia-nz",
        "makeup-artistry-api-demo",
      ),
      false,
    );
  });

  it("returns DDA and card checkout to the Academy API enrol page", () => {
    assert.equal(
      hostedCheckoutReturnPath("academy-australia-nz", "makeup-artistry-api-demo"),
      "/providers/academy-australia/courses/makeup-artistry-api-demo/enrol",
    );
    assert.equal(
      hostedCheckoutReturnPath("academy-australia-nz", "makeup-artistry-demo"),
      "/enrol/academy-australia-nz/makeup-artistry-demo",
    );
  });

  it("offers Pay in Full on the API demo course without opening hosted Academy NZ", () => {
    configureAcademyProduction();
    const tenant = getNzTenantBySlug("academy-australia-nz");
    assert.ok(tenant);
    assert.equal(tenant.checkout.paymentOptions.pay_in_full.enabled, false);

    const hosted = resolveHostedPayInFullEligibility({
      tenant,
      course: {
        slug: "makeup-artistry-demo",
        enrolmentPaymentOptions: ["payment_plan"],
      },
    });
    assert.equal(hosted.payInFullAvailable, false);
    assert.equal(hosted.paymentPlanAvailable, true);

    const apiDemo = resolveHostedPayInFullEligibility({
      tenant,
      course: {
        slug: "makeup-artistry-api-demo",
        enrolmentPaymentOptions: ["payment_plan", "pay_in_full"],
      },
    });
    assert.equal(apiDemo.environmentAllowed, true);
    assert.equal(apiDemo.providerEnabled, true);
    assert.equal(apiDemo.payInFullAvailable, true);
    assert.equal(apiDemo.paymentPlanAvailable, true);
  });
});
