import Image from "next/image";
import Link from "next/link";
import {
  ACADEMY_AU_PLAN_PATH,
  ACADEMY_NZ_API_PLAN_PATH,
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

      <section className="aa-markets" aria-labelledby="academy-checkout-heading">
        <div className="page-shell">
          <div className="aa-section-heading">
            <h2 id="academy-checkout-heading">Enrolment Checkout</h2>
            <p>Explore StudentPay’s hosted enrolment checkout for Australia and New Zealand.</p>
          </div>
          <div className="aa-markets__grid">
            <article className="aa-markets__card">
              <p className="aa-script">Australia</p>
              <h3>Makeup Artistry</h3>
              <p>Try the Australian checkout with 60 weekly instalments of AUD $20.</p>
              <Link href="/enrol/academy-australia-au/makeup-artistry-demo" className="button button--primary">
                Open AU enrolment demo
              </Link>
            </article>
            <article className="aa-markets__card" id="new-zealand">
              <p className="aa-script">New Zealand</p>
              <h3>Makeup Artistry</h3>
              <p>Explore the weekly instalment plan, payment date selection and bank authorisation.</p>
              <Link href={ACADEMY_NZ_CHECKOUT_PATH} className="button button--primary">
                Open NZ enrolment demo
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section className="aa-markets" aria-labelledby="academy-integration-heading">
        <div className="page-shell">
          <div className="aa-section-heading">
            <h2 id="academy-integration-heading">Enrolment Integration (API)</h2>
            <p>See how providers can integrate StudentPay into their own enrolment experience.</p>
          </div>
          <div className="aa-markets__grid">
            <article className="aa-markets__card" id="australia">
              <p className="aa-script">Australia</p>
              <h3>Bridal Freelancer Bundle</h3>
              <p>
                AUD $3,500 total, with AUD $4 upfront within 24 hours and
                152 weekly payments of AUD $23. The kit is not included.
              </p>
              <Link href={ACADEMY_AU_PLAN_PATH} className="button button--primary">
                Review the Australian plan
              </Link>
            </article>
            <article className="aa-markets__card">
              <p className="aa-script">New Zealand</p>
              <h3>Makeup Artistry</h3>
              <p>
                NZD $5.00 total course price. Explore the integrated enrolment
                experience with an interest-free payment plan. Pay upfront at
                enrolment is coming soon.
              </p>
              <Link href={ACADEMY_NZ_API_PLAN_PATH} className="button button--primary">
                Review the New Zealand plan
              </Link>
            </article>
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

    </>
  );
}
