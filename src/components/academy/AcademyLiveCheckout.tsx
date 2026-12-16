"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BankSourceCapture, type BankCaptureHandle } from "@/components/academy/BankSourceCapture";
import { OliReviewCheckout } from "@/components/academy/OliReviewCheckout";
import { NzPaymentCalendar } from "@/components/nz-enrolment/NzPaymentCalendar";
import { getProviderBySlug } from "@/config/providers";
import {
  ACADEMYAU_AGREEMENT_HASH,
  ACADEMYAU_AGREEMENT_VERSION,
} from "@/lib/au-enrolment/agreement";
import { academyFirstWeeklyWindow, selectedDateAllowed } from "@/lib/au-enrolment/academy-date";
import { addIsoDays, cadenceAdverb, cadenceIntervalDays, cadencePeriod, cadenceStudentLabel, cadenceTitle } from "@/lib/au-enrolment/cadence";
import { createPinchCardToken } from "@/lib/provider-experience/pinch-capture";
import {
  clearedCheckoutForMethodChange,
  planConfirmationReady,
  visibleLivePayNowOffer,
  visiblePayInFullOffer,
} from "@/lib/au-enrolment/academy-payment-choice";
import { checkoutLogoSrc } from "@/lib/au-enrolment/checkout-brand";
import styles from "@/components/nz-enrolment/bela-au-checkout.module.css";

const ACADEMY_LIVE_HOSTS = new Set([
  "www.academyaustralia.com",
  "academyaustralia.com",
  "enrol.academyaustralia.com",
]);

function academyLiveHost(hostname: string) {
  return ACADEMY_LIVE_HOSTS.has(hostname);
}

type Quote = {
  ok: true;
  provider?: {
    code: string;
    name: string;
    logoUrl?: string;
    listingPath: string;
    checkoutSegment: string;
    colours: { background: string; text: string; primary: string; accent: string };
    support?: { email: string; phone: string } | null;
  };
  paymentPlanTerms?: {
    approved?: boolean;
    version?: string | null;
    lateFee?: { monthlyAmount: number; afterDays: number } | null;
    dishonourFee?: { amount: number; per: string } | null;
  };
  notifications?: { recipients: string[]; delivery: string };
  liveCapture?: boolean;
  coursePath: string;
  courseName: string;
  agreementTitle?: string;
  agreementHtml?: string;
  kitIncluded?: boolean;
  kitLabel: string;
  reviewAgreement?: {
    version: string;
    title: string;
    approved: boolean;
    html: string;
    termsReviewUrl: string;
  } | null;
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
  paymentPlanPreview?: {
    version: string;
    initialDebitDate: string;
    firstWeeklyDebitDate: string;
    initialDebitText: string;
    weeklyDebitText: string;
  } | null;
  firstWeeklyWindow?: {
    startIso?: string;
    endIso?: string;
    startLabel?: string;
    endLabel?: string;
    defaultWithinWindow?: boolean;
    policy?: string;
  } | null;
  signingReady?: boolean;
  signingBlockers?: string[];
  agreements: {
    provider: { version?: string; documentHash?: string; approved?: boolean; reason?: string };
    paymentPlan: string;
    directDebit: string;
  };
  publishableKey?: string;
  paymentMethods?: {
    plan?: {
      totalCents?: number;
      upfrontCents?: number;
      weeklyCents?: number;
      installments?: number;
    };
    payInFull?: {
      available?: boolean;
      live?: boolean;
      sandbox?: boolean;
      amountCents?: number;
      processor?: string;
      label?: string;
    };
  };
};

type EnrolmentResponse = {
  ok?: boolean;
  activated?: boolean;
  message?: string;
  enrolment_id?: string;
  recovery_token?: string;
  errors?: Record<string, string>;
  agreement?: { html?: string | null; document_hash?: string | null };
  salesforce?: { opportunity_id?: string | null; stage?: string | null };
  enrolment_reference?: string | null;
  payment_id?: string | null;
  charged?: boolean;
  subscription_id?: string | null;
  processor?: string | null;
  amount_cents?: number | null;
  confirmed?: boolean;
  pending?: boolean;
  declined?: boolean;
  outcome?: string;
  email_status?: string | null;
  payment_status?: string | null;
  opportunity_id?: string | null;
  pinch?: { status?: string | null };
  schedule?: { upfrontPaymentCents?: number; firstPaymentDate?: string };
};

const STATES = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "NT", "ACT"] as const;
const NAME = /^[A-Za-z][A-Za-z .'-]{0,79}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE = /^(?:\+?61|0)4\d{8}$/;
const FIELD_ORDER = [
  "firstName",
  "lastName",
  "dateOfBirth",
  "email",
  "mobile",
  "addressLine1",
  "addressLine2",
  "suburb",
  "state",
  "postcode",
  "firstPaymentDate",
] as const;

function visibleFieldErrors(fields: {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  mobile: string;
  addressLine1: string;
  addressLine2: string;
  suburb: string;
  state: string;
  postcode: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const today = new Date().toISOString().slice(0, 10);
  if (!NAME.test(fields.firstName.trim().replace(/\s+/g, " "))) {
    errors.firstName = "Enter the student’s legal first name.";
  }
  if (!NAME.test(fields.lastName.trim().replace(/\s+/g, " "))) {
    errors.lastName = "Enter the student’s legal last name.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.dateOfBirth) || fields.dateOfBirth >= today) {
    errors.dateOfBirth = "Enter a valid date of birth.";
  }
  if (!EMAIL.test(fields.email.trim())) errors.email = "Enter a valid student email.";
  if (!MOBILE.test(fields.mobile.replace(/[\s()-]/g, ""))) {
    errors.mobile = "Enter an Australian mobile number, such as 0412 345 678.";
  }
  if (fields.addressLine1.trim().length < 3) errors.addressLine1 = "Enter the street address.";
  if (fields.suburb.trim().length < 2) errors.suburb = "Enter the suburb.";
  if (!STATES.includes(fields.state as (typeof STATES)[number])) errors.state = "Select a state or territory.";
  if (!/^\d{4}$/.test(fields.postcode.trim())) errors.postcode = "Enter a 4-digit postcode.";
  return errors;
}

function money(cents: number) {
  return new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(cents / 100);
}

function payNowLabel(cents: number) {
  const amount = cents % 100 === 0
    ? new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 }).format(cents / 100)
    : money(cents);
  return `Pay ${amount} & enrol`;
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

function FieldError({ name, errors }: { name: string; errors: Record<string, string> }) {
  if (!errors[name]) return null;
  return <p className={styles.error} id={`${name}-error`}>{errors[name]}</p>;
}

function Mark({ required = false, optional = false }: { required?: boolean; optional?: boolean }) {
  if (required) return <abbr className={styles.requiredMark} title="required"> *</abbr>;
  if (optional) return <span className={styles.optional}> (optional)</span>;
  return null;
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
    timeZone: "UTC"
  }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
}

