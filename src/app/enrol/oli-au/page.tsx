import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { HostedCatalogueGroups } from "@/components/courses/HostedCatalogueGroups";
import styles from "@/components/nz-enrolment/bela-au-checkout.module.css";
import { listHostedAuCourses } from "@/lib/au-enrolment/academy-course-list";

const pageStyle = {
  "--checkout-background": "#F9F7F3",
  "--checkout-ink": "#1C1C1C",
  "--checkout-muted": "#5c534e",
  "--checkout-action": "#2C67C9",
  "--checkout-accent": "#2C67C9",
} as CSSProperties;

export const metadata = {
  title: { absolute: "Online Learning Institute" },
  robots: { index: false, follow: false },
};

export default async function OliAustraliaCoursesPage() {
  const listed = await listHostedAuCourses({ reviewProvider: "OLI" });
  if (listed.status !== "ready" || listed.providerCode !== "OLI") {
    return (
      <main>
        <h1>Online Learning Institute</h1>
        <p>
          This address is not a verified OLI Australia hostname, so no course is offered and nothing can be submitted.
        </p>
        <p>
          The weekly-plan catalogue is ready to appear on enrol.onlinelearninginstitute.com.au once that hostname is added to the OLI provider configuration.
        </p>
      </main>
    );
  }

  return (
    <div className={styles.page} data-provider="hosted-au" data-shared-au-checkout="" style={pageStyle}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <span className={styles.brandName}>{listed.providerName}</span>
          <p className={styles.powered}>
            <Image src="/studentpay/studentpay-mark.jpg" alt="" width={1024} height={768} className={styles.poweredMark} />
            <span>Powered by StudentPay</span>
          </p>
        </div>
      </header>
      <main style={{ width: "min(1440px, calc(100% - 40px))", margin: "24px auto 48px" }}>
        <h1>{listed.providerName}</h1>
        <p>
          <strong>{listed.courses.length} {listed.courses.length === 1 ? "course" : "courses"}.</strong>{" "}
          A payment plan can be reviewed here. Signing stays closed until the provider terms are approved.
        </p>
        <p><Link href="/enrol/oli-au/terms">Frozen OLI full terms</Link></p>
        <HostedCatalogueGroups courses={listed.courses} categoryColour={listed.categoryColour} />
      </main>
    </div>
  );
}
