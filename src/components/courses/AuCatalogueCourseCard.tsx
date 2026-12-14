import Link from "next/link";
import { KitDisclosure } from "@/components/courses/KitDisclosure";
import { formatAudFromCents } from "@/lib/provider-experience/catalogue-view";
import type { CatalogueCourseView } from "@/types/catalogue";

export function AuCatalogueCourseCard({ course }: { course: CatalogueCourseView }) {
  const href = course.checkoutPath || "";

  return (
    <article className="course-card">
      <div className="course-card__body">
        <h3>
          <Link href={href}>{course.title}</Link>
        </h3>
        <dl className="course-card__price">
          <div>
            <dt>Course price</dt>
            <dd>{formatAudFromCents(course.coursePriceCents)}</dd>
          </div>
          <div>
            <dt>Upfront payment</dt>
            <dd>{formatAudFromCents(course.upfrontCents)}</dd>
          </div>
          <div>
            <dt>Weekly payment</dt>
            <dd>
              {formatAudFromCents(course.recurringCents)} × {course.recurringCount}
            </dd>
          </div>
        </dl>
        <KitDisclosure text={course.kitDisclosure} />
        <Link href={href} className="course-card__link">
          Open checkout
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
