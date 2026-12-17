import {
  isFirstPaymentDateInWindow,
  isIsoCalendarDate,
  type FirstPaymentDateWindow,
} from "./first-payment-window.ts";

export type NzCalendarDay = {
  iso: string;
  inMonth: boolean;
  selectable: boolean;
};

export type NzCalendarWeek = NzCalendarDay[];

export type NzCalendarPanel = {
  month: string;
  label: string;
  weeks: NzCalendarWeek[];
};

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function monthStart(iso: string): string {
  const [year, month] = iso.split("-").map(Number);
  return isoDate(year, month, 1);
}

export function addCalendarMonths(iso: string, count: number): string {
  const [year, month] = monthStart(iso).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + count, 1));
  return isoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
}

export function formatDdMmYyyy(iso: string): string {
  if (!isIsoCalendarDate(iso)) {
    return iso;
  }
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

export function formatMonthLabel(iso: string): string {
  const [year, month] = monthStart(iso).split("-").map(Number);
  return new Intl.DateTimeFormat("en-NZ", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function weeksForMonth(
  monthIso: string,
  selectable: (iso: string) => boolean,
): NzCalendarWeek[] {
  const [year, month] = monthIso.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const start = new Date(first);
  start.setUTCDate(1 - lead);
  const weeks: NzCalendarWeek[] = [];
  for (let week = 0; week < 6; week += 1) {
    const days: NzCalendarDay[] = [];
    for (let index = 0; index < 7; index += 1) {
      const cursor = new Date(start);
      cursor.setUTCDate(start.getUTCDate() + week * 7 + index);
      const iso = isoDate(
        cursor.getUTCFullYear(),
        cursor.getUTCMonth() + 1,
        cursor.getUTCDate(),
      );
      const inMonth = cursor.getUTCMonth() === month - 1;
      days.push({
        iso,
        inMonth,
        selectable: inMonth && selectable(iso),
      });
    }
    weeks.push(days);
  }
  return weeks;
}

function utcDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function isoFromDate(date: Date) {
  return isoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

function mondayOnOrBefore(iso: string) {
  const date = utcDate(iso);
  const lead = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - lead);
  return date;
}

/**
 * Monday-start weeks that contain a selectable first-payment date.
 * A week that crosses a month stays in one row, so a short window
 * does not open a second full month.
 */
export function availablePaymentWeeks(input: {
  window: FirstPaymentDateWindow;
}): NzCalendarPanel[] {
  if (!isIsoCalendarDate(input.window.min) || !isIsoCalendarDate(input.window.max)) {
    return [];
  }
  const selectable = (iso: string) => isFirstPaymentDateInWindow(iso, input.window);
  const cursor = mondayOnOrBefore(input.window.min);
  const last = utcDate(input.window.max);
  const weeks: NzCalendarWeek[] = [];
  while (cursor <= last && weeks.length < 8) {
    const days: NzCalendarDay[] = [];
    for (let index = 0; index < 7; index += 1) {
      const day = new Date(cursor);
      day.setUTCDate(cursor.getUTCDate() + index);
      const iso = isoFromDate(day);
      days.push({ iso, inMonth: true, selectable: selectable(iso) });
    }
    if (days.some((day) => day.selectable)) weeks.push(days);
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }
  const selectableDays = weeks.flat().filter((day) => day.selectable);
  if (selectableDays.length === 0) return [];
  const startMonth = monthStart(selectableDays[0].iso);
  const endMonth = monthStart(selectableDays[selectableDays.length - 1].iso);
  const label = startMonth === endMonth
    ? formatMonthLabel(startMonth)
    : `${formatMonthLabel(startMonth)} – ${formatMonthLabel(endMonth)}`;
  return [{ month: startMonth, label, weeks }];
}

function monthsInWindow(window: FirstPaymentDateWindow): string[] {
  if (!window.min || !window.max) {
    return [];
  }
  const months: string[] = [];
  let cursor = monthStart(window.min);
  const last = monthStart(window.max);
  while (cursor <= last && months.length < 3) {
    months.push(cursor);
    cursor = addCalendarMonths(cursor, 1);
  }
  return months;
}

/**
 * Two conventional month grids. Each grid is six Monday-start weeks.
 * Days outside the month are empty cells. Days outside the New Zealand
 * window stay visible and are not selectable. Weekends stay selectable
 * unless the window is weekdays only.
 */
export function nzPaymentCalendarPanels(input: {
  window: FirstPaymentDateWindow;
  anchor: string;
}): NzCalendarPanel[] {
  const selectable = (iso: string) => isFirstPaymentDateInWindow(iso, input.window);
  const anchor = isIsoCalendarDate(input.anchor)
    ? monthStart(input.anchor)
    : input.window.min
      ? monthStart(input.window.min)
      : monthStart(input.anchor);
  const months =
    input.window.min && input.window.max ? monthsInWindow(input.window) : [anchor, addCalendarMonths(anchor, 1)];
  return months
    .map((month) => ({
      month,
      label: formatMonthLabel(month),
      weeks: weeksForMonth(month, selectable),
    }))
    .filter((panel) => panel.weeks.length > 0);
}
