import { notFound, redirect } from "next/navigation";
import { CatalogueUnavailable } from "@/components/courses/CatalogueUnavailable";
import { EnrolmentWizard } from "@/components/enrolment/EnrolmentWizard";
import { NzCourseConfigurationUnavailable } from "@/components/nz-enrolment/CourseConfigurationUnavailable";
import { NzCourseLegalGate } from "@/components/nz-enrolment/CourseLegalGate";
import { NzCoursePlanNotOpen } from "@/components/nz-enrolment/CoursePlanNotOpen";
import { NzCourseNotFound } from "@/components/nz-enrolment/CourseNotFound";
import { ACADEMY_NZ_HOSTED_CHECKOUT_URL } from "@/lib/academy-markets";
import { NzEnrolmentCheckout } from "@/components/nz-enrolment/EnrolmentCheckout";
import { getCourseBySlug } from "@/config/courses";
import { getProviderBySlug } from "@/config/providers";
import { toPublicCourse } from "@/lib/nz-enrolment/courses";
import { resolveAuthoritativeHostedCourseBySlug } from "@/lib/nz-enrolment/api-catalogue-overlay";
import {
  isAcademyHostedNzCheckout,
  isNzCheckoutRouteEnabled,
  isNzEnrolmentProductAvailable,
} from "@/lib/nz-enrolment/environment";
import { resolveHostedPayInFullEligibility } from "@/lib/nz-enrolment/pay-in-full";
import { presentHostedCourseForReview } from "@/lib/nz-enrolment/review-draft-agreement";
import {
  isNzHostedReviewMode,
  legalGateBlocksHostedCheckout,
  reviewDisplayEligibility,
} from "@/lib/nz-enrolment/review-mode";
import { getNzTenantBySlug, toPublicTenant } from "@/lib/nz-enrolment/tenants";
import { isCatalogueProvider } from "@/lib/provider-experience/catalogue";
import { getCatalogueCourse } from "@/lib/provider-experience/catalogue-server";
import { getProviderExperienceConfig } from "@/lib/provider-experience/checkout";
import { isProviderSlugBlockedByDeployment } from "@/lib/provider-experience/provider-bindings";
import { NZ_API_DEMO_ENROL_PATH } from "@/lib/nz-api-demo/course";
import type { EnrolmentPaymentOption } from "@/types/enrolment";

type EnrolmentPageProps = {
  params: Promise<{
    providerSlug: string;
    courseSlug: string;
  }>;
  searchParams: Promise<{
    payment?: string;
    dda?: string;
  }>;
};

export async function generateMetadata({ params }: EnrolmentPageProps) {
  const { providerSlug, courseSlug } = await params;
  if (
    !isNzCheckoutRouteEnabled(providerSlug) &&
    !isAcademyHostedNzCheckout(providerSlug)
  ) {
    return {};
  }
  if (!isNzCheckoutRouteEnabled(providerSlug)) {
    return {
      title: "Makeup Artistry | Academy Australia",
      description:
        "New Zealand weekly payment plan for Academy Australia Makeup Artistry.",
      robots: { index: false, follow: false },
    };
  }
  const tenant = getNzTenantBySlug(providerSlug);
  const resolved = tenant
    ? await resolveAuthoritativeHostedCourseBySlug(tenant, courseSlug)
    : null;
  if (tenant && resolved?.status === "unavailable") {
    return {
      title: `Enrolment options unavailable | ${tenant.displayName}`,
    };
  }
  const course = resolved?.status === "ok" ? resolved.course : undefined;
  const titleTenant = resolved?.status === "ok" ? resolved.tenant : tenant;
  if (!tenant || !course) {
    return {
      title: tenant ? `Course not found | ${tenant.displayName}` : "Enrolment",
    };
  }
  const eligibility = resolveHostedPayInFullEligibility({
    tenant: titleTenant || tenant,
    course,
  });
  const paymentLabel =
    eligibility.payInFullAvailable && !eligibility.paymentPlanAvailable
      ? "StudentPay NZ"
      : "a StudentPay NZ payment plan";
  return {
    title: `${course.name} | ${titleTenant?.displayName || tenant.displayName}`,
    description: `Enrol in ${course.name} with ${paymentLabel} from ${titleTenant?.displayName || tenant.displayName}.`,
  };
}

