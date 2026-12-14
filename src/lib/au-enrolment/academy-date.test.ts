import assert from "node:assert/strict";
import test from "node:test";
import { academyDateStillCurrent, academyFirstWeeklyWindow } from "./academy-date.ts";

test("Academy keeps the calculated weekly date and does not open a Careers-style window", () => {
  const window = academyFirstWeeklyWindow("2026-12-22");
  assert.equal(window.min, "2026-12-22");
  assert.equal(window.max, "2026-12-22");
  assert.equal(window.policy, "default_only");
  assert.equal(academyDateStillCurrent("2026-12-22", "2026-12-22"), true);
  assert.equal(academyDateStillCurrent("2026-12-23", "2026-12-22"), false);
});
