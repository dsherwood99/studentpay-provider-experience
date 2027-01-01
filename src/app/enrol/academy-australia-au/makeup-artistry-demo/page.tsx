"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "@/components/nz-enrolment/bela-au-checkout.module.css";

const sampleStudent = [
  ["Legal first name", "Alex"],
  ["Legal last name", "Example"],
  ["Date of birth", "15/06/1995"],
  ["Email", "alex@example.com"],
  ["Mobile number", "0491 570 006"],
  ["Street address", "1 Example Street"],
  ["Suburb", "Melbourne"],
  ["State", "VIC"],
  ["Postcode", "3000"],
  ["Country", "Australia"],
];

export default function AcademyAustralianCheckoutDemo() {
  const [paymentDate, setPaymentDate] = useState("");
  const [bankAuthorised, setBankAuthorised] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [complete, setComplete] = useState(false);

  return (
    <div className={styles.page} data-provider="academy-australia-nz">
      <div className={styles.layout}>
        <form
          className={styles.formColumn}
          onSubmit={(event) => {
            event.preventDefault();
            if (paymentDate && bankAuthorised && accepted) setComplete(true);
          }}
        >
          <nav className={styles.steps} aria-label="Checkout steps">
            <a href="#your-details">1. Your details</a>
            <a href="#repayment-date">2. Payment details</a>
            <a href="#bank-authorisation">3. Bank authorisation</a>
            <a href="#agreements">4. Agreements</a>
          </nav>

          <section id="your-details" className={styles.card}>
            <h2>Student details</h2>
            <p className={styles.copy}>This demo uses sample student details.</p>
            <div className={styles.pair}>
              {sampleStudent.map(([label, value]) => (
                <label key={label} className={styles.field}>
                  <span>{label}</span>
                  <input value={value} readOnly />
                </label>
              ))}
            </div>
          </section>

          <section id="repayment-date" className={styles.card}>
            <h2>Payment details</h2>
            <label className={styles.field}>
              <span>First weekly payment date</span>
              <input type="date" required value={paymentDate} disabled={complete}
                onChange={(event) => setPaymentDate(event.target.value)} />
            </label>
          </section>

          <section id="bank-authorisation" className={styles.card}>
            <h2>Bank authorisation</h2>
            <p className={styles.copy}>Simulate authorising a sample Australian bank account.</p>
            <button className={styles.button} type="button" disabled={!paymentDate || bankAuthorised}
              onClick={() => setBankAuthorised(true)}>
              {bankAuthorised ? "Demo authorisation complete" : "Simulate bank authorisation"}
            </button>
          </section>

          <section id="agreements" className={styles.card}>
            <h2>Agreements &amp; consent</h2>
            <details>
              <summary>Review the sample payment plan</summary>
              <p>AUD $1,200 total in 60 weekly instalments of AUD $20, with AUD $0 upfront.</p>
              <p>In a live checkout, the student reviews the enrolment and direct debit agreements before confirming.</p>
            </details>
            <div className={styles.consent}>
              <label>
                <input type="checkbox" required checked={accepted} disabled={complete}
                  onChange={(event) => setAccepted(event.target.checked)} />
                I have reviewed the sample payment plan.
              </label>
            </div>
            <button className={styles.button} type="submit"
              disabled={complete || !paymentDate || !bankAuthorised || !accepted}>
              Complete demo enrolment
            </button>
            {complete ? (
              <p role="status">Demo complete. No enrolment, bank authority or payment was created.</p>
            ) : null}
          </section>
        </form>

        <aside className={styles.summary} aria-label="Course summary">
          <p className="aa-script">Australia</p>
          <h1>Makeup Artistry Demo</h1>
          <p className={styles.price}>AUD $20.00/week</p>
          <dl>
            <div><dt>Course total</dt><dd>AUD $1,200.00</dd></div>
            <div><dt>Upfront payment</dt><dd>AUD $0.00</dd></div>
            <div><dt>Weekly repayments</dt><dd>60</dd></div>
          </dl>
          <p className={styles.copy}>Interactive demo. Bank authorisation and enrolment are simulated.</p>
          <Link href="/#academy-checkout-heading">Back to enrolment demos</Link>
        </aside>
      </div>
    </div>
  );
}
