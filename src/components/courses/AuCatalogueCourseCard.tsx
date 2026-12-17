import Link from "next/link";
import { formatAudFromCents } from "@/lib/provider-experience/catalogue-view";
import type { CatalogueCourseView } from "@/types/catalogue";

const GAP_LABELS: Record<string, string> = {
  no_current_price: "Price not set",
  kit_not_set: "Kit not set",
  price_not_remainder: "Price is not a weekly plan",
  currency_not_aud: "Price is not in Australian dollars",
  external_deposit_set: "Price includes an external deposit",
  schedule_not_weekly: "Weekly plan is incomplete",
  frequency_not_weekly: "Checkout not open",
  checkout_not_ready: "Checkout is not ready",
};

function periodLabel(frequency: CatalogueCourseView["frequency"]) {
  if (frequency === "fortnightly") return "fortnightly";
  if (frequency === "monthly") return "Monthly (every 30 days)";
  return "weekly";
}

export function AuCatalogueCourseCard({ course }: { course: CatalogueCourseView }) {
  const ready = course.checkoutReady !== false && Boolean(course.checkoutPath);
  const href = course.checkoutPath || "";
  const hasPlan = course.recurringCents > 0 && course.recurringCount > 0;
  const details = hasPlan
    ? [
        `${formatAudFromCents(course.recurringCents)} × ${course.recurringCount} ${periodLabel(course.frequency)}`,
        course.upfrontCents > 0 ? `Initial ${formatAudFromCents(course.upfrontCents)}` : "No upfront",
        course.payNowCents ? `Pay now ${formatAudFromCents(course.payNowCents)}` : "",
        course.kitIncluded ? "Kit included" : "",
        ready ? "" : GAP_LABELS[course.unavailableReason || ""] || "Enrolment unavailable",
      ].filter(Boolean).join(" · ")
    : GAP_LABELS[course.unavailableReason || ""] || "Enrolment unavailable";

  return (
    <article className="course-card course-card--compact" data-ready={ready ? "true" : "false"}>
      <div className="course-card__body">
        <h3>
          {ready ? <Link href={href}>{course.title}</Link> : course.title}
        </h3>
        <p className="course-card__meta">{details}</p>
      </div>
    </article>
  );
}
