import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SampleCourseNotice } from "@/components/academy/SampleCourseNotice";
import { AuPaymentPlanCoursePage } from "@/components/au-enrolment/AuPaymentPlanCoursePage";
import { NzApiCoursePage } from "@/components/nz-api-demo/NzApiCoursePage";
import { CatalogueCoursePage } from "@/components/courses/CatalogueCoursePage";
import { CatalogueUnavailable } from "@/components/courses/CatalogueUnavailable";
import { FullStackCoursePage } from "@/components/courses/FullStackCoursePage";
import { PhotographyCoursePage } from "@/components/courses/PhotographyCoursePage";
import { EnrolmentWizard } from "@/components/enrolment/EnrolmentWizard";
import { getCourseBySlug } from "@/config/courses";
import { getProviderBySlug } from "@/config/providers";
import {
  formatCurrency,
  formatPaymentFrequency,
} from "@/lib/format";
import {
  getAuPaymentPlanCourseForProvider,
  isAuPaymentPlanRouteEnabled,
} from "@/lib/au-enrolment/courses";
import { isCatalogueProvider } from "@/lib/provider-experience/catalogue";
import { getCatalogueCourse } from "@/lib/provider-experience/catalogue-server";
import { getProviderExperienceConfig } from "@/lib/provider-experience/checkout";
import { isProviderSlugBlockedByDeployment } from "@/lib/provider-experience/provider-bindings";
import {
  isNzApiDemoCourse,
  isNzApiDemoRouteEnabled,
  NZ_API_DEMO_COURSE_NAME,
} from "@/lib/nz-api-demo/course";
import type { EnrolmentPaymentOption } from "@/types/enrolment";

type CourseDetailPageProps = {
  params: Promise<{
    providerSlug: string;
    courseSlug: string;
  }>;
  searchParams: Promise<{
    payment?: string;
  }>;
};

export async function generateMetadata({
  params,
}: CourseDetailPageProps): Promise<Metadata> {
  const { providerSlug, courseSlug } = await params;
  if (isNzApiDemoCourse(providerSlug, courseSlug)) {
    return {
      title: `${NZ_API_DEMO_COURSE_NAME} | Academy Australia`,
      description:
        "Academy Australia New Zealand Enrolment Integration demonstration for Makeup Artistry — NZ Demo.",
      robots: { index: false, follow: false },
    };
  }

  const course = getAuPaymentPlanCourseForProvider(providerSlug, courseSlug);

  if (!course) {
    return {};
  }

  return {
    title: `${course.title} | Academy Australia`,
    description: `Academy Australia weekly plan for ${course.title}. This page demonstrates the plan and does not create an enrolment.`,
    robots: { index: false, follow: false },
  };
}

