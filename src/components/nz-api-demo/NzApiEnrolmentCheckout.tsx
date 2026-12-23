"use client";

import { type FormEvent, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Stripe, StripeElements } from "@stripe/stripe-js";
import { PayInFullCardForm } from "@/components/nz-enrolment/PayInFullCardForm";
import type { HostedProviderStudentAgreement } from "@/lib/nz-enrolment/hosted-agreement";
import { confirmPayInFullElementsPayment } from "@/lib/nz-enrolment/pay-in-full-stripe";
import {
  NZ_API_DEMO_COURSE_CODE,
  NZ_API_DEMO_COURSE_NAME,
  NZ_API_DEMO_COURSE_PATH,
  NZ_API_DEMO_INSTALMENT_COUNT,
  NZ_API_DEMO_INSTALMENT_CENTS,
  NZ_API_DEMO_PRICE_CENTS,
  formatNzdCents,
} from "@/lib/nz-api-demo/course";

type PaymentOption = "payment_plan" | "pay_in_full";

type NzApiEnrolmentCheckoutProps = {
  defaultFirstPaymentDate: string;
  submissionsOpen: boolean;
  agreement: HostedProviderStudentAgreement | null;
};

const studentFields = [
  ["firstName", "First name", "Given name"],
  ["lastName", "Last name", "Family name"],
  ["email", "Email", "name@example.com"],
  ["mobile", "Mobile", "021 000 0000"],
  ["dateOfBirth", "Date of birth", "YYYY-MM-DD"],
  ["addressLine1", "Street address", "Street address"],
  ["suburb", "Suburb", "Suburb"],
  ["city", "City", "City"],
  ["region", "Region", "Auckland"],
  ["postcode", "Postcode", "1010"],
] as const;

type FieldName = (typeof studentFields)[number][0];

