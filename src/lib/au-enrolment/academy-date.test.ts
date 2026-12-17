import assert from "node:assert/strict";
import test from "node:test";
import { academyFirstWeeklyWindow, selectedDateAllowed } from "./academy-date.ts";

const quote = {
  signingDate: "2026-12-14",
  firstWeeklyDebitDate: "2026-12-22",
  firstWeeklyWindow: {
    policy: "sydney_today_plus_2_to_15_weekdays",
    startIso: "2026-12-16",
    endIso: "2026-12-29",
    startLabel: "16/12/2026",
    endLabel: "29/12/2026",
    defaultIso: "2026-12-22",
    defaultWithinWindow: true,
  },
};

test("Academy preselects the Sydney plus eight date and opens the proposed weekday window", () => {
  const window = academyFirstWeeklyWindow(quote);
  assert.equal(window.policy, "sydney_today_plus_2_to_15_weekdays");
  assert.equal(window.min, "2026-12-16");
  assert.equal(window.max, "2026-12-29");
  assert.equal(selectedDateAllowed("2026-12-22", quote), true);
  assert.equal(selectedDateAllowed("2026-12-23", quote), true);
  assert.equal(selectedDateAllowed("2026-12-26", quote), false);
  assert.equal(selectedDateAllowed("2026-12-15", quote), false);
  assert.equal(selectedDateAllowed("2026-12-30", quote), false);
});

test("a quote without a server window does not invent extra dates", () => {
  const window = academyFirstWeeklyWindow({ firstWeeklyDebitDate: "2026-12-22" });
  assert.equal(window.policy, "default_only");
  assert.equal(window.min, "2026-12-22");
  assert.equal(window.max, "2026-12-22");
});

test("a default outside the supplied window stays on that date", () => {
  const window = academyFirstWeeklyWindow({
    firstWeeklyDebitDate: "2026-12-22",
    firstWeeklyWindow: {
      policy: "sydney_today_plus_2_to_15_weekdays",
      startIso: "2026-12-16",
      endIso: "2026-12-29",
      defaultWithinWindow: false,
    },
  });
  assert.equal(window.policy, "default_outside_window");
  assert.equal(selectedDateAllowed("2026-12-23", {
    firstWeeklyDebitDate: "2026-12-22",
    firstWeeklyWindow: { defaultWithinWindow: false },
  }), false);
});
