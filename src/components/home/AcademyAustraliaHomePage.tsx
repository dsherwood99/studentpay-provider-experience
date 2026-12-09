import Image from "next/image";
import Link from "next/link";
import {
  ACADEMY_AU_PLAN_PATH,
  ACADEMY_COURSES_PATH,
  ACADEMY_NZ_CHECKOUT_PATH,
} from "@/lib/academy-markets";

const sampleAreas = [
  {
    title: "Beauty & Makeup",
    description:
      "A sample course page for makeup artistry. It is not the New Zealand payment plan.",
    href: "/providers/academy-australia/courses/makeup-artistry",
    image: "/providers/academy-australia/imagery/beauty-makeup.jpg",
  },
  {
    title: "Psychology & Criminology",
    description:
      "A sample course page for criminal psychology. It is not an enrolment checkout.",
    href: "/providers/academy-australia/courses/criminal-psychology",
    image: "/providers/academy-australia/imagery/psychology-study.jpg",
  },
  {
    title: "Technology",
    description:
      "A sample course page for full stack development. It is not a payment-plan checkout.",
    href: "/providers/academy-australia/courses/full-stack-developer",
    image: "/providers/academy-australia/imagery/technology-laptop.jpg",
  },
  {
    title: "Photography",
    description:
      "A sample course page for photography. It does not stand in for the New Zealand plan.",
    href: "/providers/academy-australia/courses/professional-photography",
    image: "/providers/academy-australia/imagery/photography.jpg",
  },
  {
    title: "Animal care",
    description:
      "A sample course page for veterinary assisting. It is not a payment-plan checkout.",
    href: "/providers/academy-australia/courses/veterinary-assistant-animal-welfare",
    image: "/providers/academy-australia/imagery/hero-students.jpg",
  },
] as const;

export function AcademyAustraliaHomePage() {
  return (
    <>
      <section className="aa-hero">
        <div className="page-shell aa-hero__grid">
          <div className="aa-hero__content">
            <p className="aa-script">Australia and New Zealand</p>

            <h1>One Academy Australia site, with a payment plan for each market.</h1>

            <p className="aa-hero__lead">
              Review the Australian weekly plan on Bridal Freelancer Bundle, or
              the New Zealand weekly plan on Makeup Artistry. Sample course
              pages stay available underneath.
            </p>

            <div className="button-row">
              <Link href={ACADEMY_AU_PLAN_PATH} className="button button--primary">
                Australia
              </Link>
              <Link href={ACADEMY_NZ_CHECKOUT_PATH} className="button button--secondary">
                New Zealand
              </Link>
            </div>
          </div>

          <div className="aa-hero__visual">
            <div className="aa-hero__visual-plane">
              <Image
                src="/providers/academy-australia/imagery/hero-students.jpg"
                alt=""
                fill
                priority
                className="aa-hero__visual-image"
                sizes="(max-width: 980px) 100vw, 48vw"
              />
              <div className="aa-hero__visual-copy">
                <span>Two markets</span>
                <strong>
                  Australia: AUD $3,500, AUD $4 upfront, then 152 weekly
                  payments of AUD $23. New Zealand: a weekly plan on Makeup
                  Artistry.
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="aa-course-areas" id="australia">
        <div className="page-shell">
          <div className="aa-section-heading">
            <p className="aa-script">Australia</p>
            <h2>Bridal Freelancer Bundle</h2>
            <p>
              The Australian worked example is AUD $3,500 in total, with AUD $4
              upfront within 24 hours and 152 weekly payments of AUD $23. The
              kit is not included. The course page demonstrates the plan and
              does not create an enrolment.
            </p>
          </div>
          <div className="button-row">
            <Link href={ACADEMY_AU_PLAN_PATH} className="button button--primary">
              Review the Australian plan
            </Link>
          </div>
        </div>
      </section>

      <section className="aa-course-areas aa-course-areas--nz" id="new-zealand">
        <div className="page-shell">
          <div className="aa-section-heading">
            <p className="aa-script">New Zealand</p>
            <h2>Makeup Artistry</h2>
            <p>
              The New Zealand worked example is a weekly plan on this site. The
              first payment is a weekday within 30 days, and the bank account
              is authorised before you confirm. Pay in full is not offered.
            </p>
          </div>
          <div className="button-row">
            <Link href={ACADEMY_NZ_CHECKOUT_PATH} className="button button--primary">
              Review the New Zealand plan
            </Link>
          </div>
        </div>
      </section>

      <section className="aa-course-areas" id="sample-courses">
        <div className="page-shell">
          <div className="aa-section-heading">
            <p className="aa-script">Sample course pages</p>
            <h2>Course pages that are not the payment product</h2>
            <p>
              These pages show how a course can be presented. They do not start
              the Australian or New Zealand payment-plan checkout.
            </p>
          </div>

          <div className="aa-course-areas__grid">
            {sampleAreas.map((area) => (
              <Link key={area.title} href={area.href} className="aa-course-area">
                <span className="aa-course-area__media" aria-hidden="true">
                  <Image
                    src={area.image}
                    alt=""
                    fill
                    className="aa-course-area__image"
                    sizes="(max-width: 980px) 100vw, 33vw"
                  />
                </span>
                <strong>{area.title}</strong>
                <p>{area.description}</p>
                <span className="aa-course-area__cta">View sample page →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="aa-final-cta">
        <div className="page-shell aa-final-cta__inner">
          <div>
            <p className="aa-script">Choose a market</p>
            <h2>Review the plan for Australia or New Zealand.</h2>
            <p>
              Bridal Freelancer Bundle is the Australian plan. Makeup Artistry
              is the New Zealand plan. Both stay on academyaustralia.com.
            </p>
          </div>

          <div className="button-row">
            <Link href={ACADEMY_AU_PLAN_PATH} className="button button--primary">
              Australia
            </Link>
            <Link href={ACADEMY_NZ_CHECKOUT_PATH} className="button button--secondary">
              New Zealand
            </Link>
            <Link href={ACADEMY_COURSES_PATH} className="button button--secondary">
              Course catalogue
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
