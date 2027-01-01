import { getHostedProductMode } from "../nz-enrolment/environment.ts";
import { isProviderSlugBlockedByDeployment } from "../provider-experience/provider-bindings.ts";
import {
  addCalendarDays,
  aucklandToday,
} from "../nz-enrolment/plan-math.ts";

export const ACADEMY_NZ_API_PROVIDER_SLUG = "academy-australia";

export const NZ_API_DEMO_COURSE_SLUG = "makeup-artistry-api-demo";

export const NZ_API_DEMO_HOSTED_COURSE_SLUG = "makeup-artistry-demo";

export const NZ_API_DEMO_TENANT_SLUG = "academy-australia-nz";

export const NZ_API_DEMO_COURSE_PATH =
  "/providers/academy-australia/courses/makeup-artistry-api-demo";

export const NZ_API_DEMO_ENROL_PATH = `${NZ_API_DEMO_COURSE_PATH}/enrol`;

/** Production catalogue code for the API demo. Distinct from hosted makeup-artistry-demo. */
export const NZ_API_DEMO_COURSE_CODE = "ACADEMYAU_NZ_MAKEUP_ARTISTRY_API_DEMO";

export const NZ_API_DEMO_COURSE_NAME = "Makeup Artistry — NZ Demo";

export function isAcademyNzApiDemoHostedCourse(
  providerSlug: string,
  courseSlug: string | undefined,
): boolean {
  return (
    providerSlug === NZ_API_DEMO_TENANT_SLUG &&
    courseSlug === NZ_API_DEMO_COURSE_SLUG
  );
}

export function hostedCheckoutReturnPath(
  providerSlug: string,
  courseSlug: string,
): string {
  if (isAcademyNzApiDemoHostedCourse(providerSlug, courseSlug)) {
    return NZ_API_DEMO_ENROL_PATH;
  }
  return `/enrol/${providerSlug}/${courseSlug}`;
}

export const NZ_API_DEMO_PRICE_CENTS = 500;
export const NZ_API_DEMO_INSTALMENT_CENTS = 250;
export const NZ_API_DEMO_INSTALMENT_COUNT = 2;
export const NZ_API_DEMO_UPFRONT_CENTS = 0;

/** Existing NZ processor floors. This demo does not lower them. */
export const NZ_GOCARDLESS_MINIMUM_CENTS = 200;
export const NZ_CARD_MINIMUM_CENTS = 500;

export const NZ_API_DEMO_MAX_FIRST_PAYMENT_DELAY_DAYS = 30;

export function formatNzdCents(cents: number): string {
  if (!Number.isSafeInteger(cents)) {
    throw new Error("NZD amounts must be integer cents.");
  }
  const dollars = Math.floor(Math.abs(cents) / 100);
  const remainder = Math.abs(cents) % 100;
  return `NZD $${dollars}.${String(remainder).padStart(2, "0")}`;
}

export function nzApiDemoAmountsMeetProcessorMinimums(): boolean {
  return (
    NZ_API_DEMO_INSTALMENT_CENTS >= NZ_GOCARDLESS_MINIMUM_CENTS &&
    NZ_API_DEMO_PRICE_CENTS >= NZ_CARD_MINIMUM_CENTS &&
    NZ_API_DEMO_INSTALMENT_COUNT * NZ_API_DEMO_INSTALMENT_CENTS ===
      NZ_API_DEMO_PRICE_CENTS &&
    NZ_API_DEMO_UPFRONT_CENTS === 0
  );
}

export function isNzApiDemoRouteEnabled(providerSlug: string): boolean {
  if (providerSlug !== ACADEMY_NZ_API_PROVIDER_SLUG) {
    return false;
  }
  if (isProviderSlugBlockedByDeployment(providerSlug)) {
    return false;
  }
  const mode = getHostedProductMode();
  return mode === "academy" || mode === "generic";
}

export function isNzApiDemoCourse(
  providerSlug: string,
  courseSlug: string,
): boolean {
  return (
    providerSlug === ACADEMY_NZ_API_PROVIDER_SLUG &&
    courseSlug === NZ_API_DEMO_COURSE_SLUG
  );
}

/** Same nationwide NZ banking holidays used by the NZ Enrolment API. */
const NZ_PUBLIC_HOLIDAYS: Record<string, string> = {
  "2026-01-01": "New Year's Day",
  "2026-01-02": "Day after New Year's Day",
  "2026-02-06": "Waitangi Day",
  "2026-04-03": "Good Friday",
  "2026-04-06": "Easter Monday",
  "2026-04-27": "Anzac Day (observed)",
  "2026-06-01": "King's Birthday",
  "2026-07-10": "Matariki",
  "2026-10-26": "Labour Day",
  "2026-12-25": "Christmas Day",
  "2026-12-28": "Boxing Day (observed)",
  "2027-01-01": "New Year's Day",
  "2027-01-04": "Day after New Year's Day (observed)",
  "2027-02-08": "Waitangi Day (observed)",
  "2027-03-26": "Good Friday",
  "2027-03-29": "Easter Monday",
  "2027-04-26": "Anzac Day (observed)",
  "2027-06-07": "King's Birthday",
  "2027-06-25": "Matariki",
  "2027-10-25": "Labour Day",
  "2027-12-27": "Christmas Day (observed)",
  "2027-12-28": "Boxing Day (observed)",
  "2028-01-03": "New Year's Day (observed)",
  "2028-01-04": "Day after New Year's Day (observed)",
  "2028-02-07": "Waitangi Day (observed)",
  "2028-04-14": "Good Friday",
  "2028-04-17": "Easter Monday",
  "2028-04-25": "Anzac Day",
  "2028-06-05": "King's Birthday",
  "2028-07-14": "Matariki",
  "2028-10-23": "Labour Day",
  "2028-12-25": "Christmas Day",
  "2028-12-26": "Boxing Day",
};

function isWeekend(isoDate: string): boolean {
  const [year, month, day] = isoDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return weekday === 0 || weekday === 6;
}

export function nzApiDemoPublicHolidayName(isoDate: string): string | null {
  return NZ_PUBLIC_HOLIDAYS[isoDate] || null;
}

function isNzBankingDay(isoDate: string): boolean {
  return !isWeekend(isoDate) && !nzApiDemoPublicHolidayName(isoDate);
}

/** First instalment is a future NZ banking day within the existing 30-day window. */
export function defaultNzApiDemoFirstPaymentDate(today = aucklandToday()): string {
  let candidate = addCalendarDays(today, 7);
  const latest = addCalendarDays(today, NZ_API_DEMO_MAX_FIRST_PAYMENT_DELAY_DAYS);
  while (!isNzBankingDay(candidate) && candidate < latest) {
    candidate = addCalendarDays(candidate, 1);
  }
  return candidate;
}

export function nzApiDemoFirstPaymentDateError(
  value: string,
  today = aucklandToday(),
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "Enter a first payment date.";
  }
  if (value <= today) {
    return "Choose a future payment date.";
  }
  const latest = addCalendarDays(today, NZ_API_DEMO_MAX_FIRST_PAYMENT_DELAY_DAYS);
  if (value > latest) {
    return "First payment date must be within 30 days.";
  }
  if (isWeekend(value)) {
    return "Choose a weekday. Weekend dates cannot be selected.";
  }
  const holiday = nzApiDemoPublicHolidayName(value);
  if (holiday) {
    return `Choose a New Zealand banking day. ${value} is ${holiday}.`;
  }
  return null;
}
