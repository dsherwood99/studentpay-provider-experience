const PREFIX = "/academy-australia/";
const BRIDAL = "/academy-australia/bridal-freelancer-bundle";

/** Salesforce catalogue slugs. The bridal bundle keeps its existing path. */
export function academyCatalogueCoursePath(coursePath: string): string | null {
  const clean = String(coursePath || "").split("?")[0].split("#")[0];
  if (clean === BRIDAL || !clean.startsWith(PREFIX)) return null;
  const slug = clean.slice(PREFIX.length);
  if (!/^[a-z0-9-]{3,80}$/.test(slug) || slug.includes("--")) return null;
  return clean;
}

/** Public www course links open the enrol hostname. The www checkout URL stays available. */
export function publicAcademyCheckoutHref(path: string, requestHost: string) {
  const host = String(requestHost || "").trim().toLowerCase();
  if (
    (host === "www.academyaustralia.com" || host === "academyaustralia.com") &&
    path.startsWith("/enrol/academy-australia-au/")
  ) {
    return `https://enrol.academyaustralia.com${path}`;
  }
  return path;
}

export function academyCatalogueSlug(coursePath: string): string | null {
  const path = academyCatalogueCoursePath(coursePath);
  return path ? path.slice(PREFIX.length) : null;
}

const OLI_AU_TEST_COURSE_PATH = "/enrol/oli-au/oli-au-test";

/** Course paths the site may forward. The API still checks the hostname. */
export function forwardableAuCoursePath(coursePath: string): string | null {
  const academy = academyCatalogueCoursePath(coursePath);
  if (academy) return academy;
  const clean = String(coursePath || "").split("?")[0].split("#")[0];
  if (clean === OLI_AU_TEST_COURSE_PATH) return clean;
  if (!/^\/checkout\/[a-z0-9-]{3,40}\/[a-z0-9-]{3,80}$/.test(clean) || clean.includes("--")) {
    return null;
  }
  return clean;
}

type ListedCourse = {
  slug?: string;
  checkoutPath?: string;
  courseCode?: string;
  courseName?: string;
  kitIncluded?: boolean;
  kitLabel?: string;
  schedule?: {
    coursePriceCents?: number;
    upfrontPaymentCents?: number;
    weeklyAmountCents?: number;
    numberOfInstallments?: number;
    paymentFrequency?: string;
  } | null;
  category?: string | null;
  payNowAmountCents?: number | null;
  checkoutReady?: boolean;
  unavailableReason?: string | null;
};

export function toAcademyCatalogueView(course: ListedCourse) {
  const slug = String(course.slug || "");
  const checkoutPath = String(course.checkoutPath || "");

  if (!/^[a-z0-9-]{3,80}$/.test(slug) || checkoutPath !== `/enrol/academy-australia-au/${slug}`) {
    return null;
  }

  return {
    providerCode: "ACADEMYAU",
    code: String(course.courseCode || ""),
    slug,
    title: String(course.courseName || ""),
    status: "active",
    currency: "AUD",
    kitIncluded: course.kitIncluded === true,
    kitDisclosure: String(course.kitLabel || ""),
    frequency: course.schedule?.paymentFrequency === "Fortnightly"
      ? "fortnightly" as const
      : course.schedule?.paymentFrequency === "Monthly"
        ? "monthly" as const
        : "weekly" as const,
    coursePriceCents: Number(course.schedule?.coursePriceCents || 0),
    upfrontCents: Number(course.schedule?.upfrontPaymentCents || 0),
    recurringCents: Number(course.schedule?.weeklyAmountCents || 0),
    recurringCount: Number(course.schedule?.numberOfInstallments || 0),
    checkoutPath: course.checkoutReady === false ? "" : checkoutPath,
    category: course.category || null,
    payNowCents: Number.isInteger(course.payNowAmountCents) ? course.payNowAmountCents : null,
    checkoutReady: course.checkoutReady !== false,
    unavailableReason: course.unavailableReason || null,
  };
}
