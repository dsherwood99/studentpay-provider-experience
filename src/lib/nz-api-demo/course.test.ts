import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  NZ_API_DEMO_INSTALMENT_CENTS,
  NZ_API_DEMO_PRICE_CENTS,
  NZ_CARD_MINIMUM_CENTS,
  NZ_GOCARDLESS_MINIMUM_CENTS,
  defaultNzApiDemoFirstPaymentDate,
  nzApiDemoAmountsMeetProcessorMinimums,
  nzApiDemoFirstPaymentDateError,
} from "./course.ts";
import { nzApiDemoSubmissionsEnabled } from "./access.ts";

describe("NZ API demo course", () => {
  it("keeps two $2.50 instalments on a $5 plan and meets existing minimums", () => {
    assert.equal(nzApiDemoAmountsMeetProcessorMinimums(), true);
    assert.equal(NZ_API_DEMO_INSTALMENT_CENTS >= NZ_GOCARDLESS_MINIMUM_CENTS, true);
    assert.equal(NZ_API_DEMO_PRICE_CENTS >= NZ_CARD_MINIMUM_CENTS, true);
    assert.equal(NZ_GOCARDLESS_MINIMUM_CENTS, 200);
    assert.equal(NZ_CARD_MINIMUM_CENTS, 500);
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

  it("keeps submissions closed outside an explicit sandbox flag", () => {
    const previousEnv = process.env.STUDENTPAY_ENV;
    const previousFlag = process.env.ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED;
    process.env.STUDENTPAY_ENV = "production";
    process.env.ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED = "true";
    assert.equal(nzApiDemoSubmissionsEnabled(), false);
    process.env.STUDENTPAY_ENV = "sandbox";
    process.env.ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED = "false";
    assert.equal(nzApiDemoSubmissionsEnabled(), false);
    process.env.ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED = "true";
    assert.equal(nzApiDemoSubmissionsEnabled(), true);
    if (previousEnv === undefined) delete process.env.STUDENTPAY_ENV;
    else process.env.STUDENTPAY_ENV = previousEnv;
    if (previousFlag === undefined) {
      delete process.env.ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED;
    } else {
      process.env.ACADEMY_NZ_API_DEMO_SUBMISSIONS_ENABLED = previousFlag;
    }
  });
});
