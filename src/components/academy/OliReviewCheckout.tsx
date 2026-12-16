"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { NzPaymentCalendar } from "@/components/nz-enrolment/NzPaymentCalendar";
import { academyFirstWeeklyWindow, selectedDateAllowed } from "@/lib/au-enrolment/academy-date";
import { addIsoDays, cadenceAdverb, cadenceIntervalDays, cadencePeriod, cadenceStudentLabel, cadenceTitle } from "@/lib/au-enrolment/cadence";
import styles from "@/components/nz-enrolment/bela-au-checkout.module.css";

type ReviewQuote = {
  courseName: string;
  kitIncluded?: boolean;
  kitLabel: string;
  schedule: {
    coursePriceCents: number;
    upfrontPaymentCents: number;
    weeklyAmountCents: number;
    numberOfInstallments: number;
    paymentFrequency?: string;
  };
  signingDate: string;
  initialDebitDate?: string | null;
  firstWeeklyDebitDate: string;
  firstWeeklyWindow?: {
    startIso?: string;
    endIso?: string;
    startLabel?: string;
    endLabel?: string;
    defaultWithinWindow?: boolean;
    policy?: string;
  } | null;
  provider?: {
    name?: string;
    listingPath?: string;
    support?: { email: string; phone: string } | null;
  };
  paymentPlanTerms?: {
    approved?: boolean;
    version?: string | null;
    lateFee?: { monthlyAmount: number; afterDays: number } | null;
    dishonourFee?: { amount: number; per: string } | null;
  };
  paymentPlanPreview?: {
    version: string;
    firstWeeklyDebitDate: string;
    initialDebitText: string;
    weeklyDebitText: string;
  } | null;
  agreements: { paymentPlan: string };
  paymentMethods?: {
    payInFull?: {
      available?: boolean;
      live?: boolean;
      amountCents?: number;
    };
  };
  reviewAgreement?: {
    version: string;
    title: string;
    approved: boolean;
    html: string;
    termsReviewUrl: string;
  } | null;
};

const STATES = ["NSW", "VIC", "QLD", "SA", "WA", "TAS", "NT", "ACT"] as const;

function money(cents: number) {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(cents / 100);
}

function displayDate(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : iso;
}

function longDate(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
}

function IsolatedHtml({ html }: { html: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const root = host.shadowRoot || host.attachShadow({ mode: "open" });
    root.innerHTML = html;
  }, [html]);
  return <div ref={hostRef} />;
}

function DocIcon() {
  return (
    <svg className={styles.docIcon} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" d="M7 3.5h7.2L19 8.2V20.5H7z" />
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" d="M14 3.8V8.2h4.3M9 12.5h6M9 16h6" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg className={styles.externalIcon} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M10 6h8v8M18 6 6 18" />
    </svg>
  );
}

