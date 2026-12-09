import { ProviderNativeFooter } from "@/components/nz-enrolment/ProviderNativeFooter";
import { NzReviewBanner } from "@/components/nz-enrolment/ReviewBanner";
import {
  ACADEMY_NZ_DEMO_TENANT,
  isAcademyHostedNzCheckout,
  isNzEnrolmentProductAvailable,
} from "@/lib/nz-enrolment/environment";
import { isNzHostedReviewMode } from "@/lib/nz-enrolment/review-mode";
import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import { tenantCssVars, tenantFaviconPath, usesProviderNativeChrome } from "@/lib/nz-enrolment/presentation";
import { getNzTenantBySlug, toPublicTenant } from "@/lib/nz-enrolment/tenants";
import styles from "@/components/nz-enrolment/provider-chrome.module.css";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ providerSlug: string }>;
};

export async function generateMetadata({
  params,
}: LayoutProps): Promise<Metadata> {
  const { providerSlug } = await params;
  if (isAcademyHostedNzCheckout(providerSlug)) {
    return { robots: { index: false, follow: false } };
  }
  if (!isNzEnrolmentProductAvailable()) {
    return {};
  }
  const tenant = getNzTenantBySlug(providerSlug);
  if (!tenant) {
    return {};
  }
  if (tenant.slug === ACADEMY_NZ_DEMO_TENANT) {
    return { robots: { index: false, follow: false } };
  }
  const favicon = tenantFaviconPath(toPublicTenant(tenant));
  if (!favicon) {
    return {};
  }
  return {
    icons: {
      icon: [{ url: favicon, type: "image/png" }],
      shortcut: favicon,
      apple: favicon,
    },
  };
}

export default async function NzEnrolProviderLayout({
  children,
  params,
}: LayoutProps) {
  const { providerSlug } = await params;

  if (!isNzEnrolmentProductAvailable()) {
    return children;
  }

  const tenant = getNzTenantBySlug(providerSlug);
  if (!tenant) {
    return children;
  }

  const publicTenant = toPublicTenant(tenant);
  const reviewBanner = isNzHostedReviewMode() ? <NzReviewBanner /> : null;
  if (!usesProviderNativeChrome(publicTenant)) {
    return (
      <>
        {reviewBanner}
        {children}
      </>
    );
  }

  return (
      <div
        className={styles.frame}
        data-au-checkout={
          publicTenant.checkout.summaryPresentation === "course_card" ? "true" : undefined
        }
        style={tenantCssVars(publicTenant) as CSSProperties}
      >
      {reviewBanner}
      {tenant.slug === ACADEMY_NZ_DEMO_TENANT ? (
        <aside className="page-shell" aria-label="Production demo notice">
          StudentPay NZ production demo. Do not complete enrolment, set up a
          mandate, or make a payment unless instructed.
        </aside>
      ) : null}
      <div className={styles.main}>{children}</div>
      <ProviderNativeFooter tenant={publicTenant} />
    </div>
  );
}
