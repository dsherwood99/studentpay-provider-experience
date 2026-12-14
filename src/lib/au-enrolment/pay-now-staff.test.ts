import assert from "node:assert/strict";
import test from "node:test";

import { payNowStaffHostAllowed, payNowStaffReference } from "./pay-now-staff.ts";

test("staff recovery is limited to the deployment host and two applications", () => {
  assert.equal(payNowStaffHostAllowed("www.academyaustralia.com,studentpay-academy-australia-demo.vercel.app"), true);
  assert.equal(payNowStaffHostAllowed("studentpay-academy-australia-demo.vercel.app"), true);
  assert.equal(payNowStaffHostAllowed("enrol.academyaustralia.com"), false);
  assert.equal(payNowStaffHostAllowed("www.academyaustralia.com"), false);
  assert.equal(payNowStaffHostAllowed(""), false);
  assert.equal(payNowStaffReference("PN-f46740375485ee9a"), "PN-f46740375485ee9a");
  assert.equal(payNowStaffReference("PN-41afcd8ab23d8daf"), "PN-41afcd8ab23d8daf");
  assert.equal(payNowStaffReference("PN-2c524bb5c454ad97"), null);
});