function blockerLabel(code: string) {
  const labels: Record<string, string> = {
    hosted_enrolment_not_enabled: "Hosted enrolment is not switched on for this provider.",
    catalogue_not_enabled: "The provider catalogue switch is still off.",
    student_agreement_not_approved: "The provider student agreement is not approved.",
    payment_plan_terms_not_approved: "The StudentPay payment-plan terms for this provider are not approved. Academy’s late-fee clause is not used.",
    notification_recipient_not_approved: "No approved provider notification recipient is configured.",
    review_only: "This review cannot accept a signature, capture a bank account, activate a plan, or email the provider.",
  };
  return labels[code] || code;
}

function storageKey(coursePath: string) {
  return `academy-live:${coursePath}`;
}

function cardResult(done: EnrolmentResponse) {
  return done.processor === "pinch-card"
    || done.processor === "labelled-fixture"
    || done.outcome === "confirmed"
    || done.outcome === "pending"
    || done.outcome === "uncertain";
}

function resultHeading(done: EnrolmentResponse) {
  if (done.outcome === "uncertain" || done.pinch?.status === "uncertain" || done.pinch?.status === "review") {
    return cardResult(done) ? "Card payment not confirmed" : "Payment plan not confirmed";
  }
  if (cardResult(done)) return done.confirmed ? "Pay Now confirmed" : "Card payment pending";
  return done.activated ? "Payment plan confirmed" : "Enrolment saved";
}

function resultCopy(done: EnrolmentResponse) {
  if (done.outcome === "uncertain" || done.pinch?.status === "uncertain" || done.pinch?.status === "review") {
    return cardResult(done)
      ? "The card payment is not confirmed. Returning checks this payment and does not start another charge."
      : "The payment plan is not confirmed. Returning checks this enrolment and does not start another plan.";
  }
  if (cardResult(done)) {
    return done.confirmed
      ? "The card payment is confirmed. No payment plan or subscription was created. Returning shows this enrolment and does not charge the card again."
      : "The card payment is pending. Confirmation waits until Pinch accepts it. Returning shows this payment and does not create a second charge.";
  }
  return done.activated
    ? "The payment plan is confirmed. Returning shows this enrolment and does not create a second plan."
    : "The enrolment is saved. Activation is still pending, and returning does not create a second plan.";
}

