import assert from "node:assert/strict";
import test from "node:test";
import { availablePaymentWeeks, nzPaymentCalendarPanels } from "./payment-calendar.ts";

test("keeps a full Monday grid and leaves dates outside the New Zealand window unselectable", () => {
  const panels = nzPaymentCalendarPanels({
    window: { min: "2026-11-16", max: "2026-11-23" },
    anchor: "2026-11-20",
  });
  assert.equal(panels.length, 1);
  const weeks = panels[0]?.weeks ?? [];
  assert.equal(weeks.length, 6);
  assert.ok(weeks.every((week) => week.length === 7));
  const days = weeks.flat();
  const saturday = days.find((day) => day.iso === "2026-11-21");
  const sunday = days.find((day) => day.iso === "2026-11-22");
  const before = days.find((day) => day.iso === "2026-11-15");
  const after = days.find((day) => day.iso === "2026-11-24");
  assert.equal(saturday?.selectable, true);
  assert.equal(sunday?.selectable, true);
  assert.equal(before?.inMonth, true);
  assert.equal(before?.selectable, false);
  assert.equal(after?.selectable, false);
  const first = weeks[0]?.[6];
  assert.equal(first?.iso, "2026-11-01");
  assert.equal(first?.inMonth, true);
  assert.equal(weeks[0]?.[0]?.inMonth, false);
  assert.equal(weeks[0]?.[0]?.selectable, false);
});

test("blocks weekends and dates more than 30 days ahead on the Bela window", () => {
  const panels = nzPaymentCalendarPanels({
    window: { min: "2026-11-20", max: "2026-12-20", weekdaysOnly: true },
    anchor: "2026-11-27",
  });
  assert.equal(panels.length, 2);
  assert.equal(panels[0]?.label, "November 2026");
  assert.equal(panels[1]?.label, "December 2026");
  const days = panels.flatMap((panel) => panel.weeks.flat());
  assert.equal(days.find((day) => day.iso === "2026-11-20")?.selectable, true);
  assert.equal(days.find((day) => day.iso === "2026-11-21")?.selectable, false);
  assert.equal(days.find((day) => day.iso === "2026-11-22")?.selectable, false);
  assert.equal(days.find((day) => day.iso === "2026-12-18")?.selectable, true);
  assert.equal(days.find((day) => day.iso === "2026-12-19")?.selectable, false);
  assert.equal(days.find((day) => day.iso === "2026-12-20")?.selectable, false);
  assert.equal(days.find((day) => day.iso === "2026-12-21")?.selectable, false);
});

test("shows two even month grids for an uncapped New Zealand window", () => {
  const panels = nzPaymentCalendarPanels({
    window: { min: null, max: null },
    anchor: "2026-11-23",
  });
  assert.equal(panels.length, 2);
  assert.equal(panels[0]?.label, "November 2026");
  assert.equal(panels[1]?.label, "December 2026");
  assert.equal(panels[0]?.weeks.length, 6);
  assert.equal(panels[1]?.weeks.length, 6);
  const november = panels[0]?.weeks.flat() ?? [];
  assert.equal(november.find((day) => day.iso === "2026-11-21")?.selectable, true);
  assert.equal(november.find((day) => day.iso === "2026-11-22")?.selectable, true);
  const leading = panels[0]?.weeks[0]?.[0];
  assert.equal(leading?.inMonth, false);
  assert.equal(leading?.selectable, false);
  const decemberFirst = panels[1]?.weeks.flat().find((day) => day.iso === "2026-12-01");
  assert.equal(decemberFirst?.inMonth, true);
  assert.equal(decemberFirst?.selectable, true);
});

test("shows only the weeks that contain a selectable first payment date", () => {
  const panels = availablePaymentWeeks({
    window: { min: "2026-12-20", max: "2027-01-02", weekdaysOnly: true },
  });
  assert.equal(panels.length, 1);
  assert.equal(panels[0]?.label, "December 2026 – January 2027");
  assert.equal(panels[0]?.weeks.length, 2);
  const days = panels[0]?.weeks.flat() ?? [];
  assert.equal(days.length, 14);
  assert.equal(days[0]?.iso, "2026-12-21");
  for (const iso of ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"]) {
    assert.equal(days.find((day) => day.iso === iso)?.selectable, true, iso);
  }
  assert.equal(days.find((day) => day.iso === "2026-12-26")?.selectable, false);
  assert.equal(days.find((day) => day.iso === "2026-12-27")?.selectable, false);
  assert.equal(days.find((day) => day.iso === "2027-01-01")?.inMonth, true);
  assert.equal(days.find((day) => day.iso === "2027-01-02")?.selectable, false);
  assert.equal(days.some((day) => day.iso === "2026-12-14"), false);
  assert.equal(days.some((day) => day.iso === "2027-01-04"), false);
});