export function NzApiEnrolmentCheckout({
  defaultFirstPaymentDate,
  submissionsOpen,
  agreement,
}: NzApiEnrolmentCheckoutProps) {
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("payment_plan");
  const [fields, setFields] = useState<Record<FieldName, string>>({
    firstName: "",
    lastName: "",
    email: "",
    mobile: "",
    dateOfBirth: "",
    addressLine1: "",
    suburb: "",
    city: "",
    region: "",
    postcode: "",
  });
  const [firstPaymentDate, setFirstPaymentDate] = useState(defaultFirstPaymentDate);
  const [acceptedAgreement, setAcceptedAgreement] = useState(false);
  const [acceptedPlan, setAcceptedPlan] = useState(false);
  const [acceptedDebit, setAcceptedDebit] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [informationConfirmed, setInformationConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [setupUrl, setSetupUrl] = useState<string | null>(null);
  const [setupComplete, setSetupComplete] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const stripeApiRef = useRef<{ stripe: Stripe; elements: StripeElements } | null>(null);

  const planSummary = useMemo(() => {
    if (paymentOption === "pay_in_full") {
      return `Pay ${formatNzdCents(NZ_API_DEMO_PRICE_CENTS)} upfront.`;
    }
    return `No upfront payment, then ${NZ_API_DEMO_INSTALMENT_COUNT} weekly payments of ${formatNzdCents(NZ_API_DEMO_INSTALMENT_CENTS)}.`;
  }, [paymentOption]);

  function update(name: FieldName, value: string) {
    setFields((current) => ({ ...current, [name]: value }));
  }

  async function createEnrolment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/studentpay/nz-api-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentOption,
          firstPaymentDate,
          student: fields,
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        setMessage(body?.error?.message || "Enrolment could not be started.");
        return;
      }
      if (paymentOption === "payment_plan") {
        setSetupUrl(body.setup_url || null);
        if (!body.setup_url) {
          setMessage("Direct Debit setup is not available for this enrolment.");
        }
        return;
      }
      setClientSecret(body.card_payment?.client_secret || null);
      setPublishableKey(body.card_payment?.publishable_key || null);
      if (!body.card_payment?.client_secret) {
        setMessage("Card payment is not available for this enrolment.");
      }
    } catch {
      setMessage("Enrolment could not be started.");
    } finally {
      setSubmitting(false);
    }
  }

  async function refreshSetup() {
    const response = await fetch("/api/studentpay/nz-api-demo/status");
    const body = await response.json();
    if (!response.ok) {
      setMessage(body?.error?.message || "Could not refresh Direct Debit status.");
      return;
    }
    setSetupComplete(body.setup_complete === true);
    if (body.setup_complete !== true) {
      setMessage("Direct Debit setup is not complete yet.");
    } else {
      setMessage(null);
    }
  }

  async function confirmEnrolment() {
    setSubmitting(true);
    setMessage(null);
    try {
      if (paymentOption === "pay_in_full") {
        const api = stripeApiRef.current;
        if (!api || !clientSecret) {
          setMessage("Card payment is still loading.");
          return;
        }
        const result = await confirmPayInFullElementsPayment({
          stripe: api.stripe,
          elements: api.elements,
          clientSecret,
          returnUrl: window.location.href,
        });
        if (result.error || result.paymentIntent?.status !== "succeeded") {
          setMessage(result.error?.message || "Card payment was not completed.");
          return;
        }
      }

      const response = await fetch("/api/studentpay/nz-api-demo/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentPlanAccepted: acceptedPlan,
          informationConfirmed,
          privacyConsentAccepted: acceptedPrivacy,
          providerStudentAgreementAccepted: acceptedAgreement,
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        setMessage(body?.error?.message || "Enrolment could not be confirmed.");
        return;
      }
      setConfirmation(
        body.already_confirmed
          ? "This enrolment was already confirmed."
          : "Enrolment confirmed.",
      );
    } catch {
      setMessage("Enrolment could not be confirmed.");
    } finally {
      setSubmitting(false);
    }
  }

  const canConfirm =
    informationConfirmed &&
    acceptedPrivacy &&
    acceptedAgreement &&
    (paymentOption === "pay_in_full" || (acceptedPlan && acceptedDebit && setupComplete));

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
            Academy Australia checkout for {NZ_API_DEMO_COURSE_CODE}. {planSummary}{" "}
            There are no student administration fees, interest, or additional
            charges.
          </p>
        </div>
      </section>

      <section className="simple-course-body">
        <div className="page-shell au-plan-enrol__layout">
          <p className="au-plan-notice" role="note">
            <strong>New Zealand Enrolment Integration (API).</strong> This page
            uses the StudentPay New Zealand API. Live submission stays closed
            until the owner approves a restricted production test.
          </p>

          <form className="au-plan-enrol__layout" onSubmit={createEnrolment} noValidate>
            <article className="simple-course-card">
              <span className="simple-course-card__label">Payment option</span>
              <h2>Choose how to pay</h2>
              <label className="au-plan-check">
                <input
                  type="radio"
                  name="paymentOption"
                  checked={paymentOption === "pay_in_full"}
                  onChange={() => setPaymentOption("pay_in_full")}
                />
                <span>Pay upfront — {formatNzdCents(NZ_API_DEMO_PRICE_CENTS)}</span>
              </label>
              <label className="au-plan-check">
                <input
                  type="radio"
                  name="paymentOption"
                  checked={paymentOption === "payment_plan"}
                  onChange={() => setPaymentOption("payment_plan")}
                />
                <span>
                  Interest-free payment plan — {NZ_API_DEMO_INSTALMENT_COUNT} weekly
                  payments of {formatNzdCents(NZ_API_DEMO_INSTALMENT_CENTS)}
                </span>
              </label>
            </article>

            <article className="simple-course-card">
              <span className="simple-course-card__label">Student details</span>
              <h2>Who is enrolling</h2>
              <div className="au-plan-fields">
                {studentFields.map(([name, label, placeholder]) => (
                  <label key={name}>
                    {label}
                    <input
                      type="text"
                      name={name}
                      value={fields[name]}
                      placeholder={placeholder}
                      autoComplete="off"
                      onChange={(event) => update(name, event.target.value)}
                    />
                  </label>
                ))}
                {paymentOption === "payment_plan" ? (
                  <label>
                    First weekly payment
                    <input
                      type="date"
                      name="firstPaymentDate"
                      value={firstPaymentDate}
                      onChange={(event) => setFirstPaymentDate(event.target.value)}
                    />
                  </label>
                ) : null}
              </div>
            </article>

            <article className="simple-course-card">
              <span className="simple-course-card__label">Verified plan</span>
              <h2>{NZ_API_DEMO_COURSE_NAME}</h2>
              <p>{planSummary}</p>
              <div className="au-plan-facts">
                <dl>
                  <div>
                    <dt>Course price</dt>
                    <dd>{formatNzdCents(NZ_API_DEMO_PRICE_CENTS)}</dd>
                  </div>
                  <div>
                    <dt>Currency</dt>
                    <dd>NZD</dd>
                  </div>
                  {paymentOption === "payment_plan" ? (
                    <>
                      <div>
                        <dt>Upfront payment</dt>
                        <dd>{formatNzdCents(0)}</dd>
                      </div>
                      <div>
                        <dt>Weekly instalment</dt>
                        <dd>{formatNzdCents(NZ_API_DEMO_INSTALMENT_CENTS)}</dd>
                      </div>
                    </>
                  ) : null}
                </dl>
              </div>
            </article>

            <article className="simple-course-card">
              <span className="simple-course-card__label">Agreement</span>
              <h2>New Zealand agreements</h2>
              {agreement ? (
                <>
                  <p>
                    {agreement.title}. Version {agreement.version}. This is the
                    approved New Zealand Student Agreement.
                  </p>
                  <div
                    className="au-plan-agreement"
                    dangerouslySetInnerHTML={{ __html: agreement.html }}
                  />
                </>
              ) : (
                <p>
                  The approved New Zealand Student Agreement is loaded from
                  StudentPay when this demonstration is configured. The Australian
                  agreement is not used.
                </p>
              )}
              <p>
                <a href="/api/studentpay/nz-api-demo/legal?kind=student-agreement">
                  Open the New Zealand Student Agreement
                </a>
                {" · "}
                <a href="/api/studentpay/nz-api-demo/legal?kind=direct-debit">
                  Open the Direct Debit Service Agreement
                </a>
                {" · "}
                <a href="/api/studentpay/nz-api-demo/legal?kind=payment-plan">
                  Open the Payment Plan Agreement
                </a>
              </p>
              <label className="au-plan-check">
                <input
                  type="checkbox"
                  checked={acceptedAgreement}
                  onChange={(event) => setAcceptedAgreement(event.target.checked)}
                />
                <span>I have read and agree to the New Zealand Student Agreement.</span>
              </label>
              {paymentOption === "payment_plan" ? (
                <>
                  <label className="au-plan-check">
                    <input
                      type="checkbox"
                      checked={acceptedPlan}
                      onChange={(event) => setAcceptedPlan(event.target.checked)}
                    />
                    <span>I have read and agree to the StudentPay Payment Plan Agreement.</span>
                  </label>
                  <label className="au-plan-check">
                    <input
                      type="checkbox"
                      checked={acceptedDebit}
                      onChange={(event) => setAcceptedDebit(event.target.checked)}
                    />
                    <span>I have read and agree to the Direct Debit Service Agreement.</span>
                  </label>
                </>
              ) : null}
              <label className="au-plan-check">
                <input
                  type="checkbox"
                  checked={acceptedPrivacy}
                  onChange={(event) => setAcceptedPrivacy(event.target.checked)}
                />
                <span>I consent to the StudentPay privacy notice.</span>
              </label>
              <label className="au-plan-check">
                <input
                  type="checkbox"
                  checked={informationConfirmed}
                  onChange={(event) => setInformationConfirmed(event.target.checked)}
                />
                <span>I confirm the student details are correct.</span>
              </label>
            </article>

            <article className="simple-course-card">
              <span className="simple-course-card__label">
                {paymentOption === "payment_plan" ? "Bank authorisation" : "Card payment"}
              </span>
              <h2>
                {paymentOption === "payment_plan"
                  ? "GoCardless Direct Debit"
                  : "Pay upfront by card"}
              </h2>
              <p>
                {paymentOption === "payment_plan"
                  ? "Direct Debit Authorisation uses the established New Zealand GoCardless integration. No initial payment is collected on this plan."
                  : "The upfront payment uses the existing New Zealand card integration."}
              </p>
              {setupUrl ? (
                <>
                  <iframe
                    title="Direct Debit authorisation"
                    src={setupUrl}
                    className="au-plan-agreement"
                    style={{ width: "100%", minHeight: "32rem", border: 0 }}
                  />
                  <button
                    type="button"
                    className="button button--secondary"
                    onClick={() => void refreshSetup()}
                  >
                    Check Direct Debit status
                  </button>
                  {setupComplete ? <p role="status">Direct Debit setup is complete.</p> : null}
                </>
              ) : null}
              {clientSecret && publishableKey ? (
                <PayInFullCardForm
                  clientSecret={clientSecret}
                  publishableKey={publishableKey}
                  disabled={submitting}
                  onReady={(api) => {
                    stripeApiRef.current = api;
                  }}
                  onError={(error) => setMessage(error)}
                />
              ) : null}
            </article>

            <article className="simple-course-card">
              <h2>
                {submissionsOpen
                  ? "Submit this New Zealand enrolment"
                  : "This demonstration is not open for live enrolment"}
              </h2>
              {submitting ? <p role="status">Working on the enrolment.</p> : null}
              {confirmation ? <p role="status">{confirmation}</p> : null}
              {message ? <p role="alert">{message}</p> : null}
              {!setupUrl && !clientSecret ? (
                <button
                  type="submit"
                  className={`button button--primary${submissionsOpen ? "" : " au-plan-disabled"}`}
                  disabled={submitting}
                >
                  {submissionsOpen ? "Continue" : "Enrolment submission is closed"}
                </button>
              ) : (
                <button
                  type="button"
                  className="button button--primary"
                  disabled={!canConfirm || submitting || Boolean(confirmation)}
                  onClick={() => void confirmEnrolment()}
                >
                  Confirm enrolment
                </button>
              )}
            </article>
          </form>
        </div>
      </section>
    </div>
  );
}
