import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { hostedCheckoutReturnPath } from "../nz-api-demo/course.ts";
import {
  nzCheckoutRequiresMobile,
  validateStudentDetails,
} from "./validation.ts";

const srcRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");

const completeStudent = {
  firstName: "Aroha",
  lastName: "Ngata",
  email: "aroha@example.test",
  mobile: "",
  dateOfBirth: "2001-04-12",
  streetAddress: "1 Queen Street",
  suburb: "Auckland Central",
  city: "Auckland",
  region: "Auckland",
  postcode: "1010",
  country: "New Zealand",
};

test("Academy and OLI require a mobile; Bela NZ keeps mobile optional", () => {
  assert.equal(nzCheckoutRequiresMobile("academy-australia-nz"), true);
  assert.equal(nzCheckoutRequiresMobile("oli"), true);
  assert.equal(nzCheckoutRequiresMobile("bela-nz"), false);
  assert.equal(nzCheckoutRequiresMobile("BELA-NZ"), false);
});

test("Academy bank authorisation rejects a blank or Australian local mobile", () => {
  const academyRequired = {
    requireMobile: nzCheckoutRequiresMobile("academy-australia-nz"),
  };
  const blank = validateStudentDetails(completeStudent, academyRequired);
  assert.match(blank.mobile || "", /valid mobile/i);

  const australianLocal = validateStudentDetails(
    { ...completeStudent, mobile: "0412 345 678" },
    academyRequired,
  );
  assert.match(australianLocal.mobile || "", /valid mobile/i);

  const nzMobile = validateStudentDetails(
    { ...completeStudent, mobile: "021 000 0000" },
    academyRequired,
  );
  assert.equal(nzMobile.mobile, undefined);

  const belaBlank = validateStudentDetails(completeStudent, {
    requireMobile: nzCheckoutRequiresMobile("bela-nz"),
  });
  assert.equal(belaBlank.mobile, undefined);
});

test("course-card checkout shows the Academy mobile error before authorising", () => {
  const checkout = readFileSync(
    path.join(srcRoot, "components/nz-enrolment/EnrolmentCheckout.tsx"),
    "utf8",
  );
  const bela = readFileSync(
    path.join(srcRoot, "components/nz-enrolment/BelaAuCheckout.tsx"),
    "utf8",
  );
  assert.match(checkout, /nzCheckoutRequiresMobile\(tenant\.slug\)/);
  assert.match(checkout, /requireMobile=\{mobileRequired\}/);
  assert.match(bela, /requireMobile = false/);
  assert.match(bela, /error=\{mobileError\}/);
  assert.match(bela, /requireMobile && otherDetailsReady/);
  assert.match(bela, /\{ requireMobile \}/);
  assert.doesNotMatch(
    bela,
    /validateStudentDetails\(\s*\{ \.\.\.student, country: "New Zealand" \},\s*\{ requireMobile: false \},\s*\);\s*onFieldErrors/,
  );
});

test("Academy NZ API resume returns to the Makeup Artistry API enrolment page", () => {
  assert.equal(
    hostedCheckoutReturnPath(
      "academy-australia-nz",
      "makeup-artistry-api-demo",
    ),
    "/providers/academy-australia/courses/makeup-artistry-api-demo/enrol",
  );
  assert.equal(
    hostedCheckoutReturnPath("academy-australia-nz", "makeup-artistry-demo"),
    "/enrol/academy-australia-nz/makeup-artistry-demo",
  );
  const resume = readFileSync(
    path.join(srcRoot, "app/enrol/resume/page.tsx"),
    "utf8",
  );
  assert.match(resume, /hostedCheckoutReturnPath\(tenant\.slug, courseSlug\)/);
  assert.match(resume, /academyNzDemoConfigured/);
});
