import Link from "next/link";
import { KitDisclosure } from "@/components/courses/KitDisclosure";
import { formatAudFromCents } from "@/lib/provider-experience/catalogue-view";
import type { CatalogueCourseView } from "@/types/catalogue";

const GAP_LABELS: Record<string, string> = {
  no_current_price: "No current price version is configured.",
  kit_not_set: "Kit inclusion is not set on the course.",
  price_not_remainder: "The current price is not a weekly remainder plan.",
  currency_not_aud: "The current price is not in Australian dollars.",
  external_deposit_set: "The current price includes an external deposit.",
  schedule_not_weekly: "The weekly schedule is not complete.",
  checkout_not_ready: "Checkout is not ready for this course.",
};

export function AuCatalogueCourseCard({ course }: { course: CatalogueCourseView }) {
  const ready = course.checkoutReady !== false && Boolean(course.checkoutPath);
  const href = course.checkoutPath || "";
  const upfront = course.upfrontCents > 0
    ? formatAudFromCents(course.upfrontCents)
    : "No upfront payment";

  return (
    <article className="course-card" data-ready={ready ? "true" : "false"}>
      <div className="course-card__body">
        <h3>{ready ? <Link href={href}>{course.title}</Link> : course.title}</h3>
        {ready ? (
          <dl className="course-card__price">
            <div>
              <dt>Payment plan</dt>
              <dd>
                {formatAudFromCents(course.recurringCents)} × {course.recurringCount} weekly
              </dd>
            </div>
            <div>
              <dt>{course.upfrontCents > 0 ? "Initial debit" : "Upfront payment"}</dt>
              <dd>{upfront}</dd>
            </div>
            {course.payNowCents ? (
              <div>
                <dt>Pay Now</dt>
                <dd>{formatAudFromCents(course.payNowCents)}</dd>
              </div>
            ) : null}
          </dl>
        ) : (
          <p className="course-card__description">
            Enrolment is not available. {GAP_LABELS[course.unavailableReason || ""] || "This course is not ready for checkout."}
          </p>
        )}
        <KitDisclosure text={course.kitDisclosure} />
        {ready ? (
          <Link href={href} className="course-card__link">
            Open checkout
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <span className="course-card__link" aria-disabled="true">Enrolment unavailable</span>
        )}
      </div>
    </article>
  );
}
