import { notFound, redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { AcademyNzPlanPending } from "@/components/academy/AcademyNzPlanPending";
import { NzCourseCatalogue } from "@/components/nz-enrolment/CourseCatalogue";
import { NzCourseConfigurationUnavailable } from "@/components/nz-enrolment/CourseConfigurationUnavailable";
import { listAuthoritativeHostedCourses } from "@/lib/nz-enrolment/api-catalogue-overlay";
import { toPublicCourse } from "@/lib/nz-enrolment/courses";
import {
  isAcademyHostedNzCheckout,
  isNzCheckoutRouteEnabled,
} from "@/lib/nz-enrolment/environment";
import { isNzHostedReviewMode } from "@/lib/nz-enrolment/review-mode";
import { tenantCssVars } from "@/lib/nz-enrolment/presentation";
import { getNzTenantBySlug, toPublicTenant } from "@/lib/nz-enrolment/tenants";

type PageProps = {
  params: Promise<{ providerSlug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { providerSlug } = await params;
  if (!isNzCheckoutRouteEnabled(providerSlug)) {
    return isAcademyHostedNzCheckout(providerSlug)
      ? {
          title: "New Zealand | Academy Australia",
          robots: { index: false, follow: false },
        }
      : {};
  }
  const tenant = getNzTenantBySlug(providerSlug);
  if (!tenant) {
    return {};
  }
  return {
    title: `Choose your course | ${tenant.displayName}`,
    description: `Enrol in a ${tenant.displayName} course with a StudentPay NZ payment plan.`,
  };
}

export default async function NzProviderEnrolPage({ params }: PageProps) {
  const { providerSlug } = await params;
  if (!isNzCheckoutRouteEnabled(providerSlug)) {
    if (isAcademyHostedNzCheckout(providerSlug)) {
      return <AcademyNzPlanPending />;
    }
    notFound();
  }

  const tenant = getNzTenantBySlug(providerSlug);

  if (!tenant) {
    notFound();
  }

  const listed = await listAuthoritativeHostedCourses(tenant);
  if (listed.status === "unavailable") {
    return (
      <div style={tenantCssVars(toPublicTenant(tenant)) as CSSProperties}>
        <NzCourseConfigurationUnavailable tenant={toPublicTenant(tenant)} />
      </div>
    );
  }

  const courses = listed.courses;
  const overlayTenant = listed.tenant;
  if (courses.length === 1) {
    redirect(`/enrol/${overlayTenant.slug}/${courses[0].slug}`);
  }

  const publicTenant = toPublicTenant(overlayTenant);

  return (
    <div style={tenantCssVars(publicTenant) as CSSProperties}>
      <NzCourseCatalogue
        tenant={publicTenant}
        courses={courses.map(toPublicCourse)}
        reviewMode={isNzHostedReviewMode()}
      />
    </div>
  );
}