export function AcademyLiveCheckout({
  courseSlug,
  expectedSegment = "academy-australia-au",
}: {
  courseSlug: string;
  expectedSegment?: string;
}) {
  const captureRef = useRef<BankCaptureHandle>(null);
  const submitLock = useRef(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [fields, setFields] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    email: "",
    mobile: "",
    addressLine1: "",
    addressLine2: "",
    suburb: "",
    state: "",
    postcode: "",
  });
  const [selectedDate, setSelectedDate] = useState("");
  const [method, setMethod] = useState<"payment_plan" | "pay_in_full">("payment_plan");
  const [card, setCard] = useState({ cardholderName: "", cardNumber: "", expiry: "", cvc: "" });
  const [openDoc, setOpenDoc] = useState<null | "plan" | "student">(null);
  const [enrolmentId, setEnrolmentId] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [recoveryToken, setRecoveryToken] = useState("");
  const [documentHash, setDocumentHash] = useState("");
  const [planHtml, setPlanHtml] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<EnrolmentResponse | null>(null);

  useEffect(() => {
    const key = crypto.randomUUID().replace(/-/g, "");
    setIdempotencyKey(key);
    let cancelled = false;
    const review = expectedSegment === "oli-au" ? "&review=oli" : "";
    void fetch(`/api/studentpay/au-enrolments?course=${encodeURIComponent(courseSlug)}${review}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json() as Quote & { ok?: boolean; message?: string };
        if (cancelled) return;
        if (!response.ok || body.ok !== true) {
          setQuoteError(body.message || "The course price could not be confirmed. Nothing was submitted.");
          return;
        }
        const segmentMatches = body.provider?.checkoutSegment === expectedSegment;
        const academyQuote = !body.provider || body.provider.code === "ACADEMYAU" || expectedSegment === "academy-australia-au";
        if (!segmentMatches || (academyQuote && !body.agreementHtml) || (!academyQuote && !body.schedule)) {
          setQuoteError("This course is not available on this address. Nothing was submitted.");
          return;
        }
        if (
          body.provider?.code === "ACADEMYAU" &&
          (body.agreements.provider.version !== ACADEMYAU_AGREEMENT_VERSION ||
            body.agreements.provider.documentHash !== ACADEMYAU_AGREEMENT_HASH)
        ) {
          setQuoteError("The agreement on this page does not match the approved Academy agreement. Nothing was submitted.");
          return;
        }
        setQuote(body);
        setSelectedDate((current) => (
          current && selectedDateAllowed(current, body) && current !== body.firstWeeklyDebitDate
            ? current
            : body.firstWeeklyDebitDate
        ));
        const saved = sessionStorage.getItem(storageKey(body.coursePath));
        if (!saved) return;
        const parsed = JSON.parse(saved) as {
          idempotencyKey?: string;
          method?: "payment_plan" | "pay_in_full";
          enrolmentId?: string;
          recoveryToken?: string;
          documentHash?: string;
          planHtml?: string;
          selectedDate?: string;
          payNowPending?: boolean;
          payNowResume?: boolean;
          planResume?: boolean;
          result?: EnrolmentResponse;
          fields?: typeof fields;
        };
        if (parsed.method === "pay_in_full" || parsed.method === "payment_plan") setMethod(parsed.method);
        const restorePlan = parsed.method !== "pay_in_full";
        if (parsed.idempotencyKey) setIdempotencyKey(parsed.idempotencyKey);
        const resumePayNow = parsed.payNowResume === true || parsed.payNowPending === true;
        if (resumePayNow && parsed.idempotencyKey && body.paymentMethods?.payInFull?.amountCents) {
          const status = await fetch("/api/studentpay/au-enrolments", {
            method: "POST",
            headers: { "content-type": "application/json", "idempotency-key": parsed.idempotencyKey },
            body: JSON.stringify({
              coursePath: body.coursePath,
              paymentOption: "pay_now",
              amountCents: body.paymentMethods.payInFull.amountCents,
              paymentPlanAccepted: false,
              directDebitServiceAgreementAccepted: false,
              providerAgreementVersion: body.agreements.provider.version,
              providerAgreementHash: body.agreements.provider.documentHash,
              ...(parsed.fields || {}),
            }),
          });
          const resumed = await status.json() as EnrolmentResponse;
          if (!cancelled && (resumed.payment_id || resumed.outcome === "uncertain" || resumed.outcome === "pending" || resumed.outcome === "confirmed") && resumed.subscription_id == null) {
            setDone(resumed);
          } else if (!cancelled && parsed.result?.enrolment_id) {
            setDone(parsed.result);
          }
        }
        if (!resumePayNow && parsed.planResume && parsed.enrolmentId && parsed.recoveryToken) {
          const status = await fetch(`/api/studentpay/au-enrolments?id=${encodeURIComponent(parsed.enrolmentId)}`, {
            headers: { "x-enrolment-recovery": parsed.recoveryToken },
            cache: "no-store",
          });
          const resumed = await status.json() as EnrolmentResponse;
          if (!cancelled && resumed.enrolment_id) setDone(resumed);
          else if (!cancelled && parsed.result?.enrolment_id) setDone(parsed.result);
        }
        if (restorePlan && parsed.enrolmentId) setEnrolmentId(parsed.enrolmentId);
        if (restorePlan && parsed.recoveryToken) setRecoveryToken(parsed.recoveryToken);
        if (restorePlan && parsed.documentHash) setDocumentHash(parsed.documentHash);
        if (restorePlan && parsed.planHtml) setPlanHtml(parsed.planHtml);
        if (parsed.selectedDate && selectedDateAllowed(parsed.selectedDate, body)) {
          setSelectedDate(parsed.selectedDate);
        }
        if (parsed.fields) {
          setFields((current) => ({
            ...current,
            ...parsed.fields,
            addressLine2: parsed.fields?.addressLine2 || "",
          }));
        }
      })
      .catch(() => {
        if (!cancelled) setQuoteError("The course price could not be confirmed. Nothing was submitted.");
      });
    return () => {
      cancelled = true;
    };
  }, [courseSlug, expectedSegment]);

  function remember(next: {
    enrolmentId?: string;
    recoveryToken?: string;
      documentHash?: string;
      planHtml?: string;
      selectedDate?: string;
      payNowPending?: boolean;
      payNowResume?: boolean;
      planResume?: boolean;
      result?: EnrolmentResponse;
    }) {
    if (!quote) return;
    const payNowResume = next.payNowResume === true || next.payNowPending === true;
    sessionStorage.setItem(storageKey(quote.coursePath), JSON.stringify({
      idempotencyKey,
      method,
      enrolmentId: next.enrolmentId ?? enrolmentId,
      recoveryToken: next.recoveryToken ?? recoveryToken,
      documentHash: next.documentHash ?? documentHash,
      planHtml: next.planHtml ?? planHtml,
      selectedDate: next.selectedDate ?? selectedDate,
      payNowPending: payNowResume,
      payNowResume,
      planResume: next.planResume === true,
      result: next.result,
      fields,
    }));
  }

  async function post(extra: Record<string, unknown>) {
    if (!quote || quote.signingReady === false) return null;
    const response = await fetch("/api/studentpay/au-enrolments", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": idempotencyKey,
        ...(recoveryToken ? { "x-enrolment-recovery": recoveryToken } : {}),
      },
      body: JSON.stringify({
        coursePath: quote.coursePath,
        ...fields,
        addressLine2: fields.addressLine2,
        firstPaymentDate: selectedDate || quote.firstWeeklyDebitDate,
        abilityToRepay: "",
        providerAgreementVersion: quote.agreements.provider.version,
        providerAgreementHash: quote.agreements.provider.documentHash,
        enrolmentId: enrolmentId || undefined,
        ...extra,
      }),
    });
    return { status: response.status, body: await response.json() as EnrolmentResponse };
  }

  function showFieldErrors(errors: Record<string, string>) {
    setFieldErrors(errors);
    const first = FIELD_ORDER.find((name) => errors[name]);
    if (!first) return;
    document.getElementById(first)?.focus();
    document.getElementById(`${first}-error`)?.scrollIntoView({ block: "center" });
  }

  async function reviewPlan() {
    if (!quote || busy || submitLock.current) return;
    const localErrors = visibleFieldErrors(fields);
    if (Object.keys(localErrors).length > 0) {
      showFieldErrors(localErrors);
      setMessage("Check the fields marked below. Nothing was submitted.");
      return;
    }
    submitLock.current = true;
    setBusy(true);
    setMessage("");
    setFieldErrors({});
    try {
      const result = await post({});
      if (!result) return;
      const apiErrors = result.body.errors || {};
      if (Object.keys(apiErrors).length > 0) {
        if (apiErrors.firstPaymentDate) {
          setDocumentHash("");
          setPlanHtml("");
          setAccepted(false);
        }
        showFieldErrors(apiErrors);
        setMessage("Check the fields marked below. Nothing was submitted.");
        return;
      }
      setMessage("Payment plan prepared. It is not signed, activated, or debited. Accept the agreements, then enrol.");
      const hash = result.body.agreement?.document_hash || "";
      if (!hash || !result.body.agreement?.html) {
        setMessage(result.body.message || "The payment plan was not prepared. No plan was created.");
        return;
      }
      setEnrolmentId(result.body.enrolment_id || enrolmentId);
      setRecoveryToken(result.body.recovery_token || recoveryToken);
      setDocumentHash(hash);
      setPlanHtml(result.body.agreement.html);
      setOpenDoc("plan");
      remember({
        enrolmentId: result.body.enrolment_id,
        recoveryToken: result.body.recovery_token,
        documentHash: hash,
        planHtml: result.body.agreement.html,
      });
    } catch {
      setMessage("The payment plan was not prepared. No plan was created.");
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }

  async function sign() {
    if (!quote || busy || submitLock.current || !documentHash) return;
    if (!accepted) {
      setMessage("Accept the agreements before you enrol. Nothing was submitted.");
      document.getElementById("consent")?.focus();
      return;
    }
    submitLock.current = true;
    setBusy(true);
    setMessage("Submitting");
    try {
      const captured = await captureRef.current?.tokenise();
      if (!captured?.ok) {
        setMessage(captured?.message || "The bank account was not tokenised. No plan was created.");
        return;
      }
      const result = await post({
        documentHash,
        paymentPlanAccepted: true,
        directDebitServiceAgreementAccepted: true,
        sourceToken: captured.token,
      });
      if (!result) return;
      if (result.body.recovery_token) setRecoveryToken(result.body.recovery_token);
      const planUncertain = result.body.pinch?.status === "uncertain" || result.body.pinch?.status === "review";
      if (result.body.activated === true || result.body.salesforce?.opportunity_id || planUncertain) {
        remember({
          enrolmentId: result.body.enrolment_id,
          recoveryToken: result.body.recovery_token || recoveryToken,
          planResume: true,
          result: result.body,
        });
        setDone(result.body);
        return;
      }
      setMessage(result.body.message || "Enrolment was not completed. No further plan was created.");
    } catch {
      setMessage("Enrolment could not be confirmed. You can try again with the same details. No second plan is created.");
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }

  const host = typeof window === "undefined" ? null : window.location.hostname;
  const productionHost = host == null || (
    quote
      ? quote.liveCapture === true && academyLiveHost(host)
      : expectedSegment === "academy-australia-au" && academyLiveHost(host)
  );
  const providerName = quote?.provider?.name || (expectedSegment === "oli-au" ? "Online Learning Institute" : "Academy Australia");
  const listingPath = quote?.provider?.listingPath || (expectedSegment === "oli-au" ? "/enrol/oli-au" : "/providers/academy-australia/courses");
  const supportEmail = quote?.provider?.code === "ACADEMYAU"
    ? getProviderBySlug("academy-australia")?.supportEmail
    : "";
  const academyBrand = quote?.provider?.code === "ACADEMYAU" || (!quote && expectedSegment === "academy-australia-au");
  const shell = {
    productionHost,
    reviewOnly: quote?.signingReady === false || (!quote && expectedSegment === "oli-au"),
    providerName,
    listingPath,
    logoUrl: checkoutLogoSrc(quote?.provider?.logoUrl, academyBrand ? "/providers/academy-australia/academy-australia-logo.png" : ""),
    colours: quote?.provider?.colours,
    academy: academyBrand,
  };

  if (quoteError) {
    return (
      <CheckoutShell {...shell}>
        <section className={styles.card}>
          <h1>This course is not available</h1>
          <p className={styles.copy}>{quoteError}</p>
          <Link href={listingPath}>Back to courses</Link>
        </section>
      </CheckoutShell>
    );
  }

  if (!quote) {
    return (
      <CheckoutShell {...shell}>
        <p className={styles.copy}>Loading the course price.</p>
      </CheckoutShell>
    );
  }

  if (quote.signingReady === false) {
    return (
      <CheckoutShell {...shell}>
        <OliReviewCheckout quote={quote} selectedDate={selectedDate} setSelectedDate={setSelectedDate} />
      </CheckoutShell>
    );
  }

  if (done) {
    return (
      <CheckoutShell {...shell}>
        <section className={styles.card}>
          <h1>{resultHeading(done)}</h1>
          <p className={styles.copy}>{resultCopy(done)}</p>
          <dl>
            <div><dt>Reference</dt><dd>{done.enrolment_reference || done.enrolment_id || done.payment_id}</dd></div>
            {done.payment_id ? <div><dt>Payment</dt><dd>{done.payment_id}</dd></div> : null}
            {(done.salesforce?.opportunity_id || done.opportunity_id) ? <div><dt>Salesforce</dt><dd>{done.salesforce?.opportunity_id || done.opportunity_id}</dd></div> : null}
            {cardResult(done) ? null : (done.schedule?.upfrontPaymentCents ?? quote.schedule.upfrontPaymentCents) > 0 ? (
              <>
                <div><dt>Initial debit</dt><dd>{money(done.schedule?.upfrontPaymentCents ?? quote.schedule.upfrontPaymentCents)} on {displayDate(quote.initialDebitDate || quote.signingDate)}</dd></div>
                <div><dt>First {cadenceAdverb(quote.schedule.paymentFrequency)} debit</dt><dd>{displayDate(done.schedule?.firstPaymentDate || selectedDate || quote.firstWeeklyDebitDate)}</dd></div>
              </>
            ) : <div><dt>First {cadenceAdverb(quote.schedule.paymentFrequency)} debit</dt><dd>{displayDate(done.schedule?.firstPaymentDate || selectedDate || quote.firstWeeklyDebitDate)}</dd></div>}
          </dl>
          {cardResult(done) || done.activated ? null : <p className={styles.copy}>A debit does not start until StudentPay confirms this enrolment.</p>}
        </section>
      </CheckoutShell>
    );
  }

  const weekly = money(quote.schedule.weeklyAmountCents);
  const adverb = cadenceAdverb(quote.schedule.paymentFrequency);
  const period = cadencePeriod(quote.schedule.paymentFrequency);
  const cadence = cadenceTitle(quote.schedule.paymentFrequency);
  const studentLabel = cadenceStudentLabel(quote.schedule.paymentFrequency);
  const monthly = adverb === "monthly";
  const firstDebit = selectedDate || quote.firstWeeklyDebitDate;
  const nextDebit = addIsoDays(firstDebit, cadenceIntervalDays(quote.schedule.paymentFrequency));
  const captureKey = productionHost && (quote.publishableKey || "").startsWith("pk_live_")
    ? quote.publishableKey || ""
    : "";
  const livePayNow = visibleLivePayNowOffer(quote.paymentMethods, productionHost);
  const payInFull = livePayNow || visiblePayInFullOffer(quote.paymentMethods, productionHost);
  const payingInFull = payInFull != null && method === "pay_in_full";
  const planReady = planConfirmationReady({
    detailsValid: Object.keys(visibleFieldErrors(fields)).length === 0,
    dateAllowed: selectedDateAllowed(selectedDate || quote.firstWeeklyDebitDate, quote),
    documentHash,
    accepted,
    captureReady: Boolean(captureKey),
  });

  function selectMethod(next: "payment_plan" | "pay_in_full") {
    if (next === method) return;
    const cleared = clearedCheckoutForMethodChange();
    setMethod(next);
    setDocumentHash(cleared.documentHash);
    setPlanHtml(cleared.planHtml);
    setAccepted(cleared.accepted);
    setMessage(cleared.message);
    setEnrolmentId(cleared.enrolmentId);
    setRecoveryToken(cleared.recoveryToken);
    setOpenDoc(null);
    if (quote) {
      sessionStorage.setItem(storageKey(quote.coursePath), JSON.stringify({
        idempotencyKey,
        method: next,
        enrolmentId: "",
        recoveryToken: "",
        documentHash: "",
        planHtml: "",
        selectedDate,
        fields,
      }));
    }
  }

  async function payNow() {
    if (!quote || !payInFull || busy || submitLock.current) return;
    const localErrors = visibleFieldErrors(fields);
    if (Object.keys(localErrors).length > 0) {
      showFieldErrors(localErrors);
      setMessage("Check the fields marked below. Nothing was submitted.");
      return;
    }
    if (!accepted) {
      setMessage("Accept the enrolment terms before you pay. Nothing was charged.");
      document.getElementById("consent")?.focus();
      return;
    }
    const cardKey = livePayNow
      ? ((quote.publishableKey || "").startsWith("pk_live_") ? quote.publishableKey || "" : "")
      : ((quote.publishableKey || "").startsWith("pk_test_") ? quote.publishableKey || "" : "");
    if (!cardKey) {
      setMessage(livePayNow
        ? "Card capture is not available for this checkout. Nothing was charged."
        : "Sandbox card capture is not configured on this preview. Nothing was charged.");
      return;
    }
    submitLock.current = true;
    setBusy(true);
    setMessage("Submitting");
    try {
      const cardToken = await createPinchCardToken({
        publishableKey: cardKey,
        cardholderName: card.cardholderName,
        cardNumber: card.cardNumber,
        expiry: card.expiry,
        cvc: card.cvc,
      });
      const result = await post({
        paymentOption: "pay_now",
        amountCents: payInFull.amountCents,
        cardToken,
        paymentPlanAccepted: false,
        directDebitServiceAgreementAccepted: false,
      });
      if (!result) return;
      if (result.body.outcome === "setup") {
        setMessage(result.body.message || "The card could not be set up. Nothing was charged. Check the card details and try again.");
        return;
      }
      if (result.body.outcome === "uncertain") {
        remember({ enrolmentId: result.body.enrolment_id || "", payNowResume: true, result: result.body });
        setDone(result.body);
        return;
      }
      if (result.body.declined) {
        setMessage(result.body.message || "The card payment was declined. Nothing was enrolled.");
        return;
      }
      if ((result.body.pending || result.body.confirmed) && result.body.subscription_id == null) {
        remember({ enrolmentId: result.body.enrolment_id || "", payNowResume: true, result: result.body });
        setDone(result.body);
        return;
      }
      setMessage(result.body.message || "The card payment was not completed. Nothing further was submitted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The card payment was not completed. Nothing was charged.");
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }

  return (
    <CheckoutShell {...shell}>
        <form
          className={styles.formColumn}
          onSubmit={(event) => {
            event.preventDefault();
            if (payingInFull) void payNow();
            else void sign();
          }}
        >
          <nav className={`${styles.card} ${styles.steps}`} aria-label="Checkout steps">
            <a href="#how-to-pay">1. Payment choice</a>
            <a href="#your-details">2. Your details</a>
            {payingInFull ? <a href="#agreements">3. Enrolment terms</a> : <a href="#repayment-date">3. Payment details</a>}
            {payingInFull ? <a href="#one-off-payment">4. One-off payment</a> : <a href="#agreements">4. Agreement</a>}
          </nav>

          <section id="how-to-pay" className={styles.card}>
            <h2>How would you like to pay?</h2>
            <fieldset className={styles.choiceGrid}>
              <legend className={styles.choiceLegend}>How would you like to pay?</legend>
              {payInFull ? (
                <label className={styles.choiceCard} data-choice="pay-in-full" data-selected={payingInFull ? "true" : undefined}>
                  <input type="radio" name="how-to-pay" checked={payingInFull} onChange={() => selectMethod("pay_in_full")} />
                  <span className={styles.choiceCardMain}>
                    <strong>Pay Now</strong>
                    <em>{money(payInFull.amountCents || 0)}</em>
                    <span className={styles.choiceCardBody}>One-off payment. {payInFull.label}</span>
                  </span>
                </label>
              ) : productionHost ? (
                <label className={styles.choiceCard} data-choice="pay-in-full">
                  <input type="radio" name="how-to-pay" disabled aria-describedby="pay-in-full-unavailable" />
                  <span className={styles.choiceCardMain}>
                    <strong>Pay in full</strong>
                    <em>{money(quote.schedule.coursePriceCents)}</em>
                    <span id="pay-in-full-unavailable" className={styles.choiceCardBody}>One-off payment. Currently unavailable.</span>
                  </span>
                </label>
              ) : null}
              <label className={styles.choiceCard} data-choice="payment-plan" data-selected={payingInFull ? undefined : "true"}>
                <input type="radio" name="how-to-pay" checked={!payingInFull} onChange={() => selectMethod("payment_plan")} />
                <span className={styles.choiceCardMain}>
                  <strong>Payment plan</strong>
                  <em>{weekly}{monthly ? <span className={styles.choiceCardPeriod}> {studentLabel}</span> : <span className={styles.choiceCardPeriod}> per {period}</span>}</em>
                  <span className={styles.choiceCardBody}>
                    {monthly ? `${quote.schedule.numberOfInstallments} payments. ${studentLabel}.` : `${quote.schedule.numberOfInstallments} ${adverb} payments.`}
                    {quote.schedule.upfrontPaymentCents > 0
                      ? ` Upfront instalment ${money(quote.schedule.upfrontPaymentCents)}, separate from paying in full.`
                      : " No upfront instalment."}
                  </span>
                  <small>Plan total {money(quote.schedule.coursePriceCents)}</small>
                </span>
              </label>
            </fieldset>
          </section>

          {enrolmentId && !payingInFull ? (
            <p className={styles.recoveryNote} role="status">
              This checkout was restored. Continuing uses the same enrolment and does not create a second plan.
            </p>
          ) : null}

          <section id="your-details" className={styles.card}>
            <h2>Student details</h2>
            {Object.keys(fieldErrors).length > 0 ? (
              <p className={styles.error} role="alert">Check the fields marked below. Nothing was submitted.</p>
            ) : null}
            <div className={styles.pair}>
              <label className={styles.field} htmlFor="firstName"><span>Legal first name<Mark required /></span>
                <input id="firstName" required autoComplete="given-name" aria-invalid={Boolean(fieldErrors.firstName)} aria-describedby={fieldErrors.firstName ? "firstName-error" : undefined} value={fields.firstName} onChange={(event) => setFields({ ...fields, firstName: event.target.value })} />
                <FieldError name="firstName" errors={fieldErrors} />
              </label>
              <label className={styles.field} htmlFor="lastName"><span>Legal last name<Mark required /></span>
                <input id="lastName" required autoComplete="family-name" aria-invalid={Boolean(fieldErrors.lastName)} aria-describedby={fieldErrors.lastName ? "lastName-error" : undefined} value={fields.lastName} onChange={(event) => setFields({ ...fields, lastName: event.target.value })} />
                <FieldError name="lastName" errors={fieldErrors} />
              </label>
            </div>
            <label className={styles.field} htmlFor="dateOfBirth"><span>Date of birth<Mark required /></span>
              <input id="dateOfBirth" required type="date" autoComplete="bday" aria-invalid={Boolean(fieldErrors.dateOfBirth)} aria-describedby={fieldErrors.dateOfBirth ? "dateOfBirth-error" : undefined} value={fields.dateOfBirth} onChange={(event) => setFields({ ...fields, dateOfBirth: event.target.value })} />
              <FieldError name="dateOfBirth" errors={fieldErrors} />
            </label>
            <label className={styles.field} htmlFor="email"><span>Email<Mark required /></span>
              <input id="email" required type="email" autoComplete="email" inputMode="email" aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? "email-error" : undefined} value={fields.email} onChange={(event) => setFields({ ...fields, email: event.target.value })} />
              <FieldError name="email" errors={fieldErrors} />
            </label>
            <label className={styles.field} htmlFor="mobile"><span>Mobile number<Mark required /></span>
              <input id="mobile" required type="tel" autoComplete="tel" inputMode="tel" aria-invalid={Boolean(fieldErrors.mobile)} aria-describedby={fieldErrors.mobile ? "mobile-error" : "mobile-hint"} value={fields.mobile} onChange={(event) => setFields({ ...fields, mobile: event.target.value })} />
              <p className={styles.copy} id="mobile-hint">Australian mobile, such as 0412 345 678.</p>
              <FieldError name="mobile" errors={fieldErrors} />
            </label>
            <label className={styles.field} htmlFor="addressLine1"><span>Street address<Mark required /></span>
              <input id="addressLine1" required autoComplete="address-line1" aria-invalid={Boolean(fieldErrors.addressLine1)} aria-describedby={fieldErrors.addressLine1 ? "addressLine1-error" : undefined} value={fields.addressLine1} onChange={(event) => setFields({ ...fields, addressLine1: event.target.value })} />
              <FieldError name="addressLine1" errors={fieldErrors} />
            </label>
            <label className={styles.field} htmlFor="addressLine2"><span>Address line 2<Mark optional /></span>
              <input id="addressLine2" autoComplete="address-line2" aria-invalid={Boolean(fieldErrors.addressLine2)} aria-describedby={fieldErrors.addressLine2 ? "addressLine2-error" : undefined} value={fields.addressLine2} onChange={(event) => setFields({ ...fields, addressLine2: event.target.value })} />
              <FieldError name="addressLine2" errors={fieldErrors} />
            </label>
            <div className={styles.pair}>
              <label className={styles.field} htmlFor="suburb"><span>Suburb<Mark required /></span>
                <input id="suburb" required autoComplete="address-level2" aria-invalid={Boolean(fieldErrors.suburb)} aria-describedby={fieldErrors.suburb ? "suburb-error" : undefined} value={fields.suburb} onChange={(event) => setFields({ ...fields, suburb: event.target.value })} />
                <FieldError name="suburb" errors={fieldErrors} />
              </label>
              <label className={styles.field} htmlFor="state"><span>State<Mark required /></span>
                <select id="state" required value={fields.state} autoComplete="address-level1" aria-invalid={Boolean(fieldErrors.state)} aria-describedby={fieldErrors.state ? "state-error" : undefined} onChange={(event) => setFields({ ...fields, state: event.target.value })}>
                  <option value="">Select</option>
                  {STATES.map((state) => <option key={state} value={state}>{state}</option>)}
                </select>
                <FieldError name="state" errors={fieldErrors} />
              </label>
            </div>
            <div className={styles.pair}>
              <label className={styles.field} htmlFor="postcode"><span>Postcode<Mark required /></span>
                <input id="postcode" required inputMode="numeric" autoComplete="postal-code" aria-invalid={Boolean(fieldErrors.postcode)} aria-describedby={fieldErrors.postcode ? "postcode-error" : undefined} value={fields.postcode} onChange={(event) => setFields({ ...fields, postcode: event.target.value })} />
                <FieldError name="postcode" errors={fieldErrors} />
              </label>
              <label className={styles.field} htmlFor="country"><span>Country</span>
                <input id="country" readOnly value="Australia" aria-describedby="country-note" />
                <p className={styles.copy} id="country-note">Australia is fixed for this checkout.</p>
              </label>
            </div>
          </section>

          {payingInFull ? null : <section id="repayment-date" className={styles.card}>
            <h2>Payment details</h2>
            <p className={styles.cardIntro}>{quote.schedule.upfrontPaymentCents > 0
              ? `The initial debit of ${money(quote.schedule.upfrontPaymentCents)} is collected on the signup date, separately from the first ${adverb} debit. A debit does not start until you enrol and StudentPay confirms it.`
              : "There is no upfront payment. A debit does not start until you enrol and StudentPay confirms it."}</p>
            <div className={styles.paymentGrid}>
              <div role="group" aria-labelledby="firstPaymentDate-label" aria-describedby="firstPaymentDate-hint firstPaymentDate-help">
                <p className={styles.dateLabel} id="firstPaymentDate-label">First {monthly ? studentLabel : adverb} payment date<Mark required /></p>
                <p className={styles.dateHint} id="firstPaymentDate-hint">
                  {academyFirstWeeklyWindow(quote).policy === "sydney_today_plus_2_to_15_weekdays"
                    ? `DD/MM/YYYY. Monday to Friday from ${academyFirstWeeklyWindow(quote).startLabel} to ${academyFirstWeeklyWindow(quote).endLabel}.`
                    : `DD/MM/YYYY. The suggested date is ${displayDate(quote.firstWeeklyDebitDate)}.`}
                </p>
                <p className={styles.selectedDate} aria-live="polite">
                  <span>Selected date</span>
                  <strong>{displayDate(selectedDate || quote.firstWeeklyDebitDate)}</strong>
                </p>
                <p className={styles.dateHelp} id="firstPaymentDate-help">Highlighted dates can be selected. Choose another to change this date.</p>
                <FieldError name="firstPaymentDate" errors={fieldErrors} />
              </div>
              <NzPaymentCalendar
                value={selectedDate || quote.firstWeeklyDebitDate}
                window={academyFirstWeeklyWindow(quote)}
                onChange={(value) => {
                  if (value !== (selectedDate || quote.firstWeeklyDebitDate)) {
                    setDocumentHash("");
                    setPlanHtml("");
                    setAccepted(false);
                    setMessage(`The first ${adverb} date changed. Review the payment plan again before you enrol.`);
                    const raw = sessionStorage.getItem(storageKey(quote.coursePath));
                    const parsed = raw ? JSON.parse(raw) as Record<string, unknown> : {};
                    sessionStorage.setItem(storageKey(quote.coursePath), JSON.stringify({
                      ...parsed,
                      idempotencyKey,
                      selectedDate: value,
                      documentHash: "",
                      planHtml: "",
                    }));
                  }
                  setSelectedDate(value);
                }}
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
                <button type="button" className={styles.document} aria-haspopup="dialog" onClick={() => documentHash ? setOpenDoc("plan") : void reviewPlan()}>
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
              <button
                type="button"
                className={styles.document}
                aria-haspopup="dialog"
                aria-label={`${quote.agreementTitle || `${providerName} Student Agreement`} ${quote.agreements.provider.version}`}
                onClick={() => setOpenDoc("student")}
              >
                <DocIcon />
                <span className={styles.docLabel}>Student Agreement</span>
              </button>
              <a className={styles.document} href="https://www.studentpay.com.au/privacy-policy" target="_blank" rel="noreferrer">
                <DocIcon />
                <span className={styles.docLabel}>Privacy Policy</span>
                <ExternalIcon />
              </a>
            </div>
            {payingInFull ? null : (
              <button type="button" className={styles.reviewAction} onClick={() => void reviewPlan()} disabled={busy}>
                Review payment plan
              </button>
            )}
            <div className={styles.consent}>
              <div className={styles.consentPanel}>
                <p className={styles.consentLead}>Your agreement is required</p>
                <label>
                  <input
                    id="consent"
                    type="checkbox"
                    checked={accepted}
                    aria-required="true"
                    disabled={!payingInFull && !documentHash}
                    onChange={(event) => setAccepted(event.target.checked)}
                  />
                  <span>{payingInFull
                    ? "I have read the enrolment terms and privacy policy and authorise this Pay Now card payment. This does not create a payment plan."
                    : "I have read and agree to the agreements above and authorise StudentPay to administer my payment plan."}</span>
                </label>
              </div>
            </div>
          </section>

          {payingInFull ? (
            <section id="one-off-payment" className={styles.card}>
              <h2>Card payment</h2>
              <p className={styles.copy}>The card is tokenised by Pinch in this browser. StudentPay receives a token, not the card number. This payment does not create a direct debit or weekly subscription.</p>
              <p className={styles.selectedDate}><span>Amount payable</span><strong>{money(payInFull?.amountCents || 0)}</strong></p>
              <label className={styles.field} htmlFor="cardholderName"><span>Name on card<Mark required /></span>
                <input id="cardholderName" autoComplete="cc-name" value={card.cardholderName} onChange={(event) => setCard({ ...card, cardholderName: event.target.value })} />
              </label>
              <label className={styles.field} htmlFor="cardNumber"><span>Card number<Mark required /></span>
                <input id="cardNumber" inputMode="numeric" autoComplete="cc-number" value={card.cardNumber} onChange={(event) => setCard({ ...card, cardNumber: event.target.value })} />
              </label>
              <div className={styles.pair}>
                <label className={styles.field} htmlFor="cardExpiry"><span>Expiry<Mark required /></span>
                  <input id="cardExpiry" autoComplete="cc-exp" placeholder="MM/YY" value={card.expiry} onChange={(event) => setCard({ ...card, expiry: event.target.value })} />
                </label>
                <label className={styles.field} htmlFor="cardCvc"><span>CVC<Mark required /></span>
                  <input id="cardCvc" inputMode="numeric" autoComplete="cc-csc" value={card.cvc} onChange={(event) => setCard({ ...card, cvc: event.target.value })} />
                </label>
              </div>
            </section>
          ) : (
            <section id="bank-authorisation" className={styles.card}>
              <h2>Bank authorisation</h2>
              <p className={styles.copy}>
                {documentHash
                  ? "The account number is tokenised in this browser. StudentPay receives a token, not the account number. No debit is collected on this step."
                  : "Review the payment plan before bank capture. Review prepares the agreement only. It does not sign, activate, debit, or email the provider."}
              </p>
              <BankSourceCapture key={method} ref={captureRef} publishableKey={captureKey} disabled={!documentHash || !captureKey} />
            </section>
          )}

          {message ? <p className={message.startsWith("Payment plan prepared") ? styles.copy : styles.error} role="status">{message}</p> : null}
          <button className={styles.button} type="submit" disabled={busy || (payingInFull ? !accepted || !card.cardholderName || !card.cardNumber || !card.expiry || !card.cvc : !planReady)} aria-busy={busy}>
            {busy ? "Submitting" : payingInFull ? payNowLabel(payInFull?.amountCents || 0) : "Confirm Enrolment & Activate Payment Plan"}
          </button>
        </form>

        {openDoc ? (
          <div className={styles.dialogBackdrop} role="presentation" onClick={() => setOpenDoc(null)}>
            <div className={styles.dialog} role="dialog" aria-modal="true" aria-label={openDoc === "plan" ? "Payment plan" : "Student agreement"} onClick={(event) => event.stopPropagation()}>
              {openDoc === "plan" ? (
                planHtml ? <IsolatedHtml html={planHtml} /> : <p>The personalised plan is prepared from the course, price and date on this page when you review. It is not signed at that step.</p>
              ) : (
                <IsolatedHtml html={quote.agreementHtml || ""} />
              )}
              <button type="button" className={styles.dialogClose} onClick={() => setOpenDoc(null)}>Close</button>
            </div>
          </div>
        ) : null}

        <aside className={styles.summary} aria-label="Course and repayment summary">
          <p className={styles.providerName}>{providerName}</p>
          <h1>{quote.courseName}</h1>
          {payingInFull ? (
            <>
              <p className={styles.price}>{money(payInFull?.amountCents || 0)}</p>
              <p className={styles.priceLabel}>Pay Now</p>
              <p className={styles.copy}>{payInFull?.label}</p>
            </>
          ) : (
            <>
              <p className={styles.price}>{weekly}</p>
              <p className={styles.priceLabel}>{monthly ? studentLabel : `per ${period}`}</p>
              <dl>
                <div><dt>Course total</dt><dd>{money(quote.schedule.coursePriceCents)}</dd></div>
                <div><dt>Upfront payment</dt><dd>{money(quote.schedule.upfrontPaymentCents)}</dd></div>
                <div><dt>{monthly ? studentLabel : `${cadence} repayments`}</dt><dd>{quote.schedule.numberOfInstallments} × {weekly}</dd></div>
                <div><dt>Kit</dt><dd>{quote.kitLabel}</dd></div>
                <div><dt>First {monthly ? studentLabel : adverb} debit</dt><dd>{displayDate(firstDebit)}</dd></div>
                {nextDebit ? <div><dt>Next debit</dt><dd>{displayDate(nextDebit)}</dd></div> : null}
              </dl>
              <p className={styles.copy}>{quote.schedule.upfrontPaymentCents === 0
                ? "There is no upfront payment. A debit does not start until you enrol and StudentPay confirms it."
                : "A debit does not start until you enrol and StudentPay confirms it."}</p>
            </>
          )}
          {supportEmail ? <p className={styles.copy}><a href={`mailto:${supportEmail}`}>{supportEmail}</a></p> : null}
          <Link href={listingPath}>Back to courses</Link>
        </aside>
    </CheckoutShell>
  );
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

function CheckoutShell({
  children,
  productionHost,
  reviewOnly = false,
  providerName,
  listingPath,
  logoUrl,
  colours,
  academy,
}: {
  children: ReactNode;
  productionHost: boolean;
  reviewOnly?: boolean;
  providerName: string;
  listingPath: string;
  logoUrl?: string;
  colours?: { background: string; text: string; primary: string; accent: string };
  academy: boolean;
}) {
  return (
    <div
      className={styles.page}
      data-provider={academy ? "academy-australia" : "hosted-au"}
      data-shared-au-checkout=""
      style={colours ? {
        "--checkout-background": colours.background,
        "--checkout-ink": colours.text,
        "--checkout-muted": "#5c534e",
        "--checkout-action": colours.primary,
        "--checkout-accent": colours.accent,
      } as React.CSSProperties : undefined}
    >
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href={listingPath} aria-label={`${providerName} courses`}>
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={providerName}
                width={1589}
                height={424}
                className={styles.logo}
                priority
              />
            ) : (
              <span className={styles.brandName}>{providerName}</span>
            )}
          </Link>
          <p className={styles.powered}>
            <Image src="/studentpay/studentpay-mark.jpg" alt="" width={1024} height={768} className={styles.poweredMark} />
            <span>Powered by StudentPay</span>
          </p>
        </div>
      </header>
      <div className={styles.layout}>
        {reviewOnly ? (
          <p className={styles.previewNote} role="note">
            Preview only. Enrolment and payments aren’t enabled.
          </p>
        ) : productionHost ? null : (
          <p className={styles.previewNote} role="note">
            Preview of the shared Australian enrolment checkout. Review prepares a sandbox plan only. It does not sign, activate, debit, or email the provider.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