export function OliReviewCheckout({
  quote,
  selectedDate,
  setSelectedDate,
}: {
  quote: ReviewQuote;
  selectedDate: string;
  setSelectedDate: (value: string) => void;
}) {
  const [openDoc, setOpenDoc] = useState<null | "plan" | "student">(null);
  const [method, setMethod] = useState<"payment_plan" | "pay_now">("payment_plan");
  const payNowCents = quote.paymentMethods?.payInFull?.amountCents;
  const payNowAmount = Number.isInteger(payNowCents) && (payNowCents || 0) > 0 ? payNowCents || 0 : null;
  const payingInFull = method === "pay_now" && payNowAmount != null;
  const weekly = money(quote.schedule.weeklyAmountCents);
  const adverb = cadenceAdverb(quote.schedule.paymentFrequency);
  const period = cadencePeriod(quote.schedule.paymentFrequency);
  const cadence = cadenceTitle(quote.schedule.paymentFrequency);
  const studentLabel = cadenceStudentLabel(quote.schedule.paymentFrequency);
  const monthly = adverb === "monthly";
  const hasInitialDebit = quote.schedule.upfrontPaymentCents > 0;
  const chosenDate = selectedDate || quote.firstWeeklyDebitDate;
  const dateAllowed = selectedDateAllowed(chosenDate, quote);
  const weeklyDate = dateAllowed ? chosenDate : quote.firstWeeklyDebitDate;
  const nextDebit = addIsoDays(weeklyDate, cadenceIntervalDays(quote.schedule.paymentFrequency));
  const initialDebitDate = quote.initialDebitDate || quote.signingDate;
  const listingPath = quote.provider?.listingPath || "/enrol/oli-au";
  const planVersion = quote.agreements.paymentPlan || quote.paymentPlanPreview?.version || "";
  const weeklyAgreementText = quote.paymentPlanPreview
    ? quote.paymentPlanPreview.weeklyDebitText.replace(
      longDate(quote.paymentPlanPreview.firstWeeklyDebitDate),
      longDate(weeklyDate)
    )
    : "";
  const dishonour = quote.paymentPlanTerms?.dishonourFee;
  const late = quote.paymentPlanTerms?.lateFee;
  const feeText = quote.paymentPlanTerms?.approved && dishonour && late
    ? `A $${dishonour.amount.toFixed(2)} dishonour fee may apply to a failed payment, and a $${late.monthlyAmount} monthly late fee may apply when a payment is more than ${late.afterDays} days overdue.`
    : "";

  return (
    <>
      <form className={styles.formColumn} onSubmit={(event) => event.preventDefault()}>
        <nav className={`${styles.card} ${styles.steps}`} aria-label="Checkout steps">
          <a href="#how-to-pay">1. Payment choice</a>
          <a href="#your-details">2. Your details</a>
          {payingInFull ? <a href="#agreements">3. Agreements</a> : <a href="#payment-details">3. Payment details</a>}
          {payingInFull ? <a href="#card-payment">4. Card payment</a> : <a href="#agreements">4. Agreements</a>}
        </nav>

        <section id="how-to-pay" className={styles.card}>
          <h2>How would you like to pay?</h2>
          <fieldset className={styles.choiceGrid}>
            <legend className={styles.choiceLegend}>How would you like to pay?</legend>
            {payNowAmount ? (
              <label className={styles.choiceCard} data-choice="pay-in-full" data-selected={payingInFull ? "true" : undefined}>
                <input type="radio" name="how-to-pay" checked={payingInFull} onChange={() => setMethod("pay_now")} />
                <span className={styles.choiceCardMain}>
                  <strong>Pay Now</strong>
                  <em>{money(payNowAmount)}</em>
                  <span className={styles.choiceCardBody}>One-off payment. No payment plan and no direct debit.</span>
                </span>
              </label>
            ) : null}
            <label className={styles.choiceCard} data-choice="payment-plan" data-selected={payingInFull ? undefined : "true"}>
              <input type="radio" name="how-to-pay" checked={!payingInFull} onChange={() => setMethod("payment_plan")} />
              <span className={styles.choiceCardMain}>
                <strong>Payment plan</strong>
                <em>{weekly}{monthly ? <span className={styles.choiceCardPeriod}> {studentLabel}</span> : <span className={styles.choiceCardPeriod}> per {period}</span>}</em>
                <span className={styles.choiceCardBody}>
                  {monthly ? `${quote.schedule.numberOfInstallments} payments. ${studentLabel}.` : `${quote.schedule.numberOfInstallments} ${adverb} payments.`}
                  {hasInitialDebit
                    ? ` Initial debit ${money(quote.schedule.upfrontPaymentCents)}, separate from the ${adverb} payments.`
                    : " No upfront payment."}
                </span>
                <small>Plan total {money(quote.schedule.coursePriceCents)}</small>
              </span>
            </label>
          </fieldset>
        </section>

        <section id="your-details" className={styles.card} aria-disabled="true">
          <h2>Student details</h2>
          <p className={styles.cardIntro}>This preview shows the enrolment form. Details are not collected or saved.</p>
          <div className={styles.pair}>
            <label className={styles.field} htmlFor="oli-firstName"><span>Legal first name</span>
              <input id="oli-firstName" disabled autoComplete="off" value="" />
            </label>
            <label className={styles.field} htmlFor="oli-lastName"><span>Legal last name</span>
              <input id="oli-lastName" disabled autoComplete="off" value="" />
            </label>
          </div>
          <label className={styles.field} htmlFor="oli-dateOfBirth"><span>Date of birth</span>
            <input id="oli-dateOfBirth" disabled type="text" placeholder="dd/mm/yyyy" autoComplete="off" value="" />
          </label>
          <label className={styles.field} htmlFor="oli-email"><span>Email</span>
            <input id="oli-email" disabled type="email" autoComplete="off" value="" />
          </label>
          <label className={styles.field} htmlFor="oli-mobile"><span>Mobile number</span>
            <input id="oli-mobile" disabled type="tel" autoComplete="off" placeholder="Australian mobile, such as 0412 345 678" value="" />
          </label>
          <label className={styles.field} htmlFor="oli-addressLine1"><span>Street address</span>
            <input id="oli-addressLine1" disabled autoComplete="off" value="" />
          </label>
          <label className={styles.field} htmlFor="oli-addressLine2"><span>Address line 2, if you have one</span>
            <input id="oli-addressLine2" disabled autoComplete="off" value="" />
          </label>
          <div className={styles.pair}>
            <label className={styles.field} htmlFor="oli-suburb"><span>Suburb</span>
              <input id="oli-suburb" disabled autoComplete="off" value="" />
            </label>
            <label className={styles.field} htmlFor="oli-state"><span>State</span>
              <select id="oli-state" disabled value="VIC">
                {STATES.map((state) => <option key={state} value={state}>{state}</option>)}
              </select>
            </label>
          </div>
          <div className={styles.pair}>
            <label className={styles.field} htmlFor="oli-postcode"><span>Postcode</span>
              <input id="oli-postcode" disabled inputMode="numeric" autoComplete="off" value="" />
            </label>
            <label className={styles.field} htmlFor="oli-country"><span>Country</span>
              <input id="oli-country" disabled value="Australia" />
            </label>
          </div>
        </section>

        {payingInFull ? null : <section id="payment-details" className={styles.card}>
          <h2>Payment details</h2>
          <p className={styles.cardIntro}>
            {hasInitialDebit
              ? `The initial debit of ${money(quote.schedule.upfrontPaymentCents)} is scheduled on ${displayDate(initialDebitDate)}, the Sydney signup date, once the plan is confirmed. It stays fixed when you choose another ${adverb} date.`
              : `There is no upfront payment. The first ${adverb} debit is the date selected below.`}
          </p>
          <div className={styles.paymentGrid}>
            <div role="group" aria-labelledby="firstPaymentDate-label">
              <p className={styles.dateLabel} id="firstPaymentDate-label">First {monthly ? studentLabel : adverb} debit</p>
              <p className={styles.dateHint}>
                The eight-day rule suggests {displayDate(quote.firstWeeklyDebitDate)}. The date you accept is the eligible day you select.
              </p>
              <p className={styles.selectedDate} aria-live="polite">
                <span>Selected date</span>
                <strong>{displayDate(weeklyDate)}</strong>
              </p>
              <p className={styles.dateHelp}>Highlighted dates can be selected. Choose another to change this date.</p>
              {!dateAllowed ? <p className={styles.error}>That date is outside the Sydney signing window. The quote keeps the suggested first {adverb} date.</p> : null}
            </div>
            <NzPaymentCalendar
              value={chosenDate}
              window={academyFirstWeeklyWindow(quote)}
              onChange={(value) => setSelectedDate(value)}
            />
          </div>
          <p className={styles.secureNote}>Secure payment setup powered by StudentPay.</p>
        </section>}

        <section id="agreements" className={styles.card}>
          <h2>Agreements & consent</h2>
          <p className={styles.cardIntro}>{payingInFull
            ? "Please review the enrolment terms before this one-off payment:"
            : "Please review the following documents before continuing:"}</p>
          <div className={styles.documents}>
            {payingInFull ? null : (
              <button type="button" className={styles.document} aria-haspopup="dialog" onClick={() => setOpenDoc("plan")}>
                <DocIcon />
                <span className={styles.docLabel}>Payment Plan Agreement</span>
              </button>
            )}
            {payingInFull ? null : (
              <a className={styles.document} href="https://www.studentpay.com.au/ddr-service-agreement" target="_blank" rel="noreferrer">
                <DocIcon />
                <span className={styles.docLabel}>Direct Debit Service Agreement</span>
                <ExternalIcon />
              </a>
            )}
            <button type="button" className={styles.document} aria-haspopup="dialog" onClick={() => setOpenDoc("student")}>
              <DocIcon />
              <span className={styles.docLabel}>OLI Student Agreement</span>
            </button>
            <a className={styles.document} href="https://www.studentpay.com.au/privacy-policy" target="_blank" rel="noreferrer">
              <DocIcon />
              <span className={styles.docLabel}>Privacy Policy</span>
              <ExternalIcon />
            </a>
          </div>
          {payingInFull || !feeText ? null : <p className={styles.copy}>{feeText}</p>}
          <p className={styles.copy}>
            OLI’s $50 administration fee is not part of these payments. If it applies, OLI handles it directly and StudentPay does not deduct it from a refund.
          </p>
          <div className={styles.consent}>
            <div className={styles.consentPanel}>
              <p className={styles.consentLead}>Your agreement is required</p>
              <label>
                <input type="checkbox" disabled checked={false} />
                <span>{payingInFull
                  ? "I have read the enrolment terms and privacy policy and authorise this Pay Now card payment. This does not create a payment plan."
                  : "I have read and agree to the agreements above and authorise StudentPay to administer my payment plan."}</span>
              </label>
            </div>
          </div>
        </section>

        {payingInFull ? (
          <section id="card-payment" className={styles.card}>
            <h2>Card payment</h2>
            <p className={styles.copy}>Card payment opens on the Online Learning Institute checkout once OLI approves the student agreement. No card details are collected in this review.</p>
            <p className={styles.selectedDate}><span>Amount payable</span><strong>{payNowAmount ? money(payNowAmount) : ""}</strong></p>
            <label className={styles.field} htmlFor="oli-card-name"><span>Name on card</span>
              <input id="oli-card-name" disabled autoComplete="off" value="" />
            </label>
            <label className={styles.field} htmlFor="oli-card-number"><span>Card number</span>
              <input id="oli-card-number" disabled autoComplete="off" value="" />
            </label>
            <div className={styles.pair}>
              <label className={styles.field} htmlFor="oli-card-expiry"><span>Expiry</span>
                <input id="oli-card-expiry" disabled autoComplete="off" value="" />
              </label>
              <label className={styles.field} htmlFor="oli-card-cvc"><span>CVC</span>
                <input id="oli-card-cvc" disabled autoComplete="off" value="" />
              </label>
            </div>
          </section>
        ) : (
          <section id="bank-authorisation" className={styles.card}>
            <h2>Bank authorisation</h2>
            <p className={styles.copy}>Bank authorisation opens when enrolments are enabled. No bank details are collected in this preview.</p>
            <label className={styles.field} htmlFor="oli-account-name"><span>Account name</span>
              <input id="oli-account-name" disabled autoComplete="off" value="" />
            </label>
            <div className={styles.pair}>
              <label className={styles.field} htmlFor="oli-bsb"><span>BSB</span>
                <input id="oli-bsb" disabled autoComplete="off" value="" />
              </label>
              <label className={styles.field} htmlFor="oli-account-number"><span>Account number</span>
                <input id="oli-account-number" disabled autoComplete="off" value="" />
              </label>
            </div>
          </section>
        )}

        <button className={`${styles.button} ${styles.finalButton}`} type="button" disabled>
          {payingInFull ? "Pay Now" : "Confirm enrolment"}
        </button>
        <p className={styles.copy}>This action stays off until enrolments are enabled.</p>
      </form>

      <aside className={styles.summary} aria-label="Course and repayment summary">
        <p className={styles.providerName}>{quote.provider?.name || "Online Learning Institute"}</p>
        <h1>{quote.courseName}</h1>
        {payingInFull ? (
          <>
            <p className={styles.price}>{payNowAmount ? money(payNowAmount) : ""}</p>
            <p className={styles.priceLabel}>Pay Now</p>
            <p className={styles.copy}>One-off payment. This does not create a payment plan or a direct debit.</p>
          </>
        ) : (
          <>
            <p className={styles.price}>{weekly}</p>
            <p className={styles.priceLabel}>{monthly ? studentLabel : `per ${period}`}</p>
            <dl>
              <div><dt>Course total</dt><dd>{money(quote.schedule.coursePriceCents)}</dd></div>
              {hasInitialDebit ? (
                <>
                  <div><dt>Initial debit</dt><dd>{money(quote.schedule.upfrontPaymentCents)}</dd></div>
                  <div><dt>Initial debit date</dt><dd>{displayDate(initialDebitDate)}</dd></div>
                </>
              ) : (
                <div><dt>Upfront payment</dt><dd>{money(0)}</dd></div>
              )}
              <div><dt>{monthly ? studentLabel : `${cadence} payments`}</dt><dd>{quote.schedule.numberOfInstallments} × {weekly}</dd></div>
              <div><dt>First {monthly ? studentLabel : adverb} debit</dt><dd>{displayDate(weeklyDate)}</dd></div>
              {nextDebit ? <div><dt>Next debit</dt><dd>{displayDate(nextDebit)}</dd></div> : null}
              {quote.kitIncluded ? <div><dt>Kit</dt><dd>{quote.kitLabel}</dd></div> : null}
            </dl>
            <p className={styles.copy}>{hasInitialDebit
              ? `The initial debit is included in the course total. ${cadence} payments start on the selected date.`
              : `There is no upfront payment. ${cadence} payments start on the selected date.`}</p>
          </>
        )}
        {quote.provider?.support ? (
          <p className={styles.copy}>
            <a href={`mailto:${quote.provider.support.email}`}>{quote.provider.support.email}</a>
            <br />
            <a href={`tel:${quote.provider.support.phone.replace(/[^\d+]/g, "")}`}>{quote.provider.support.phone}</a>
          </p>
        ) : null}
        <Link href={listingPath}>Back to courses</Link>
      </aside>

      {openDoc ? (
        <div className={styles.dialogBackdrop} role="presentation" onClick={() => setOpenDoc(null)}>
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-label={openDoc === "plan" ? "Payment Plan Agreement" : "OLI Student Agreement"}
            onClick={(event) => event.stopPropagation()}
          >
            {openDoc === "plan" ? (
              <div className={styles.dialogBody}>
                <h2>Payment Plan Agreement{planVersion ? ` ${planVersion}` : ""}</h2>
                <p>Awaiting use at enrolment. Nothing on this page is signed.</p>
                {quote.paymentPlanPreview ? (
                  <>
                    {quote.paymentPlanPreview.initialDebitText ? <p>{quote.paymentPlanPreview.initialDebitText}</p> : null}
                    <p>{weeklyAgreementText}</p>
                  </>
                ) : (
                  <p>
                    {hasInitialDebit
                      ? `Initial debit ${money(quote.schedule.upfrontPaymentCents)} on ${displayDate(initialDebitDate)}. First ${adverb} debit ${displayDate(weeklyDate)}.`
                      : `${quote.schedule.numberOfInstallments} ${adverb} payments of ${weekly}. No upfront payment. First ${adverb} debit ${displayDate(weeklyDate)}.`}
                  </p>
                )}
                {feeText ? <p>{feeText}</p> : null}
              </div>
            ) : (
              <div className={styles.dialogBody}>
                <h2>{quote.reviewAgreement?.title || "OLI Student Agreement"}</h2>
                <p>Version {quote.reviewAgreement?.version || "OLI-AU-2026-12-15-v2"}. Awaiting approval. This preview cannot be signed.</p>
                {quote.reviewAgreement?.html ? <IsolatedHtml html={quote.reviewAgreement.html} /> : null}
                <p>
                  <a href={quote.reviewAgreement?.termsReviewUrl || "https://enrol.academyaustralia.com/enrol/oli-au/terms"}>
                    Frozen OLI full terms
                  </a>
                </p>
              </div>
            )}
            <button type="button" className={styles.dialogClose} onClick={() => setOpenDoc(null)}>Close</button>
          </div>
        </div>
      ) : null}
    </>
  );
}
