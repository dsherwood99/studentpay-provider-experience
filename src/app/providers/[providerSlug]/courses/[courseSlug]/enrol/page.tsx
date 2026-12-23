import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AuEnrolmentCheckout } from "@/components/au-enrolment/AuEnrolmentCheckout";
import { NzApiEnrolPage } from "@/components/nz-api-demo/NzApiEnrolPage";
import { CatalogueUnavailable } from "@/components/courses/CatalogueUnavailable";
import { CatalogueEnrolmentForm } from "@/components/enrolment/CatalogueEnrolmentForm";
import { getCourseBySlug } from "@/config/courses";
import { getProviderBySlug } from "@/config/providers";
import {
  getAuPaymentPlanCourseForProvider,
  isAuPaymentPlanRouteEnabled,
} from "@/lib/au-enrolment/courses";
import { isCatalogueProvider } from "@/lib/provider-experience/catalogue";
import { getCatalogueCourse } from "@/lib/provider-experience/catalogue-server";
import { isAcademyProductionDemo } from "@/lib/provider-experience/checkout";
import { isProviderSlugBlockedByDeployment } from "@/lib/provider-experience/provider-bindings";
import {
  isNzApiDemoCourse,
  isNzApiDemoRouteEnabled,
  NZ_API_DEMO_COURSE_NAME,
} from "@/lib/nz-api-demo/course";

type SandboxEnrolPageProps = {
  params: Promise<{
    providerSlug: string;
    courseSlug: string;
  }>;
  searchParams: Promise<{
    payment?: string;
    dda?: string;
  }>;
};

export async function generateMetadata({
  params,
}: SandboxEnrolPageProps): Promise<Metadata> {
  const { providerSlug, courseSlug } = await params;
  if (isNzApiDemoCourse(providerSlug, courseSlug)) {
    return {
      title: `${NZ_API_DEMO_COURSE_NAME} enrolment`,
      description:
        "Academy Australia New Zealand Enrolment Integration demonstration.",
      robots: { index: false, follow: false },
    };
  }

  const course = getAuPaymentPlanCourseForProvider(providerSlug, courseSlug);

  if (!course) {
    return {};
  }

  return {
    title: `${course.title} enrolment`,
    description:
      "Academy Australia weekly plan demonstration. This page does not create an enrolment.",
    robots: { index: false, follow: false },
  };
}

export default async function SandboxEnrolPage({
  params,
  searchParams,
}: SandboxEnrolPageProps) {
  const { providerSlug, courseSlug } = await params;
  const { payment, dda } = await searchParams;

  if (isAcademyProductionDemo() && providerSlug !== "academy-australia") {
    notFound();
  }

  if (isProviderSlugBlockedByDeployment(providerSlug)) {
    notFound();
  }

  const provider = getProviderBySlug(providerSlug);
  const auPaymentPlanCourse = provider
    ? getAuPaymentPlanCourseForProvider(provider.slug, courseSlug)
    : undefined;

  if (provider && auPaymentPlanCourse) {
    if (!isAuPaymentPlanRouteEnabled(provider.slug)) {
      notFound();
    }

    return (
      <AuEnrolmentCheckout
        provider={provider}
        course={auPaymentPlanCourse}
      />
    );
  }

  if (provider && isNzApiDemoCourse(provider.slug, courseSlug)) {
    if (!isNzApiDemoRouteEnabled(provider.slug)) {
      notFound();
    }
    return <NzApiEnrolPage dda={dda} payment={payment} />;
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
      <CatalogueEnrolmentForm
        provider={provider}
        course={catalogueCourse.course}
      />
    );
  }

  const course = provider
    ? getCourseBySlug(provider.code, courseSlug)
    : undefined;

  if (!provider || !course) {
    redirect("/");
  }

  const query =
    payment === "full" || payment === "afterpay" || payment === "plan"
      ? `?payment=${payment}`
      : "";

  redirect(`/providers/${provider.slug}/courses/${course.slug}${query}`);
}