export default async function EnrolmentPage({
  params,
  searchParams,
}: EnrolmentPageProps) {
  const { providerSlug, courseSlug } = await params;
  const { payment, dda } = await searchParams;

  if (isAcademyHostedNzCheckout(providerSlug)) {
    if (courseSlug === "makeup-artistry-api-demo") {
      const query = new URLSearchParams();
      if (payment) query.set("payment", payment);
      if (dda) query.set("dda", dda);
      const suffix = query.size > 0 ? `?${query.toString()}` : "";
      redirect(`${NZ_API_DEMO_ENROL_PATH}${suffix}`);
    }
    if (courseSlug !== "makeup-artistry-demo") {
      notFound();
    }
    redirect(ACADEMY_NZ_HOSTED_CHECKOUT_URL);
  }

  if (isNzCheckoutRouteEnabled(providerSlug)) {
    if (
      providerSlug === "academy-australia-nz" &&
      courseSlug !== "makeup-artistry-demo"
    ) {
      notFound();
    }
    const nzTenant = getNzTenantBySlug(providerSlug);
    if (!nzTenant) {
      notFound();
    }

    const resolved = await resolveAuthoritativeHostedCourseBySlug(
      nzTenant,
      courseSlug,
    );
    if (resolved.status === "not_found") {
      return (
        <NzCourseNotFound
          tenant={toPublicTenant(nzTenant)}
          courseSlug={courseSlug}
        />
      );
    }
    if (resolved.status === "unavailable") {
      return (
        <NzCourseConfigurationUnavailable tenant={toPublicTenant(nzTenant)} />
      );
    }
    const nzCourse = resolved.course;
    const overlayTenant = resolved.tenant;
    const reviewMode = isNzHostedReviewMode();
    if (nzCourse.catalogueOnly) {
      return (
        <NzCoursePlanNotOpen
          tenant={toPublicTenant(overlayTenant)}
          course={toPublicCourse(nzCourse)}
        />
      );
    }
    if (legalGateBlocksHostedCheckout(nzCourse, reviewMode)) {
      return (
        <NzCourseLegalGate
          tenant={toPublicTenant(overlayTenant)}
          course={toPublicCourse(nzCourse)}
        />
      );
    }

    const ddaReturn = dda === "return" || dda === "cancelled" ? dda : null;
    const eligibility = reviewMode
      ? reviewDisplayEligibility(overlayTenant, nzCourse)
      : resolveHostedPayInFullEligibility({
          tenant: overlayTenant,
          course: nzCourse,
        });
    const presented = presentHostedCourseForReview(overlayTenant, nzCourse);
    const checkout = (
      <NzEnrolmentCheckout
        tenant={toPublicTenant(overlayTenant)}
        course={toPublicCourse(presented)}
        ddaReturn={ddaReturn}
        payInFullAvailable={eligibility.payInFullAvailable}
        paymentPlanAvailable={eligibility.paymentPlanAvailable}
        reviewMode={reviewMode}
        initialPaymentQuery={payment || null}
      />
    );
    if (isNzEnrolmentProductAvailable()) {
      return checkout;
    }
    return (
      <>
        <p className="au-plan-notice page-shell" role="note">
          New Zealand weekly plan. The first payment is a weekday within 30
          days, and the bank account is authorised before you confirm. Pay in
          full is not offered.
        </p>
        {checkout}
      </>
    );
  }

  const config = getProviderExperienceConfig();

  if (isProviderSlugBlockedByDeployment(providerSlug)) {
    notFound();
  }

  const provider = getProviderBySlug(providerSlug);

  if (!provider) {
    notFound();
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

    redirect(
      `/providers/${provider.slug}/courses/${catalogueCourse.course.slug}/enrol`,
    );
  }

  const course = getCourseBySlug(provider.code, courseSlug);

  if (!course) {
    notFound();
  }

  const initialPaymentOption: EnrolmentPaymentOption =
    payment === "full" || payment === "afterpay" || payment === "plan"
      ? payment
      : "plan";

  return (
    <EnrolmentWizard
      provider={provider}
      course={course}
      initialPaymentOption={initialPaymentOption}
      legalApiBaseUrl={config.apiBaseUrl}
      studentPayProviderCode={config.providerCode}
    />
  );
}
