import Image from "next/image";
import Link from "next/link";
import {
  NZ_API_DEMO_COURSE_CODE,
  NZ_API_DEMO_COURSE_NAME,
  NZ_API_DEMO_ENROL_PATH,
  NZ_API_DEMO_INSTALMENT_COUNT,
  formatNzdCents,
  NZ_API_DEMO_INSTALMENT_CENTS,
  NZ_API_DEMO_PRICE_CENTS,
} from "@/lib/nz-api-demo/course";

export function NzApiCoursePage() {
  return (
    <div className="simple-course-page au-plan-course">
      <section className="simple-course-hero">
        <div className="page-shell">
          <div className="simple-course-hero__breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>{NZ_API_DEMO_COURSE_NAME}</span>
          </div>
          <p className="aa-script aa-script--on-coral">Academy Australia course</p>
          <h1>{NZ_API_DEMO_COURSE_NAME}</h1>
          <p>
            Academy Australia publishes this New Zealand course as{" "}
            {NZ_API_DEMO_COURSE_CODE}. The course price is{" "}
            {formatNzdCents(NZ_API_DEMO_PRICE_CENTS)}. There are no student
            administration fees, interest, or additional charges.
          </p>
          <div className="simple-course-hero__badges">
            <span>{NZ_API_DEMO_COURSE_CODE}</span>
            <span>New Zealand</span>
            <span>Enrolment Integration (API)</span>
          </div>
        </div>
      </section>

      <section className="simple-course-body">
        <div className="page-shell simple-course-layout">
          <div className="simple-course-column">
            <article className="simple-course-card">
              <span className="simple-course-card__label">Payment options</span>
              <h2>Pay upfront or over two weekly instalments</h2>
              <p>
                Pay {formatNzdCents(NZ_API_DEMO_PRICE_CENTS)} upfront, or choose
                the interest-free plan: no upfront payment, then{" "}
                {NZ_API_DEMO_INSTALMENT_COUNT} weekly payments of{" "}
                {formatNzdCents(NZ_API_DEMO_INSTALMENT_CENTS)}.
              </p>
              <div className="simple-course-visual simple-course-visual--beauty">
                <Image
                  src="/providers/academy-australia/imagery/beauty-makeup.jpg"
                  alt=""
                  fill
                  className="simple-course-visual__image"
                  sizes="(max-width: 1100px) 100vw, 50vw"
                />
                <div className="simple-course-visual__copy">
                  <strong>{formatNzdCents(NZ_API_DEMO_PRICE_CENTS)}</strong>
                  <span>
                    {formatNzdCents(NZ_API_DEMO_PRICE_CENTS)} upfront, or{" "}
                    {NZ_API_DEMO_INSTALMENT_COUNT} weekly payments of{" "}
                    {formatNzdCents(NZ_API_DEMO_INSTALMENT_CENTS)}
                  </span>
                </div>
              </div>
            </article>
          </div>

          <aside className="simple-checkout au-plan-summary">
            <div className="simple-checkout__head">
              <p className="aa-script">New Zealand plan</p>
              <h2>{formatNzdCents(NZ_API_DEMO_PRICE_CENTS)}</h2>
              <p>
                {formatNzdCents(NZ_API_DEMO_PRICE_CENTS)} upfront, or{" "}
                {NZ_API_DEMO_INSTALMENT_COUNT} ×{" "}
                {formatNzdCents(NZ_API_DEMO_INSTALMENT_CENTS)}
              </p>
            </div>
            <div className="au-plan-facts">
              <dl>
                <div>
                  <dt>Course price</dt>
                  <dd>{formatNzdCents(NZ_API_DEMO_PRICE_CENTS)}</dd>
                </div>
                <div>
                  <dt>Plan upfront</dt>
                  <dd>{formatNzdCents(0)}</dd>
                </div>
                <div>
                  <dt>Weekly instalment</dt>
                  <dd>{formatNzdCents(NZ_API_DEMO_INSTALMENT_CENTS)}</dd>
                </div>
                <div>
                  <dt>Weekly payments</dt>
                  <dd>{NZ_API_DEMO_INSTALMENT_COUNT}</dd>
                </div>
              </dl>
            </div>
            <Link href={NZ_API_DEMO_ENROL_PATH} className="button button--primary">
              Review the New Zealand plan
            </Link>
            <p className="au-plan-summary__note">
              Production enrolment is restricted to the internal StudentPay test
              path. Pay upfront or take the two-instalment plan after access is
              granted.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
