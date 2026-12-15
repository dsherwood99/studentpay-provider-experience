import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import styles from "@/components/nz-enrolment/bela-au-checkout.module.css";

const pageStyle = {
  "--checkout-background": "#F9F7F3",
  "--checkout-ink": "#1C1C1C",
  "--checkout-muted": "#5c534e",
  "--checkout-accent": "#2C67C9",
} as CSSProperties;

const VERSION = "OLI-TERMS-2025-12-23";
const EXPECTED_HASH = "b5ae4df7c21fdd1ea5596408369b22d9c499375635c61e27ec131a1ab870b80a";

export const metadata = {
  title: { absolute: "Frozen terms | Online Learning Institute" },
  robots: { index: false, follow: false },
};

export default function OliFrozenTermsPage() {
  const text = readFileSync(join(process.cwd(), "src/content/oli-terms-2025-12-23.txt"), "utf8");
  const hash = createHash("sha256").update(text, "utf8").digest("hex");
  if (hash !== EXPECTED_HASH) {
    return (
      <article>
        <h1>Frozen terms unavailable</h1>
        <p>This review copy does not match the saved OLI terms hash, so it is not shown.</p>
      </article>
    );
  }

  return (
    <div className={styles.page} data-provider="hosted-au" data-shared-au-checkout="" style={pageStyle}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/enrol/oli-au" className={styles.brandName}>Online Learning Institute</Link>
          <p className={styles.powered}>
            <Image src="/studentpay/studentpay-mark.jpg" alt="" width={1024} height={768} className={styles.poweredMark} />
            <span>Powered by StudentPay</span>
          </p>
        </div>
      </header>
      <article style={{ width: "min(760px, calc(100% - 32px))", margin: "24px auto 48px" }}>
        <h1>Frozen OLI full terms</h1>
        <p>
          Version {VERSION}. SHA-256 {hash}. This is the copy read on 11 December 2026 from the terms page last updated on 23 December 2025. It is not the live website, and opening it does not approve or sign an enrolment.
        </p>
        <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{text}</pre>
      </article>
    </div>
  );
}
