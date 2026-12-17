import assert from "node:assert/strict";
import test from "node:test";

import { payNowStaffContact, payNowStaffHostAllowed, payNowStaffReference } from "./pay-now-staff.ts";

test("staff recovery stays on the protected deployment and rejects the public alias", () => {
  assert.equal(payNowStaffHostAllowed("studentpay-academy-australia-demo-student-pay.vercel.app"), true);
  assert.equal(payNowStaffHostAllowed("studentpay-academy-australia-demo-6rf4yq323-student-pay.vercel.app"), true);
  assert.equal(payNowStaffHostAllowed("studentpay-academy-australia-demo.vercel.app"), false);
  assert.equal(payNowStaffHostAllowed("www.academyaustralia.com,studentpay-academy-australia-demo.vercel.app"), false);
  assert.equal(payNowStaffHostAllowed("enrol.academyaustralia.com"), false);
  assert.equal(payNowStaffHostAllowed("www.academyaustralia.com"), false);
  assert.equal(payNowStaffHostAllowed("academyaustralia.com"), false);
  assert.equal(payNowStaffHostAllowed(""), false);
  assert.equal(payNowStaffReference("PN-f46740375485ee9a"), "PN-f46740375485ee9a");
  assert.equal(payNowStaffReference("PN-41afcd8ab23d8daf"), "PN-41afcd8ab23d8daf");
  assert.equal(payNowStaffReference("PN-2c524bb5c454ad97"), "PN-2c524bb5c454ad97");
  assert.equal(payNowStaffReference("PN-short"), null);
  assert.equal(payNowStaffContact("003existing00001AA"), "003existing00001AA");
  assert.equal(payNowStaffContact("not-a-contact"), null);
});
