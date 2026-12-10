import Link from "next/link";
import {
  ACADEMY_AU_PLAN_PATH,
  ACADEMY_COURSES_PATH,
} from "@/lib/academy-markets";

export function AcademyNzPlanPending() {
  return (
    <section className="aa-au-demo">
      <div className="page-shell">
        <div className="aa-au-demo__panel">
          <p className="aa-script">New Zealand</p>
          <h1>Makeup Artistry</h1>
          <p>
            This is Academy Australia&apos;s New Zealand weekly payment plan.
            The first payment is a weekday within 30 days, and the bank account
            is authorised before you confirm. Pay in full is not offered.
          </p>
          <p>
            The live plan opens on this page when this site is connected to the
            New Zealand enrolment service. It does not use a separate sign-in
            page.
          </p>
          <div className="button-row">
            <Link href={ACADEMY_AU_PLAN_PATH} className="button button--secondary">
              Review the Australian plan
            </Link>
            <Link href={ACADEMY_COURSES_PATH} className="button button--secondary">
              Back to courses
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
