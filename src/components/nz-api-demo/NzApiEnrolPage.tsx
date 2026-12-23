import type { CSSProperties } from "react";
import Link from "next/link";
import { NzApiAccessForm } from "@/components/nz-api-demo/NzApiAccessForm";
import { NzEnrolmentCheckout } from "@/components/nz-enrolment/EnrolmentCheckout";
import { toPublicCourse } from "@/lib/nz-enrolment/courses";
import { resolveAuthoritativeHostedCourseBySlug } from "@/lib/nz-enrolment/api-catalogue-overlay";
import { resolveHostedPayInFullEligibility } from "@/lib/nz-enrolment/pay-in-full";
import { tenantCssVars } from "@/lib/nz-enrolment/presentation";
import { getNzTenantBySlug, toPublicTenant } from "@/lib/nz-enrolment/tenants";
import { nzApiDemoProductionReady } from "@/lib/nz-api-demo/access";
import { nzApiDemoAccessGranted } from "@/lib/nz-api-demo/access-session";
import {
  NZ_API_DEMO_COURSE_NAME,
  NZ_API_DEMO_COURSE_PATH,
  NZ_API_DEMO_COURSE_SLUG,
  NZ_API_DEMO_TENANT_SLUG,
} from "@/lib/nz-api-demo/course";

type NzApiEnrolPageProps = {
  dda?: string;
  payment?: string;
};

export async function NzApiEnrolPage({ dda, payment }: NzApiEnrolPageProps) {
  const productionReady = nzApiDemoProductionReady();
  const accessGranted = productionReady ? await nzApiDemoAccessGranted() : false;

  return (
    <div className="simple-course-page au-plan-enrol">
      <section className="simple-course-hero">
        <div className="page-shell">
          <div className="simple-course-hero__breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href={NZ_API_DEMO_COURSE_PATH}>{NZ_API_DEMO_COURSE_NAME}</Link>
            <span>/</span>
            <span>Enrol</span>
          </div>
          <p className="aa-script aa-script--on-coral">New Zealand plan</p>
          <h1>Enrol in {NZ_API_DEMO_COURSE_NAME}</h1>
          <p>
            Academy Australia Enrolment Integration for the NZD $5.00 production
            demonstration. Pay upfront or choose the interest-free payment plan.
          </p>
        </div>
      </section>

      <section className="simple-course-body">
        <div className="page-shell">
          {!productionReady ? (
            <article className="simple-course-card">
              <span className="simple-course-card__label">Production enrolment</span>
              <h2>Production enrolment is not configured on this host</h2>
              <p>
                This demonstration uses the New Zealand production enrolment
                service. It stays closed until the Academy host has the
                production NZ API, Academy NZ provider key, session secret, and
                internal access code.
              </p>
            </article>
          ) : !accessGranted ? (
            <NzApiAccessForm />
          ) : (
            <NzApiProductionCheckout dda={dda} payment={payment} />
          )}
        </div>
      </section>
    </div>
  );
}

async function NzApiProductionCheckout({
  dda,
  payment,
}: NzApiEnrolPageProps) {
  const tenant = getNzTenantBySlug(NZ_API_DEMO_TENANT_SLUG);
  if (!tenant) {
    return (
      <article className="simple-course-card">
        <h2>Enrolment options unavailable</h2>
        <p>The Academy New Zealand provider is not available on this host.</p>
      </article>
    );
  }

  const resolved = await resolveAuthoritativeHostedCourseBySlug(
    tenant,
    NZ_API_DEMO_COURSE_SLUG,
  );
  if (resolved.status !== "ok") {
    return (
      <article className="simple-course-card">
        <h2>Enrolment options unavailable</h2>
        <p>
          The production course Makeup Artistry — NZ Demo could not be loaded
          from the New Zealand enrolment service.
        </p>
      </article>
    );
  }

  const publicTenant = toPublicTenant(resolved.tenant);
  const eligibility = resolveHostedPayInFullEligibility({
    tenant: resolved.tenant,
    course: resolved.course,
  });
  const ddaReturn = dda === "return" || dda === "cancelled" ? dda : null;

  return (
    <div style={tenantCssVars(publicTenant) as CSSProperties}>
      <NzEnrolmentCheckout
        tenant={publicTenant}
        course={toPublicCourse(resolved.course)}
        ddaReturn={ddaReturn}
        payInFullAvailable={eligibility.payInFullAvailable}
        paymentPlanAvailable={eligibility.paymentPlanAvailable}
        initialPaymentQuery={payment || null}
      />
    </div>
  );
}