export default async function CourseDetailPage({
  params,
  searchParams,
}: CourseDetailPageProps) {
  const { providerSlug, courseSlug } = await params;
  const { payment } = await searchParams;

  if (isProviderSlugBlockedByDeployment(providerSlug)) {
    notFound();
  }

  const provider = getProviderBySlug(providerSlug);

  if (!provider) {
    notFound();
  }

  const auPaymentPlanCourse = getAuPaymentPlanCourseForProvider(
    provider.slug,
    courseSlug,
  );

  if (auPaymentPlanCourse) {
    if (!isAuPaymentPlanRouteEnabled(provider.slug)) {
      notFound();
    }

    return (
      <AuPaymentPlanCoursePage
        provider={provider}
        course={auPaymentPlanCourse}
      />
    );
  }

  if (isNzApiDemoCourse(provider.slug, courseSlug)) {
    if (!isNzApiDemoRouteEnabled(provider.slug)) {
      notFound();
    }
    return <NzApiCoursePage />;
  }

  if (isCatalogueProvider(provider)) {
    const catalogueCourse = await getCatalogueCourse(provider, courseSlug);

    if (catalogueCourse.status === "unavailable") {
      return (
        <CatalogueUnavailable
          provider={provider}
          code={catalogueCourse.code}
        />
      );
    }

    if (catalogueCourse.status !== "ready") {
      notFound();
    }

    return (
      <CatalogueCoursePage provider={provider} course={catalogueCourse.course} />
    );
  }

  const config = getProviderExperienceConfig();
  const course = getCourseBySlug(provider.code, courseSlug);

  if (!course) {
    notFound();
  }

  const paymentFrequency = formatPaymentFrequency(
    course.paymentPlan.frequency,
  );

  const initialPaymentOption: EnrolmentPaymentOption =
    payment === "full" || payment === "afterpay" || payment === "plan"
      ? payment
      : "plan";

  if (course.slug === "full-stack-developer") {
    return (
      <FullStackCoursePage
        provider={provider}
        course={course}
        initialPaymentOption={initialPaymentOption}
        studentPayProviderCode={config.providerCode}
        legalApiBaseUrl={config.apiBaseUrl}
      />
    );
  }

  if (course.slug === "professional-photography") {
    return (
      <PhotographyCoursePage
        provider={provider}
        course={course}
        initialPaymentOption={initialPaymentOption}
        studentPayProviderCode={config.providerCode}
        legalApiBaseUrl={config.apiBaseUrl}
      />
    );
  }

  return (
    <div className="course-detail-page">
      <section
        className={`course-detail-hero course-detail-hero--${course.visualTone}`}
      >
        <div className="page-shell">
          <div className="course-detail-hero__topbar">
            <Link
              href={`/providers/${provider.slug}/courses`}
              className="course-detail-back-link"
            >
              ← Back to courses
            </Link>

            <Image
              src={provider.logoPath}
              alt={`${provider.name} logo`}
              width={140}
              height={44}
              className="course-detail-hero__logo"
              priority
            />
          </div>

          <div className="course-detail-hero__grid">
            <div className="course-detail-hero__content">
              {provider.slug === "academy-australia" ? (
                <SampleCourseNotice />
              ) : null}

              <p className="course-detail-eyebrow">{course.category}</p>

              <h1>{course.title}</h1>

              <p className="course-detail-hero__lead">
                {course.shortDescription}
              </p>

              <div className="course-detail-hero__badges">
                {course.badges.map((badge) => (
                  <span key={badge}>{badge}</span>
                ))}
              </div>

              {course.deliveryProvider ? (
                <div className="course-detail-provider">
                  <span>Delivered by</span>
                  <strong>{course.deliveryProvider}</strong>
                </div>
              ) : null}
            </div>

            <aside className="course-detail-payment-card">
              <p className="course-detail-payment-card__label">
                Flexible payment option
              </p>

              <div className="course-detail-payment-card__price">
                <span>From</span>
                <strong>
                  {formatCurrency(
                    course.paymentPlan.repaymentAmount,
                  )}{" "}
                  per {paymentFrequency}
                </strong>
              </div>

              <p>
                Start with a{" "}
                {formatCurrency(
                  course.paymentPlan.depositAmount,
                )}{" "}
                deposit, then choose a suitable StudentPay payment
                plan during enrolment.
              </p>

              <a
                href="#enrolment"
                className="button button--course-primary"
              >
                Start enrolment
              </a>

              <a
                href="#enrolment"
                className="course-detail-payment-card__secondary"
              >
                Continue to StudentPay Enrolment Checkout
              </a>

              <div className="course-detail-payment-card__note">
                <strong>StudentPay sandbox</strong>
                <span>
                  Completing enrolment creates a real sandbox checkout
                  and continues to direct-debit setup.
                </span>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="course-detail-summary">
        <div className="page-shell course-detail-summary__grid">
          <article>
            <span>Delivery</span>
            <strong>{course.deliveryMode}</strong>
          </article>

          <article>
            <span>Duration</span>
            <strong>{course.duration}</strong>
          </article>

          <article>
            <span>Total course fee</span>
            <strong>
              {formatCurrency(course.paymentPlan.totalFee)}
            </strong>
          </article>

          <article>
            <span>Payment plan</span>
            <strong>
              From{" "}
              {formatCurrency(
                course.paymentPlan.repaymentAmount,
              )}{" "}
              per {paymentFrequency}
            </strong>
          </article>
        </div>
      </section>

      <section className="course-detail-content-section">
        <div className="page-shell course-detail-content-grid">
          <div className="course-detail-main-content">
            <section className="course-detail-copy-block">
              <p className="course-detail-eyebrow">Course overview</p>

              <h2>Build practical skills with flexible online study.</h2>

              <p>{course.description}</p>

              <p>
                The course is designed to help students build confidence
                progressively through practical learning, online resources and
                provider support.
              </p>
            </section>
          </div>

          <aside className="course-detail-sidebar">
            <div className="course-detail-sidebar-card course-detail-sidebar-card--compact">
              <p className="course-detail-sidebar-card__label">
                Course at a glance
              </p>

              <dl>
                <div>
                  <dt>Course</dt>
                  <dd>{course.title}</dd>
                </div>

                <div>
                  <dt>Category</dt>
                  <dd>{course.category}</dd>
                </div>

                <div>
                  <dt>Delivery</dt>
                  <dd>{course.deliveryMode}</dd>
                </div>

                <div>
                  <dt>Duration</dt>
                  <dd>{course.duration}</dd>
                </div>

                {course.deliveryProvider ? (
                  <div>
                    <dt>Provider</dt>
                    <dd>{course.deliveryProvider}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </aside>
        </div>
      </section>

      <section className="course-detail-final-cta" id="ready-to-start">
        <div className="page-shell course-detail-final-cta__inner">
          <div>
            <p className="course-detail-eyebrow">
              Ready to get started?
            </p>

            <h2>Begin your guided enrolment.</h2>

            <p>
              Confirm the course, enter your details and choose your
              preferred payment option.
            </p>
          </div>

          <a href="#enrolment" className="button button--light">
            Start enrolment
          </a>
        </div>
      </section>

      <section className="course-enrolment-section" id="enrolment">
        <div className="page-shell course-enrolment-section__intro">
          <p className="course-detail-eyebrow">Enrolment</p>
          <h2>Complete your guided StudentPay enrolment.</h2>
          <p>
            This embedded wizard creates a real sandbox checkout and continues
            to direct-debit setup — the same flow potential customers will use
            via the StudentPay API.
          </p>
        </div>

        <EnrolmentWizard
          provider={provider}
          course={course}
          initialPaymentOption={initialPaymentOption}
          legalApiBaseUrl={config.apiBaseUrl}
          studentPayProviderCode={config.providerCode}
          embedded
        />
      </section>
    </div>
  );
}
