export type AcademyWeeklyWindow = {
  min: string;
  max: string;
  weekdaysOnly: true;
  policy: "sydney_today_plus_2_to_15_weekdays" | "default_only" | "default_outside_window";
  startLabel?: string;
  endLabel?: string;
};

function isWeekend(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return weekday === 0 || weekday === 6;
}

type QuoteDates = {
  signingDate?: string;
  firstWeeklyDebitDate: string;
  firstWeeklyWindow?: {
    startIso?: string;
    endIso?: string;
    startLabel?: string;
    endLabel?: string;
    defaultWithinWindow?: boolean;
    policy?: string;
  } | null;
};

/** Uses the server window. An older quote that has no window stays on the preselected date. */
export function academyFirstWeeklyWindow(quote: QuoteDates): AcademyWeeklyWindow {
  const supplied = quote.firstWeeklyWindow;
  if (supplied?.defaultWithinWindow === false) {
    return {
      min: quote.firstWeeklyDebitDate,
      max: quote.firstWeeklyDebitDate,
      weekdaysOnly: true,
      policy: "default_outside_window",
    };
  }
  if (supplied?.startIso && supplied?.endIso && supplied.policy === "sydney_today_plus_2_to_15_weekdays") {
    return {
      min: supplied.startIso,
      max: supplied.endIso,
      weekdaysOnly: true,
      policy: "sydney_today_plus_2_to_15_weekdays",
      startLabel: supplied.startLabel,
      endLabel: supplied.endLabel,
    };
  }
  return {
    min: quote.firstWeeklyDebitDate,
    max: quote.firstWeeklyDebitDate,
    weekdaysOnly: true,
    policy: "default_only",
  };
}

export function academyDateStillCurrent(selectedIso: string, defaultIso: string) {
  return selectedIso === defaultIso;
}

export function selectedDateAllowed(selectedIso: string, quote: QuoteDates) {
  const window = academyFirstWeeklyWindow(quote);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedIso)) return false;
  if (selectedIso < window.min || selectedIso > window.max) return false;
  if (window.weekdaysOnly && isWeekend(selectedIso)) return false;
  return true;
}
