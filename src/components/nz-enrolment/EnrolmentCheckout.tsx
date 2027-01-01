"use client";

import type { CSSProperties, ReactNode, RefObject } from "react";
import { Fragment, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  NZ_CONFIRM_CTA,
  NZ_CONFIRMATION_COPY,
  NZ_DIRECT_DEBIT_COPY,
  NZ_PAY_IN_FULL_CONFIRMATION_NEXT_STEPS,
  directDebitActionLabel,
  directDebitHelpCopy,
  isGoCardlessHostedAuthorisationUrl,
  NZ_PAYMENT_CHOICE_LEAD,
  NZ_PAYMENT_PLAN_CHOICE_COPY,
  NZ_PAY_IN_FULL_COPY,
  NZ_REVIEW_COPY,
  NZ_STUDENT_DETAILS_COPY,
  combinedDetailsPrivacyAccepted,
  confirmationStudentName,
  confirmEnabled,
  declarationsAccepted,
  decorateConfirmationRows,
  isConfirmedCheckoutStatus,
  formatCompactNzdFromCents,
  formatSavingBadge,
  paymentPlanConfirmationNarrative,
  paymentPlanConfirmationRows,
  payNowChoiceBody,
  payNowSavingFromCatalogue,
  paymentPlanChoiceCopy,
  checkoutDetailsRecoveryNotice,
  checkoutStudentForDisplay,
  restoredCheckoutStudent,
  isBelaBlackFridayCourse,
  planDisplay,
  planSectionLead,
  sectionStatus,
  sectionStatusLabel,
  setCombinedDetailsPrivacyDeclaration,
  shouldConfirmCheckout,
  shouldCreateCheckout,
  shouldPollDirectDebitStatus,
  NZ_STUDENT_PRIVACY_LINK_LABEL,
  studentDetailsAreValid,
  studentDetailsStarted,
} from "@/lib/nz-enrolment/checkout-ui";
import {
  DIRECT_DEBIT_PREPARATION_DEBOUNCE_MS,
  DirectDebitPreparationQueue,
  directDebitPreparationKey,
  shouldPrepareDirectDebit,
  type DirectDebitPreparationResult,
} from "@/lib/nz-enrolment/direct-debit-preparation";
import {
  gstInclusiveDisplayRows,
  isGstInclusiveBreakdown,
} from "@/lib/nz-enrolment/tax-presentation";
import { TaxBreakdown } from "@/components/nz-enrolment/TaxBreakdown";
import {
  clearedStateForPaymentSwitch,
  hostedCheckoutConfirmDeclarations,
  hostedCheckoutCopy,
  hostedCheckoutCreatePlan,
  hostedCheckoutRenderFlags,
  hostedPaymentPreferenceFromQuery,
  initialHostedPaymentOption,
  paymentMethodSwitchLocked,
  resolveHostedPaymentMode,
  resolveHostedPaymentOption,
} from "@/lib/nz-enrolment/checkout-payment-mode";
import {
  firstPaymentDateWindow,
  resolveHostedFirstPaymentDate,
} from "@/lib/nz-enrolment/first-payment-window";
import {
  defaultFirstPaymentDate,
  formatNzdFromCents,
  previewPlan,
} from "@/lib/nz-enrolment/plan-math";
import {
  authoritativePayInFullPriceCents,
} from "@/lib/nz-enrolment/pay-in-full";
import {
  enrolmentCompleteFromBrowser,
  isPayInFullOption,
  payInFullDeclarationsAccepted,
  payInFullFailureCopy,
  payInFullPhase,
  payInFullReviewErrorAfterPayment,
  payInFullSuccessCopy,
  shouldCreatePayInFullCheckout,
  shouldPollPayInFullStatus,
} from "@/lib/nz-enrolment/pay-in-full-flow";
import { confirmPayInFullElementsPayment } from "@/lib/nz-enrolment/pay-in-full-stripe";
import { PayInFullCardForm } from "@/components/nz-enrolment/PayInFullCardForm";
import { NzCourseConfigurationUnavailable } from "@/components/nz-enrolment/CourseConfigurationUnavailable";
import { EnrolmentConfirmation } from "@/components/nz-enrolment/EnrolmentConfirmation";
import { ProviderNativeHeader } from "@/components/nz-enrolment/ProviderNativeHeader";
import { BelaAuCheckout } from "@/components/nz-enrolment/BelaAuCheckout";
import { StudentPayAttribution } from "@/components/nz-enrolment/StudentPayAttribution";
import type { Stripe, StripeElements } from "@stripe/stripe-js";
import {
  courseWebsiteLinkLabel,
  formatEnrolmentDisplayDate,
  providerCourseWebsiteUrl,
  safeReturnToProviderUrl,
  showsCourseCategory,
  tenantCssVars,
} from "@/lib/nz-enrolment/presentation";
import type {
  NzPaymentOptionId,
  NzPlanPreview,
  NzPublicCourse,
  NzPublicTenant,
  NzStudentDetails,
} from "@/lib/nz-enrolment/types";
import {
  nzCheckoutRequiresMobile,
  validateStudentDetails,
} from "@/lib/nz-enrolment/validation";
import {
  ddaPopupPreparingHtml,
  handleManuallyClosedDdaPopup,
  parseTrustedDdaReturnMessage,
  runDdaSetupClick,
  shouldRefreshStatusAfterDdaReturn,
  shouldUseDesktopDdaPopup,
} from "@/lib/nz-enrolment/dda-popup";
import {
  hostedLegalDocumentHref,
  openLegalAgreementDocument,
  shouldUseDesktopLegalPopup,
  type HostedLegalKind,
} from "@/lib/nz-enrolment/legal-popup";
import {
  providerStudentAgreementAccepted,
} from "@/lib/nz-enrolment/hosted-agreement";
import { kitDisclosureForPolicy } from "@/lib/nz-enrolment/kit-policy";
import {
  REVIEW_CONFIRMATION_HEADING,
  REVIEW_CONFIRMATION_LEAD,
  REVIEW_DIRECT_DEBIT_MESSAGE,
  REVIEW_DRAFT_AGREEMENT_NOTE,
  reviewConfirmAdvance,
  reviewDirectDebitAdvance,
} from "@/lib/nz-enrolment/review-mode";
import styles from "./enrolment-checkout.module.css";

type Props = {
  tenant: NzPublicTenant;
  course: NzPublicCourse;
  ddaReturn?: "return" | "cancelled" | null;
  payInFullAvailable?: boolean;
  paymentPlanAvailable?: boolean;
  reviewMode?: boolean;
  initialPaymentQuery?: string | null;
};

const emptyStudent: NzStudentDetails = {
  firstName: "",
  lastName: "",
  email: "",
  mobile: "",
  dateOfBirth: "",
  streetAddress: "",
  suburb: "",
  city: "",
  postcode: "",
  region: "",
  country: "New Zealand",
};

const POLL_MS = 3_000;

type StoredDraft = {
  student: NzStudentDetails;
  upfrontAmountCents: number;
  frequency: NzPublicCourse["planPolicy"]["frequency"];
  numberOfInstalments: number;
  firstPaymentDate: string;
  paymentOption?: NzPaymentOptionId;
};

function draftStorageKey(providerSlug: string, courseSlug: string): string {
  return `nz-enrolment-draft:${providerSlug}:${courseSlug}`;
}

function writeStoredDraft(providerSlug: string, courseSlug: string, draft: StoredDraft): void {
  window.sessionStorage.setItem(draftStorageKey(providerSlug, courseSlug), JSON.stringify(draft));
}

function clearStoredDraft(providerSlug: string, courseSlug: string): void {
  window.sessionStorage.removeItem(draftStorageKey(providerSlug, courseSlug));
}

function useStoredDraft(providerSlug: string, courseSlug: string): StoredDraft | null {
  const key = draftStorageKey(providerSlug, courseSlug);
  const raw = useSyncExternalStore(
    () => () => undefined,
    () => {
      try {
        return window.sessionStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as StoredDraft;
  } catch {
    return null;
  }
}

type StatusPayload = {
  success?: boolean;
  payment_option?: string;
  checkout?: { checkout_id?: string; opportunity_id?: string; status?: string };
  pricing?: { course_price?: number | null };
  card_payment?: {
    required?: boolean;
    client_secret?: string;
    publishable_key?: string | null;
    payment_status?: string | null;
    stripe_status?: string | null;
    ledger_posted?: boolean;
    amount?: number | null;
  };
  direct_debit?: {
    setup_complete?: boolean;
    setup_url?: string | null;
    authorisation_ready?: boolean;
    processing_state?: string | null;
  };
  session?: {
    providerSlug?: string;
    courseSlug?: string;
    paymentOption?: NzPaymentOptionId | null;
  };
  agreement?: { number?: string | null };
  recovery?: {
    student?: NzStudentDetails | null;
    firstPaymentDate?: string | null;
  } | null;
  error?: { message?: string; code?: string; invalid_fields?: Record<string, string> };
};

export function NzEnrolmentCheckout({
  tenant,
  course: initialCourse,
  ddaReturn = null,
  payInFullAvailable = false,
  paymentPlanAvailable = true,
  reviewMode = false,
  initialPaymentQuery = null,
}: Props) {
  const [course, setCourse] = useState(initialCourse);
  const [configurationUnavailable, setConfigurationUnavailable] = useState(false);
  const paymentMode = resolveHostedPaymentMode({
    paymentPlanAvailable,
    payInFullAvailable,
  });
  const studentSectionRef = useRef<HTMLElement | null>(null);
  const ddaSectionRef = useRef<HTMLElement | null>(null);
  const reviewSectionRef = useRef<HTMLElement | null>(null);
  const firstErrorRef = useRef<HTMLSpanElement | null>(null);
  const confirmHelpId = useId();
  const ddaHelpId = useId();

  const storedDraft = useStoredDraft(tenant.slug, course.slug);
  const [student, setStudent] = useState<NzStudentDetails>(emptyStudent);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [upfrontAmountCents, setUpfrontAmountCents] = useState(
    course.planPolicy.upfrontAmountCents,
  );
  const [frequency, setFrequency] = useState(course.planPolicy.frequency);
  const [numberOfInstalments, setNumberOfInstalments] = useState(
    course.planPolicy.mode === "student_selected_equal"
      ? course.planPolicy.numberOfInstalments
      : 0,
  );
  const [firstPaymentDate, setFirstPaymentDate] = useState(defaultFirstPaymentDate());
  const [busy, setBusy] = useState(false);
  const [awaitingDirectDebit, setAwaitingDirectDebit] = useState(false);
  const [preparationState, setPreparationState] = useState<
    "idle" | "preparing" | "ready" | "failed"
  >("idle");
  const [prepareMs, setPrepareMs] = useState<number | null>(null);
  const [openMs, setOpenMs] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [sectionErrors, setSectionErrors] = useState<{
    student?: string;
    dda?: string;
    review?: string;
  }>({});
  const [setupUrl, setSetupUrl] = useState("");
  const [setupComplete, setSetupComplete] = useState(false);
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [checkoutStatus, setCheckoutStatus] = useState<string | null>(null);
  const [agreementNumber, setAgreementNumber] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmBrowserMs, setConfirmBrowserMs] = useState<number | null>(null);
  const [confirmServerTimings, setConfirmServerTimings] = useState<Record<
    string,
    unknown
  > | null>(null);
  const ddaFocusedRef = useRef(false);
  const ddaPopupRef = useRef<Window | null>(null);
  const statusRefreshRef = useRef<() => Promise<void>>(async () => {});
  const ddaOpeningRef = useRef(false);
  const [ddaPopupOpen, setDdaPopupOpen] = useState(false);
  const [declarations, setDeclarations] = useState({
    payment_plan_accepted: false,
    information_confirmed: false,
    privacy_consent_accepted: false,
    provider_student_agreement_accepted: false,
  });
  const [paymentOption, setPaymentOption] = useState<NzPaymentOptionId>(
    () => initialHostedPaymentOption(paymentMode) ?? "interest_free_payment_plan",
  );
  const [paymentChoiceTouched, setPaymentChoiceTouched] = useState(false);
  const [clientSecret, setClientSecret] = useState("");
  const [publishableKey, setPublishableKey] = useState("");
  const [ledgerPosted, setLedgerPosted] = useState(false);
  const [stripeStatus, setStripeStatus] = useState<string | null>(null);
  const [authoritativePriceCents, setAuthoritativePriceCents] = useState(
    course.paymentInFullCourseFeeCents,
  );
  const [stripeSucceeded, setStripeSucceeded] = useState(false);
  const [serverErrorAfterPayment, setServerErrorAfterPayment] = useState(false);
  const [confirmCode, setConfirmCode] = useState<string | null>(null);
  const creatingRef = useRef(false);
  const preparationQueueRef = useRef(new DirectDebitPreparationQueue());
  const preparationBrowserIdRef = useRef(
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "",
  );
  const preparationRevisionRef = useRef(0);
  const checkoutAttemptRef = useRef<string | null>(null);
  function checkoutAttemptId(): string {
    if (checkoutAttemptRef.current) {
      return checkoutAttemptRef.current;
    }
    const storageKey = `sp_nz_checkout_attempt:${tenant.slug}:${course.slug}`;
    const minted = crypto.randomUUID();
    let accepted: string | null = null;
    try {
      const stored = window.sessionStorage.getItem(storageKey);
      accepted = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        stored || "",
      )
        ? stored
        : null;
      if (!accepted) {
        window.sessionStorage.setItem(storageKey, minted);
      }
    } catch {
      accepted = null;
    }
    checkoutAttemptRef.current = accepted || minted;
    return checkoutAttemptRef.current;
  }
  function clearCheckoutAttempt(): void {
    checkoutAttemptRef.current = null;
    try {
      window.sessionStorage.removeItem(`sp_nz_checkout_attempt:${tenant.slug}:${course.slug}`);
    } catch {
      // Storage may be unavailable.
    }
  }
  const preparationKeyRef = useRef<string | null>(null);
  const preparedDetailKeyRef = useRef<string | null>(null);
  const preparationContextRef = useRef({
    student: emptyStudent,
    plan: {
      upfrontAmountCents: 0,
      frequency: course.planPolicy.frequency,
      numberOfInstalments: 0,
      firstPaymentDate: defaultFirstPaymentDate(),
    },
  });
  const postPreparationRef = useRef<
    (key: string) => Promise<DirectDebitPreparationResult>
  >(async () => ({ ok: false, message: "Unable to start Direct Debit setup." }));
  const payingRef = useRef(false);
  const studentRef = useRef(student);
  studentRef.current = student;
  const firstPaymentDateRef = useRef(firstPaymentDate);
  firstPaymentDateRef.current = firstPaymentDate;
  const paymentDateTouchedRef = useRef(false);
  const [detailsUnrecoverable, setDetailsUnrecoverable] = useState(false);
  const stripeApiRef = useRef<{ stripe: Stripe; elements: StripeElements } | null>(null);
  const cardSectionRef = useRef<HTMLElement | null>(null);

  const resolvedStudent = checkoutStudentForDisplay(student, storedDraft?.student);
  const resolvedUpfront =
    storedDraft && !studentDetailsStarted(student)
      ? storedDraft.upfrontAmountCents
      : upfrontAmountCents;
  const resolvedFrequency =
    storedDraft && !studentDetailsStarted(student)
      ? storedDraft.frequency
      : frequency;
  const resolvedInstalments =
    storedDraft && !studentDetailsStarted(student)
      ? storedDraft.numberOfInstalments
      : numberOfInstalments;
  const paymentDateWindow = firstPaymentDateWindow({
    maxDelayDays: tenant.checkout.maxFirstPaymentDelayDays,
    weekdaysOnly: tenant.checkout.firstPaymentWeekdaysOnly,
  });
  const resolvedFirstPaymentDate = resolveHostedFirstPaymentDate({
    selectedDate: firstPaymentDate,
    storedDate: storedDraft?.firstPaymentDate,
    defaultDate: defaultFirstPaymentDate(),
    window: paymentDateWindow,
    checkoutCreated: Boolean(setupUrl || checkoutId),
  });

  const derivedPlan = course.planPolicy.mode === "derived_regular";
  const payInFullEligible = payInFullAvailable;
  const checkoutLocked = paymentMethodSwitchLocked({
    checkoutCreated: Boolean(setupUrl || checkoutId),
  });
  const urlPreference = hostedPaymentPreferenceFromQuery(initialPaymentQuery);
  const resolvedPaymentOption: NzPaymentOptionId =
    resolveHostedPaymentOption({
      mode: paymentMode,
      selected: paymentOption,
      paymentChoiceTouched,
      storedDraftOption: storedDraft?.paymentOption,
      urlPreference,
      checkoutLocked,
      lockedCheckoutOption: checkoutLocked ? paymentOption : null,
    }) ?? paymentOption;
  const isPayInFull = payInFullEligible && isPayInFullOption(resolvedPaymentOption);
  const renderFlags = hostedCheckoutRenderFlags({
    mode: paymentMode,
    selectedOption: resolvedPaymentOption,
  });
  const preview: NzPlanPreview | null = useMemo(() => {
    if (!renderFlags.allowPlanPreview && !renderFlags.showPaymentPlanChoice) {
      return null;
    }
    try {
      if (course.planPolicy.mode === "derived_regular") {
        return previewPlan({
          coursePriceCents: course.paymentPlanCourseFeeCents,
          upfrontAmountCents: course.planPolicy.upfrontAmountCents,
          frequency: course.planPolicy.frequency,
          regularInstalmentCents: course.planPolicy.regularInstalmentCents,
          firstPaymentDate: resolvedFirstPaymentDate,
        });
      }
      return previewPlan({
        coursePriceCents: course.paymentPlanCourseFeeCents,
        upfrontAmountCents: resolvedUpfront,
        frequency: resolvedFrequency,
        numberOfInstalments: resolvedInstalments,
        firstPaymentDate: resolvedFirstPaymentDate,
      });
    } catch {
      return null;
    }
  }, [
    course,
    renderFlags.allowPlanPreview,
    renderFlags.showPaymentPlanChoice,
    resolvedFirstPaymentDate,
    resolvedFrequency,
    resolvedInstalments,
    resolvedUpfront,
  ]);

  const display = preview ? planDisplay(preview) : null;
  const planChoice = preview ? paymentPlanChoiceCopy(preview) : null;
  const taxPresentation = tenant.checkout.taxPresentation;
  const showGstBreakdown = isGstInclusiveBreakdown(taxPresentation);
  const payNowGstRows = showGstBreakdown
    ? gstInclusiveDisplayRows(course.paymentInFullCourseFeeCents, taxPresentation)
    : null;
  const planGstRows = showGstBreakdown
    ? gstInclusiveDisplayRows(course.paymentPlanCourseFeeCents, taxPresentation)
    : null;
  const payNowSaving = payNowSavingFromCatalogue({
    paymentInFullCourseFeeCents: course.paymentInFullCourseFeeCents,
    paymentPlanCourseFeeCents: course.paymentPlanCourseFeeCents,
  });
  const payNowSavingBadge =
    tenant.checkout.paymentChoicePresentation === "savings_hierarchy"
      ? formatSavingBadge(payNowSaving?.savingCents || 0)
      : null;
  const compactPricing =
    tenant.checkout.paymentChoicePresentation === "savings_hierarchy";
  const payNowBody = payNowChoiceBody({
    paymentInFullCourseFeeCents: course.paymentInFullCourseFeeCents,
    paymentPlanCourseFeeCents: course.paymentPlanCourseFeeCents,
    taxPresentation,
  });
  const mobileRequired = nzCheckoutRequiresMobile(tenant.slug);
  const studentValid = studentDetailsAreValid(resolvedStudent, {
    requireMobile: mobileRequired,
  });
  const studentStarted = studentDetailsStarted(resolvedStudent);
  const ddaError =
    sectionErrors.dda ||
    (ddaReturn === "cancelled"
      ? "Direct Debit setup was cancelled. You can try again without creating a second enrolment."
      : undefined);
  const alreadyCreated = Boolean(setupUrl || checkoutId);
  const authorisationReady = isGoCardlessHostedAuthorisationUrl(setupUrl);
  const preparingAuthorisation =
    (busy || awaitingDirectDebit) && !setupComplete && !isPayInFull;
  const preparationPlan = {
    upfrontAmountCents: resolvedUpfront,
    frequency: resolvedFrequency,
    numberOfInstalments: resolvedInstalments,
    firstPaymentDate: resolvedFirstPaymentDate,
  };
  const preparationKey = shouldPrepareDirectDebit({
    studentValid,
    alreadyCreated,
    payInFull: isPayInFull,
    reviewMode: Boolean(reviewMode),
    setupComplete,
  })
    ? directDebitPreparationKey({ student: resolvedStudent, plan: preparationPlan })
    : null;
  preparationKeyRef.current = preparationKey;
  preparationContextRef.current = {
    student: resolvedStudent,
    plan: preparationPlan,
  };
  const alreadyConfirmed = confirmed || isConfirmedCheckoutStatus(checkoutStatus || undefined);
  const providerAgreement = course.providerStudentAgreement || null;
  const psaRequired = Boolean(providerAgreement);
  const psaAccepted = providerStudentAgreementAccepted({
    required: psaRequired,
    accepted: declarations.provider_student_agreement_accepted,
  });
  const accepted = declarationsAccepted(declarations) && psaAccepted;
  const planLocked = alreadyCreated;
  const courseWebsiteUrl = providerCourseWebsiteUrl(tenant, course);
  const returnToProviderUrl = safeReturnToProviderUrl(tenant);
  const attribution = tenant.presentation.attributionLabel;
  const displayedCoursePriceCents = isPayInFull
    ? authoritativePriceCents
    : course.paymentPlanCourseFeeCents;
  const selectedGstRows = showGstBreakdown
    ? gstInclusiveDisplayRows(displayedCoursePriceCents, taxPresentation)
    : null;
  const copy = hostedCheckoutCopy({
    mode: paymentMode,
    selectedOption: resolvedPaymentOption,
    amountCents: displayedCoursePriceCents,
    tenantAttribution: attribution,
  });
  const planLead = planSectionLead({
    courseCode: course.courseCode,
    showPaymentMethodRadios: renderFlags.showPaymentMethodRadios,
    paymentChoiceLead: NZ_PAYMENT_CHOICE_LEAD,
    paymentSectionLead: copy.paymentSectionLead,
  });
  const courseSummary = tenant.checkout.summaryPresentation === "course_card";
  const kitDisclosure = kitDisclosureForPolicy(tenant.kitPolicy);
  const blackFridayOffer = isBelaBlackFridayCourse(course.courseCode);
  const pifDeclarationsOk =
    payInFullDeclarationsAccepted(declarations) && psaAccepted;
  const pifPhase = payInFullPhase({
    confirmed: alreadyConfirmed,
    stripeSucceeded,
    ledgerPosted,
    stripeStatus,
    paymentStatus: stripeStatus,
    confirmCode,
    serverErrorAfterPayment,
    hasClientSecret: Boolean(clientSecret),
  });
  const pifFailure = payInFullFailureCopy(pifPhase);

  const planStatus = sectionStatus({
    section: "plan",
    planReady: Boolean(preview),
    studentValid,
    studentStarted,
    studentErrors: Object.keys(fieldErrors).length > 0,
    hasCheckoutSession: alreadyCreated,
    setupComplete,
    ddaCancelled: ddaReturn === "cancelled",
    confirmed: alreadyConfirmed,
  });
  const studentStatus = sectionStatus({
    section: "student",
    planReady: Boolean(preview),
    studentValid,
    studentStarted,
    studentErrors: Object.keys(fieldErrors).length > 0,
    hasCheckoutSession: alreadyCreated,
    setupComplete,
    ddaCancelled: ddaReturn === "cancelled",
    confirmed: alreadyConfirmed,
  });
  const ddaStatus = sectionStatus({
    section: "dda",
    planReady: Boolean(preview),
    studentValid,
    studentStarted,
    studentErrors: Object.keys(fieldErrors).length > 0,
    hasCheckoutSession: alreadyCreated,
    setupComplete,
    ddaCancelled: ddaReturn === "cancelled",
    confirmed: alreadyConfirmed,
  });
  const reviewStatus = sectionStatus({
    section: "review",
    planReady: Boolean(preview),
    studentValid,
    studentStarted,
    studentErrors: Object.keys(fieldErrors).length > 0,
    hasCheckoutSession: alreadyCreated,
    setupComplete,
    ddaCancelled: ddaReturn === "cancelled",
    confirmed: alreadyConfirmed,
  });

  const canCreate =
    renderFlags.allowCheckoutCreate &&
    (isPayInFull
      ? shouldCreatePayInFullCheckout({
          eligible: payInFullEligible,
          studentValid,
          alreadyCreated,
          userClickedContinue: true,
          busy: false,
        })
      : shouldCreateCheckout({
          studentValid,
          alreadyCreated,
          userClickedDirectDebit: true,
          busy: false,
        }));
  const canConfirm = isPayInFull
    ? pifDeclarationsOk && studentValid && !alreadyConfirmed && Boolean(clientSecret)
    : confirmEnabled({
        studentValid,
        setupComplete,
        declarationsAccepted: accepted,
        busy: false,
        alreadyConfirmed,
      });

  function persistDraft() {
    writeStoredDraft(tenant.slug, course.slug, {
      student: resolvedStudent,
      upfrontAmountCents: resolvedUpfront,
      frequency: resolvedFrequency,
      numberOfInstalments: resolvedInstalments,
      firstPaymentDate: resolvedFirstPaymentDate,
      paymentOption: resolvedPaymentOption,
    });
  }

  function applyStatus(json: StatusPayload) {
    if (json.session?.providerSlug && json.session.providerSlug !== tenant.slug) {
      return;
    }
    if (json.session?.courseSlug && json.session.courseSlug !== course.slug) {
      return;
    }
    const recoveredStudent = restoredCheckoutStudent(
      studentRef.current,
      json.recovery?.student || null,
    );
    if (recoveredStudent !== studentRef.current) {
      studentRef.current = recoveredStudent;
      setStudent(recoveredStudent);
      writeStoredDraft(tenant.slug, course.slug, {
        student: recoveredStudent,
        upfrontAmountCents: resolvedUpfront,
        frequency: resolvedFrequency,
        numberOfInstalments: resolvedInstalments,
        firstPaymentDate:
          json.recovery?.firstPaymentDate || firstPaymentDateRef.current,
        paymentOption: resolvedPaymentOption,
      });
    }
    if (!paymentDateTouchedRef.current && json.recovery?.firstPaymentDate) {
      paymentDateTouchedRef.current = true;
      if (json.recovery.firstPaymentDate !== firstPaymentDateRef.current) {
        firstPaymentDateRef.current = json.recovery.firstPaymentDate;
        setFirstPaymentDate(json.recovery.firstPaymentDate);
      }
    }
    const setupNow = Boolean(json.direct_debit?.setup_complete);
    setDetailsUnrecoverable(
      setupNow &&
        !studentDetailsStarted(recoveredStudent) &&
        !json.recovery?.student,
    );
    if (json.payment_option === "pay_in_full" || json.session?.paymentOption === "pay_in_full") {
      setPaymentOption("pay_in_full");
      setPaymentChoiceTouched(true);
    } else if (
      json.payment_option === "interest_free_payment_plan" ||
      json.session?.paymentOption === "interest_free_payment_plan"
    ) {
      setPaymentOption("interest_free_payment_plan");
      setPaymentChoiceTouched(true);
    }
    if (json.direct_debit?.setup_url) {
      setSetupUrl(json.direct_debit.setup_url);
      if (!preparedDetailKeyRef.current && preparationKeyRef.current) {
        preparedDetailKeyRef.current = preparationKeyRef.current;
      }
    }
    if (json.direct_debit?.setup_complete) {
      setSetupComplete(true);
    }
    if (json.checkout?.checkout_id) {
      setCheckoutId(json.checkout.checkout_id);
    }
    if (json.checkout?.status) {
      setCheckoutStatus(json.checkout.status);
      if (isConfirmedCheckoutStatus(json.checkout.status)) {
        setConfirmed(true);
        clearStoredDraft(tenant.slug, course.slug);
        clearCheckoutAttempt();
      }
    }
    if (json.agreement?.number) {
      setAgreementNumber(json.agreement.number);
    }
    if (json.pricing?.course_price != null) {
      setAuthoritativePriceCents(
        authoritativePayInFullPriceCents({
          catalogueCents: course.paymentInFullCourseFeeCents,
          serverCoursePrice: json.pricing.course_price,
        }),
      );
    }
    if (json.card_payment?.client_secret) {
      setClientSecret(json.card_payment.client_secret);
    }
    if (json.card_payment?.publishable_key) {
      setPublishableKey(json.card_payment.publishable_key);
    }
    if (json.card_payment?.ledger_posted) {
      setLedgerPosted(true);
    }
    if (json.card_payment?.stripe_status) {
      setStripeStatus(json.card_payment.stripe_status);
      if (json.card_payment.stripe_status === "succeeded") {
        setStripeSucceeded(true);
      }
    }
  }

  async function fetchStatus() {
    const response = await fetch("/api/enrolment-checkout/status", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    const json = (await response.json().catch(() => ({}))) as StatusPayload;
    if (!response.ok) {
      if (response.status !== 404 && alreadyCreated) {
        setSectionErrors((current) => ({
          ...current,
          [isPayInFull ? "review" : "dda"]:
            json.error?.message ||
            (isPayInFull
              ? "Unable to refresh payment status."
              : "Unable to refresh Direct Debit status."),
        }));
      }
      return;
    }
    applyStatus(json);
  }

  useEffect(() => {
    statusRefreshRef.current = fetchStatus;
  });

  useEffect(() => {
    function onDdaReturnMessage(event: MessageEvent) {
      const parsed = parseTrustedDdaReturnMessage(event);
      if (!parsed || !shouldRefreshStatusAfterDdaReturn(parsed)) {
        return;
      }
      const popup = ddaPopupRef.current;
      if (popup && !popup.closed) {
        try {
          popup.close();
        } catch {
          // The callback page also attempts to close itself.
        }
      }
      ddaPopupRef.current = null;
      setDdaPopupOpen(false);
      void statusRefreshRef.current();
    }
    window.addEventListener("message", onDdaReturnMessage);
    return () => window.removeEventListener("message", onDdaReturnMessage);
  }, []);

  useEffect(() => {
    if (!ddaPopupOpen) {
      return;
    }
    const timer = window.setInterval(() => {
      const popup = ddaPopupRef.current;
      if (popup && !popup.closed) {
        return;
      }
      window.clearInterval(timer);
      ddaPopupRef.current = null;
      setDdaPopupOpen(false);
      const next = handleManuallyClosedDdaPopup({
        alreadyCreated: Boolean(setupUrl || checkoutId),
      });
      if (next.refreshStatusOnce) {
        void statusRefreshRef.current();
      }
    }, 400);
    return () => window.clearInterval(timer);
  }, [ddaPopupOpen, setupUrl, checkoutId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const bootstrap = await fetch(
        `/api/enrolment-checkout?providerSlug=${encodeURIComponent(tenant.slug)}&courseSlug=${encodeURIComponent(course.slug)}`,
        { method: "GET", credentials: "same-origin", cache: "no-store" },
      );
      if (!cancelled && bootstrap.status === 503) {
        const failed = (await bootstrap.json().catch(() => ({}))) as {
          error?: { code?: string };
        };
        if (failed.error?.code === "COURSE_CONFIGURATION_UNAVAILABLE") {
          setConfigurationUnavailable(true);
          return;
        }
      }
      if (!cancelled && bootstrap.ok) {
        const json = (await bootstrap.json().catch(() => ({}))) as StatusPayload & {
          eligibility?: { pay_in_full_available?: boolean };
          courses?: NzPublicCourse[];
        };
        const overlaid = json.courses?.find(
          (item) => item.courseCode === initialCourse.courseCode,
        );
        if (overlaid) {
          const keepReviewDraft =
            reviewMode &&
            initialCourse.providerStudentAgreement?.reviewOnly === true &&
            !overlaid.providerStudentAgreement;
          if (keepReviewDraft) {
            setCourse({
              ...overlaid,
              providerStudentAgreement: initialCourse.providerStudentAgreement,
            });
          } else {
            setCourse(overlaid);
          }
          setUpfrontAmountCents(overlaid.planPolicy.upfrontAmountCents);
          setFrequency(overlaid.planPolicy.frequency);
        }
        const sessionApplies =
          json.session?.providerSlug === tenant.slug &&
          json.session?.courseSlug === course.slug;
        if (sessionApplies && json.session?.paymentOption === "pay_in_full") {
          setPaymentOption("pay_in_full");
          setPaymentChoiceTouched(true);
        } else if (
          sessionApplies &&
          json.session?.paymentOption === "interest_free_payment_plan"
        ) {
          setPaymentOption("interest_free_payment_plan");
          setPaymentChoiceTouched(true);
        }
      }
      if (reviewMode) {
        return;
      }
      const response = await fetch("/api/enrolment-checkout/status", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      const json = (await response.json().catch(() => ({}))) as StatusPayload;
      if (cancelled || !response.ok) {
        return;
      }
      applyStatus(json);
    })();
    return () => {
      cancelled = true;
    };
    // Resume only. Never create or confirm from this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot status resume on mount
  }, []);

  useEffect(() => {
    const pollPif = shouldPollPayInFullStatus({
      hasCheckoutSession: alreadyCreated,
      paymentOption: resolvedPaymentOption,
      alreadyConfirmed,
    });
    const pollPlan = shouldPollDirectDebitStatus({
      hasCheckoutSession: alreadyCreated,
      ddaReturn,
      alreadyConfirmed,
    });
    if (!(isPayInFull ? pollPif : pollPlan)) {
      return;
    }
    const timer = window.setInterval(() => {
      void fetchStatus();
    }, POLL_MS);
    return () => window.clearInterval(timer);
    // fetchStatus closes over latest state; interval is gated only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alreadyCreated, ddaReturn, isPayInFull, resolvedPaymentOption, alreadyConfirmed]);

  useEffect(() => {
    if (!ddaReturn || ddaFocusedRef.current) {
      return;
    }
    const target = setupComplete ? reviewSectionRef.current : ddaSectionRef.current;
    if (!target) {
      return;
    }
    target.focus();
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    ddaFocusedRef.current = true;
  }, [ddaReturn, setupComplete]);

  useEffect(() => {
    if (courseSummary) {
      return;
    }
    if (preparedDetailKeyRef.current) {
      return;
    }
    if (!preparationKey) {
      setPreparationState("idle");
      return;
    }
    const key = preparationKey;
    setPreparationState("idle");
    setPrepareMs(null);
    const timer = window.setTimeout(() => {
      if (preparationKeyRef.current !== key || preparedDetailKeyRef.current) {
        return;
      }
      setPreparationState("preparing");
      void preparationQueueRef.current
        .request(key, () => postPreparationRef.current(key))
        .then((result) => {
          if (preparationKeyRef.current !== key) {
            return;
          }
          if (!result.ok) {
            if (!result.superseded && result.message) {
              setPreparationState("failed");
            }
            return;
          }
          preparedDetailKeyRef.current = key;
          setSetupUrl(result.setupUrl);
          if (result.checkoutId) {
            setCheckoutId(result.checkoutId);
          }
          setPreparationState("ready");
        });
    }, DIRECT_DEBIT_PREPARATION_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [courseSummary, preparationKey]);

  function updateStudent<K extends keyof NzStudentDetails>(
    key: K,
    value: NzStudentDetails[K],
  ) {
    setStudent((current) => {
      const base = checkoutStudentForDisplay(current, storedDraft?.student);
      return { ...base, [key]: value };
    });
  }

  async function createCheckout(): Promise<string | null> {
    if (reviewMode) {
      return null;
    }
    if (creatingRef.current) {
      return null;
    }
    const nextErrors = validateStudentDetails(resolvedStudent, {
      requireMobile: mobileRequired,
    });
    const createPlan = hostedCheckoutCreatePlan({
      mode: paymentMode,
      selectedOption: resolvedPaymentOption,
      plan: {
        upfrontAmountCents: resolvedUpfront,
        frequency: resolvedFrequency,
        numberOfInstalments: resolvedInstalments,
        firstPaymentDate: resolvedFirstPaymentDate,
      },
    });
    const allowed =
      Boolean(createPlan) &&
      renderFlags.allowCheckoutCreate &&
      (isPayInFull
      ? shouldCreatePayInFullCheckout({
          eligible: payInFullEligible,
          studentValid: Object.keys(nextErrors).length === 0,
          alreadyCreated,
          userClickedContinue: true,
          busy,
        })
      : shouldCreateCheckout({
          studentValid: Object.keys(nextErrors).length === 0,
          alreadyCreated,
          userClickedDirectDebit: true,
          busy,
        }));
    if (!allowed) {
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setSectionErrors((current) => ({
          ...current,
          student: isPayInFull
            ? "Complete your details before paying in full."
            : "Complete your details before setting up Direct Debit.",
          dda: isPayInFull
            ? current.dda
            : nextErrors.mobile ||
              "Complete your details before setting up Direct Debit.",
        }));
        studentSectionRef.current?.focus();
        studentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        window.setTimeout(() => firstErrorRef.current?.focus(), 50);
      }
      return null;
    }

    creatingRef.current = true;
    setBusy(true);
    setError("");
    setSectionErrors((current) => ({ ...current, student: undefined, dda: undefined }));
    persistDraft();
    if (!createPlan) {
      creatingRef.current = false;
      setBusy(false);
      return null;
    }
    try {
      const response = await fetch("/api/enrolment-checkout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerSlug: tenant.slug,
          courseSlug: course.slug,
          student: resolvedStudent,
          plan: createPlan,
          ...(createPlan.paymentOption === "interest_free_payment_plan"
            ? { checkoutAttemptId: checkoutAttemptId() }
            : {}),
        }),
      });
      const json = (await response.json().catch(() => ({}))) as StatusPayload & {
        success?: boolean;
        payment_option?: string;
        direct_debit?: { setup_url?: string; setup_complete?: boolean };
      };
      if (!response.ok || json.success === false) {
        setFieldErrors(json.error?.invalid_fields || {});
        throw new Error(json.error?.message || "Unable to create this enrolment.");
      }
      applyStatus(json);
      if (!isPayInFull) {
        const nextSetupUrl = json.direct_debit?.setup_url || "";
        setSetupUrl(nextSetupUrl);
        setSetupComplete(Boolean(json.direct_debit?.setup_complete));
        ddaSectionRef.current?.focus();
        ddaSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        return nextSetupUrl;
      }
      cardSectionRef.current?.focus();
      cardSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return null;
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Unable to create this enrolment.";
      setError(message);
      setSectionErrors((current) => ({
        ...current,
        dda: message,
      }));
      (isPayInFull ? cardSectionRef : ddaSectionRef).current?.focus();
      return null;
    } finally {
      creatingRef.current = false;
      setBusy(false);
    }
  }

  async function postPreparation(key: string): Promise<DirectDebitPreparationResult> {
    const started = performance.now();
    const revision = ++preparationRevisionRef.current;
    const context = preparationContextRef.current;
    if (directDebitPreparationKey(context) !== key) {
      return { ok: false, message: "", superseded: true };
    }
    const createPlan = hostedCheckoutCreatePlan({
      mode: paymentMode,
      selectedOption: resolvedPaymentOption,
      plan: context.plan,
    });
    if (!createPlan || createPlan.paymentOption !== "interest_free_payment_plan") {
      return { ok: false, message: "Complete your details before setting up Direct Debit." };
    }
    persistDraft();
    try {
      const response = await fetch("/api/enrolment-checkout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          providerSlug: tenant.slug,
          courseSlug: course.slug,
          student: context.student,
          plan: createPlan,
          preparationRevision: revision,
          preparationBrowserId: preparationBrowserIdRef.current,
          checkoutAttemptId: checkoutAttemptId(),
        }),
      });
      const json = (await response.json().catch(() => ({}))) as StatusPayload & {
        success?: boolean;
        session_superseded?: boolean;
        direct_debit?: {
          setup_url?: string | null;
          setup_complete?: boolean;
          processing_state?: string | null;
        };
        error?: { code?: string; message?: string; invalid_fields?: Record<string, string> };
      };
      if (preparationRevisionRef.current !== revision || json.session_superseded) {
        return { ok: false, message: "", superseded: true };
      }
      if (!response.ok || json.success === false) {
        const code = json.error?.code ? ` (${json.error.code})` : "";
        return {
          ok: false,
          message: `${json.error?.message || "Unable to create this enrolment."}${code}`,
        };
      }
      const nextSetupUrl = json.direct_debit?.setup_url || "";
      if (!nextSetupUrl) {
        const state = json.direct_debit?.processing_state;
        return {
          ok: false,
          message: state
            ? `Unable to start Direct Debit setup. (${state})`
            : "Unable to start Direct Debit setup.",
        };
      }
      if (preparationKeyRef.current === key) {
        setPrepareMs(Math.round(performance.now() - started));
      }
      return {
        ok: true,
        setupUrl: nextSetupUrl,
        checkoutId: json.checkout?.checkout_id || null,
      };
    } catch (caught) {
      return {
        ok: false,
        message: caught instanceof Error ? caught.message : "Unable to create this enrolment.",
      };
    }
  }
  postPreparationRef.current = postPreparation;

  async function startDirectDebitSetup() {
    if (reviewMode) {
      const nextErrors = validateStudentDetails(resolvedStudent, {
      requireMobile: mobileRequired,
    });
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setSectionErrors((current) => ({
          ...current,
          student: "Complete your details before setting up Direct Debit.",
          dda:
            nextErrors.mobile ||
            "Complete your details before setting up Direct Debit.",
        }));
        studentSectionRef.current?.focus();
        return;
      }
      const advance = reviewDirectDebitAdvance();
      setSetupUrl(advance.setupUrl);
      setSetupComplete(advance.setupComplete);
      setCheckoutId(advance.checkoutId);
      setSectionErrors((current) => ({ ...current, dda: undefined }));
      ddaSectionRef.current?.focus();
      return;
    }
    if (isPayInFull || setupComplete) {
      return;
    }
    if (ddaOpeningRef.current || busy) {
      ddaPopupRef.current?.focus();
      return;
    }
    if (ddaPopupOpen) {
      ddaPopupRef.current?.focus();
      return;
    }

    const nextErrors = validateStudentDetails(resolvedStudent, {
      requireMobile: mobileRequired,
    });
    if (Object.keys(nextErrors).length > 0 && !alreadyCreated) {
      await createCheckout();
      return;
    }

    ddaOpeningRef.current = true;
    setAwaitingDirectDebit(true);
    const openedAt = performance.now();
    let sameTabUrl: string | null = null;
    const detailKey = directDebitPreparationKey({
      student: resolvedStudent,
      plan: preparationPlan,
    });
    const detailsChanged =
      Boolean(preparedDetailKeyRef.current) && preparedDetailKeyRef.current !== detailKey;
    const reusableSetupUrl = detailsChanged ? "" : setupUrl;
    try {
      const result = await runDdaSetupClick({
        popupOpen: false,
        alreadyCreated: Boolean(reusableSetupUrl),
        setupUrl: reusableSetupUrl,
        setupComplete,
        canCreate: canCreate || Boolean(alreadyCreated && setupUrl),
        preferDesktopPopup: shouldUseDesktopDdaPopup({
          innerWidth: window.innerWidth,
          userAgent: window.navigator.userAgent,
        }),
        screen: window,
        openWindow(url, name, features) {
          const popup = window.open(url, name, features);
          if (!popup) {
            return null;
          }
          try {
            popup.document.write(ddaPopupPreparingHtml());
            popup.document.close();
          } catch {
            // Some browsers block writing into the blank popup; navigation still works.
          }
          ddaPopupRef.current = popup;
          setDdaPopupOpen(true);
          return {
            get closed() {
              return popup.closed;
            },
            focus: () => {
              popup.focus();
            },
            close: () => {
              popup.close();
            },
            assign: (nextUrl: string) => {
              popup.location.replace(nextUrl);
            },
          };
        },
        async createOrLoad() {
          const key = directDebitPreparationKey({
            student: resolvedStudent,
            plan: preparationPlan,
          });
          if (setupUrl && preparedDetailKeyRef.current === key) {
            setOpenMs(Math.round(performance.now() - openedAt));
            return { setupUrl };
          }
          let prepared = await preparationQueueRef.current.request(key, () =>
            postPreparationRef.current(key),
          );
          if (!prepared.ok && prepared.superseded) {
            const recovered = preparationQueueRef.current.successfulResult();
            if (recovered?.setupUrl) {
              prepared = recovered;
            }
          }
          setOpenMs(Math.round(performance.now() - openedAt));
          if (!prepared.ok || !prepared.setupUrl) {
            if (!prepared.ok && prepared.superseded) {
              return { setupUrl };
            }
            const message =
              !prepared.ok && prepared.message
                ? prepared.message
                : "Unable to start Direct Debit setup.";
            setError(message);
            setSectionErrors((current) => ({ ...current, dda: message }));
            throw new Error(message);
          }
          preparedDetailKeyRef.current = key;
          setSetupUrl(prepared.setupUrl);
          if (prepared.checkoutId) {
            setCheckoutId(prepared.checkoutId);
          }
          setSectionErrors((current) => ({ ...current, dda: undefined }));
          return { setupUrl: prepared.setupUrl };
        },
      });
      if (result.closedPopupOnError) {
        ddaPopupRef.current = null;
        setDdaPopupOpen(false);
      }
      if (result.usedSameTabFallback && result.navigatedPopupTo) {
        sameTabUrl = result.navigatedPopupTo;
      }
    } finally {
      ddaOpeningRef.current = false;
      setAwaitingDirectDebit(false);
    }
    if (sameTabUrl) {
      window.location.assign(sameTabUrl);
    }
  }

  async function confirmPayInFullFromServer() {
    if (reviewMode) {
      return null;
    }
    const confirmDeclarations = hostedCheckoutConfirmDeclarations({
      selectedOption: resolvedPaymentOption,
      declarations,
      providerStudentAgreement: providerAgreement,
    });
    if (!confirmDeclarations) {
      return;
    }
    const response = await fetch("/api/enrolment-checkout/confirm", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        declarations: confirmDeclarations,
      }),
    });
    const json = (await response.json().catch(() => ({}))) as StatusPayload & {
      success?: boolean;
      already_confirmed?: boolean;
      error?: { code?: string; message?: string };
    };
    if (json.already_confirmed || isConfirmedCheckoutStatus(json.checkout?.status)) {
      setConfirmed(true);
      setCheckoutStatus(json.checkout?.status || "confirmed");
      clearStoredDraft(tenant.slug, course.slug);
      clearCheckoutAttempt();
      return json;
    }
    if (!response.ok || json.success === false) {
      const code = json.error?.code || "";
      setConfirmCode(code);
      if (code === "PAYMENT_PROCESSING") {
        return json;
      }
      throw new Error(json.error?.message || "Unable to confirm this enrolment.");
    }
    setCheckoutStatus(json.checkout?.status || "confirmed");
    setConfirmed(true);
    clearStoredDraft(tenant.slug, course.slug);
    clearCheckoutAttempt();
    return json;
  }

  async function payInFullNow() {
    if (reviewMode) {
      setSectionErrors((current) => ({
        ...current,
        review: "Review mode does not take a card payment.",
      }));
      return;
    }
    if (payingRef.current || busy || alreadyConfirmed) {
      return;
    }
    if (!pifDeclarationsOk) {
      setSectionErrors((current) => ({
        ...current,
        review: "Accept the required declarations before paying.",
      }));
      reviewSectionRef.current?.focus();
      return;
    }
    const api = stripeApiRef.current;
    if (!api || !clientSecret) {
      setSectionErrors((current) => ({
        ...current,
        review: "Card payment is still loading. Please wait a moment.",
      }));
      return;
    }
    payingRef.current = true;
    setBusy(true);
    setError("");
    setConfirmCode(null);
    setSectionErrors((current) => ({ ...current, review: undefined }));
    let paymentReceived = stripeSucceeded;
    try {
      const result = await confirmPayInFullElementsPayment({
        stripe: api.stripe,
        elements: api.elements,
        clientSecret,
        returnUrl: window.location.href,
      });
      if (result.error) {
        setConfirmCode("PAYMENT_FAILED");
        throw new Error(result.error.message || "Payment not completed.");
      }
      const status = result.paymentIntent?.status;
      setStripeStatus(status || null);
      if (status === "processing" || status === "requires_action") {
        setConfirmCode("PAYMENT_PROCESSING");
        return;
      }
      if (status !== "succeeded") {
        setConfirmCode("PAYMENT_FAILED");
        throw new Error("Payment not completed.");
      }
      setStripeSucceeded(true);
      paymentReceived = true;
      let posted = ledgerPosted;
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const statusResponse = await fetch("/api/enrolment-checkout/status", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });
        const statusJson = (await statusResponse.json().catch(() => ({}))) as StatusPayload;
        if (statusResponse.ok) {
          applyStatus(statusJson);
          if (enrolmentCompleteFromBrowser({
            stripeSucceeded: true,
            checkoutStatus: statusJson.checkout?.status,
            ledgerPosted: Boolean(statusJson.card_payment?.ledger_posted),
          })) {
            return;
          }
          posted = Boolean(statusJson.card_payment?.ledger_posted);
          if (posted) {
            break;
          }
        }
        await new Promise((resolve) => window.setTimeout(resolve, POLL_MS));
      }
      try {
        await confirmPayInFullFromServer();
      } catch (confirmError) {
        setServerErrorAfterPayment(true);
        throw confirmError;
      }
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Payment not completed.";
      if (paymentReceived) {
        setServerErrorAfterPayment(true);
        setError("");
        setSectionErrors((current) => ({
          ...current,
          review: payInFullReviewErrorAfterPayment(message),
        }));
      } else {
        setError(message);
        setSectionErrors((current) => ({ ...current, review: message }));
      }
      reviewSectionRef.current?.focus();
    } finally {
      payingRef.current = false;
      setBusy(false);
    }
  }

  async function confirmCheckout() {
    if (reviewMode) {
      if (
        !shouldConfirmCheckout({
          studentValid,
          setupComplete,
          declarationsAccepted: accepted,
          userClickedConfirm: true,
          busy,
          alreadyConfirmed,
        })
      ) {
        setSectionErrors((current) => ({
          ...current,
          review: "Accept the required declarations after Direct Debit is authorised.",
        }));
        reviewSectionRef.current?.focus();
        return;
      }
      const advance = reviewConfirmAdvance();
      setAgreementNumber(advance.agreementNumber);
      setCheckoutStatus(advance.checkoutStatus);
      setConfirmed(advance.confirmed);
      return;
    }
    if (
      !shouldConfirmCheckout({
        studentValid,
        setupComplete,
        declarationsAccepted: accepted,
        userClickedConfirm: true,
        busy,
        alreadyConfirmed,
      })
    ) {
      setSectionErrors((current) => ({
        ...current,
        review: "Accept the required declarations after Direct Debit is authorised.",
      }));
      reviewSectionRef.current?.focus();
      return;
    }

    setBusy(true);
    setError("");
    setSectionErrors((current) => ({ ...current, review: undefined }));
    try {
      const confirmDeclarations = hostedCheckoutConfirmDeclarations({
        selectedOption: resolvedPaymentOption,
        declarations,
        providerStudentAgreement: providerAgreement,
      });
      if (!confirmDeclarations) {
        return;
      }
      const confirmStarted = performance.now();
      const response = await fetch("/api/enrolment-checkout/confirm", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ declarations: confirmDeclarations }),
      });
      const json = (await response.json().catch(() => ({}))) as StatusPayload & {
        success?: boolean;
        already_confirmed?: boolean;
        timings?: Record<string, unknown>;
      };
      setConfirmBrowserMs(Math.round(performance.now() - confirmStarted));
      if (json.timings && typeof json.timings === "object") {
        setConfirmServerTimings(json.timings);
      }
      if (!response.ok || json.success === false) {
        throw new Error(json.error?.message || "Unable to confirm this enrolment.");
      }
      setAgreementNumber(json.agreement?.number || null);
      setCheckoutStatus(json.checkout?.status || "confirmed");
      setConfirmed(true);
      clearStoredDraft(tenant.slug, course.slug);
      clearCheckoutAttempt();
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "Unable to confirm this enrolment.";
      setError(message);
      setSectionErrors((current) => ({ ...current, review: message }));
      reviewSectionRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  if (paymentMode === "neither" && !alreadyConfirmed) {
    return (
      <div
        className={styles.page}
        data-testid="nz-enrolment-unavailable"
        style={tenantCssVars(tenant) as CSSProperties}
      >
        <div className={styles.shell}>
          <section className={styles.form} aria-labelledby="nz-enrolment-unavailable-heading">
            <div className={styles.section}>
              <h1 id="nz-enrolment-unavailable-heading">Enrolment unavailable</h1>
              <p className={styles.lead}>
                This course has no eligible payment option on this checkout.
              </p>
            </div>
          </section>
        </div>
      </div>
    );
  }


  function selectPaymentOption(next: NzPaymentOptionId) {
    if (paymentMethodSwitchLocked({ checkoutCreated: Boolean(setupUrl || checkoutId) })) {
      setError("This enrolment is already set up. Refresh to start a different payment method.");
      return;
    }
    const cleared = clearedStateForPaymentSwitch();
    setPaymentChoiceTouched(true);
    setPaymentOption(next);
    setSetupUrl(cleared.setupUrl);
    setSetupComplete(cleared.setupComplete);
    setClientSecret(cleared.clientSecret);
    setPublishableKey(cleared.publishableKey);
    setLedgerPosted(cleared.ledgerPosted);
    setStripeSucceeded(cleared.stripeSucceeded);
    setStripeStatus(cleared.stripeStatus);
    setServerErrorAfterPayment(cleared.serverErrorAfterPayment);
    setConfirmCode(cleared.confirmCode);
    setDeclarations(cleared.declarations);
    stripeApiRef.current = null;
    setSectionErrors({});
    setError("");
  }

  if (configurationUnavailable) {
    return <NzCourseConfigurationUnavailable tenant={tenant} />;
  }

  if (alreadyConfirmed) {
    const studentName = confirmationStudentName(student);
    const pifSuccess = isPayInFull
      ? payInFullSuccessCopy({
          courseName: course.name,
          providerName: tenant.displayName,
          amountLabel: formatNzdFromCents(displayedCoursePriceCents),
          checkoutId,
        })
      : null;
    const schedule =
      pifSuccess || !preview ? null : paymentPlanConfirmationNarrative(preview);
    const confirmationRows = pifSuccess
      ? decorateConfirmationRows([
          ...pifSuccess.rows.slice(0, 2),
          ...(studentName
            ? [{ label: "Student", value: studentName, group: "course" as const }]
            : []),
          ...(payNowGstRows || []).map((row) => ({ ...row, group: "course" as const })),
          ...pifSuccess.rows.slice(2).map((row) =>
            row.label === "Reference" ? { ...row, label: "Checkout reference" } : row,
          ),
        ])
      : paymentPlanConfirmationRows({
          courseName: course.name,
          providerName: tenant.displayName,
          studentName,
          courseFeeLabel: formatNzdFromCents(course.paymentPlanCourseFeeCents),
          courseFeeRows: planGstRows?.map((row) => ({
            ...row,
            group: "course" as const,
          })),
          agreementNumber,
          checkoutId,
        });
    return (
      <>
      <ProviderNativeHeader tenant={tenant} course={course} />
      <div
        className={styles.page}
        data-testid={reviewMode ? "nz-review-confirmation" : "nz-enrolment-confirmed"}
        data-review-mode={reviewMode ? "true" : "false"}
        data-payment-option={isPayInFull ? "pay_in_full" : "payment_plan"}
        data-confirm-browser-ms={confirmBrowserMs ?? undefined}
        data-confirm-visible-ms={
          typeof confirmServerTimings?.visible_ms === "number"
            ? confirmServerTimings.visible_ms
            : undefined
        }
        data-confirm-handler-ms={
          typeof confirmServerTimings?.handler_ms === "number"
            ? confirmServerTimings.handler_ms
            : undefined
        }
        data-confirm-bff-ms={
          typeof confirmServerTimings?.bff_ms === "number"
            ? confirmServerTimings.bff_ms
            : undefined
        }
        data-confirm-pe-ms={
          typeof confirmServerTimings?.pe_ms === "number"
            ? confirmServerTimings.pe_ms
            : undefined
        }
        data-confirm-catalogue-ms={
          typeof confirmServerTimings?.catalogue_ms === "number"
            ? confirmServerTimings.catalogue_ms
            : undefined
        }
        style={tenantCssVars(tenant) as CSSProperties}
      >
        <div className={styles.shell}>
          <EnrolmentConfirmation
            heading={
              reviewMode
                ? REVIEW_CONFIRMATION_HEADING
                : pifSuccess?.heading || NZ_CONFIRMATION_COPY.heading
            }
            lead={
              reviewMode
                ? REVIEW_CONFIRMATION_LEAD
                : pifSuccess
                  ? pifSuccess.lead
                  : NZ_CONFIRMATION_COPY.lead
            }
            schedule={schedule}
            scheduleNote={
              !reviewMode && !pifSuccess && !schedule
                ? NZ_CONFIRMATION_COPY.scheduleFallback
                : null
            }
            rows={confirmationRows}
            nextSteps={
              reviewMode
                ? null
                : pifSuccess
                  ? NZ_PAY_IN_FULL_CONFIRMATION_NEXT_STEPS
                  : NZ_CONFIRMATION_COPY.nextSteps
            }
            returnHref={returnToProviderUrl}
            returnLabel={
              tenant.presentation.returnToProviderLabel || `Return to ${tenant.displayName}`
            }
          />
          <StudentPayAttribution />
        </div>
      </div>
      </>
    );
  }

  if (courseSummary) {
    const belaBankPhase = setupComplete
      ? "complete"
      : sectionErrors.dda || preparationState === "failed"
        ? "failed"
        : awaitingDirectDebit || preparationState === "preparing"
          ? "preparing"
          : ddaPopupOpen || setupUrl
            ? "awaiting"
            : "ready";
    return (
      <BelaAuCheckout
        tenant={tenant}
        course={course}
        student={resolvedStudent}
        fieldErrors={fieldErrors}
        onStudentChange={updateStudent}
        onFieldErrors={setFieldErrors}
        firstPaymentDate={resolvedFirstPaymentDate}
        paymentWindow={paymentDateWindow}
        onFirstPaymentDate={(value) => {
          paymentDateTouchedRef.current = true;
          setFirstPaymentDate(value);
        }}
        preview={preview}
        plan={display}
        offerLabel={blackFridayOffer ? "Black Friday offer" : null}
        kitLabel={kitDisclosure}
        declarations={declarations}
        onDeclarations={setDeclarations}
        bankPhase={belaBankPhase}
        requireMobile={mobileRequired}
        bankError={sectionErrors.dda || sectionErrors.student || error || null}
        onStartBank={() => {
          setSectionErrors((current) => ({ ...current, dda: undefined }));
          setError("");
          void startDirectDebitSetup();
        }}
        enrolReady={
          studentValid &&
          Boolean(resolvedFirstPaymentDate) &&
          setupComplete &&
          accepted &&
          !busy
        }
        enrolBusy={busy}
        enrolError={sectionErrors.review || null}
        detailsNotice={
          detailsUnrecoverable
            ? checkoutDetailsRecoveryNotice({
                setupComplete: true,
                studentStarted: false,
                recovered: false,
              })
            : null
        }
        onEnrol={() => {
          void confirmCheckout();
        }}
      />
    );
  }

  return (
    <>
    <ProviderNativeHeader tenant={tenant} course={course} />
    <div
      className={styles.page}
      data-testid="nz-enrolment-single-page"
      data-review-mode={reviewMode ? "true" : "false"}
      data-payment-mode={paymentMode}
      data-selected-option={resolvedPaymentOption}
      data-summary={courseSummary ? "course_card" : undefined}
      style={tenantCssVars(tenant) as CSSProperties}
    >
      <div className={styles.shell}>
        <div className={courseSummary ? styles.courseLayout : undefined}>
        <div className={courseSummary ? styles.courseMain : undefined}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>{tenant.displayName}</p>
            {showsCourseCategory(tenant) && course.category ? (
              <p className={styles.category}>{course.category}</p>
            ) : null}
            <h1>{course.name}</h1>
            <p className={styles.lead}>
              {isPayInFull
                ? "Complete your enrolment and pay your course fee below."
                : "Complete your enrolment and set up your StudentPay payment plan below."}
            </p>
            {courseWebsiteUrl ? (
              <p className={styles.courseLink}>
                <a href={courseWebsiteUrl} data-testid="nz-course-page-link">
                  {courseWebsiteLinkLabel(tenant, course)}
                </a>
              </p>
            ) : null}
          </div>
          {courseSummary ? null : (
          <aside className={styles.heroCard} aria-label="Course fee">
            <p className={styles.fee}>
              {formatNzdFromCents(
                isPayInFull ? displayedCoursePriceCents : course.paymentPlanCourseFeeCents,
              )}
            </p>
            <p className={styles.feeLabel}>
              {showGstBreakdown ? "Total incl. GST" : "Course fee"}
            </p>
            <p className={styles.planAmount}>
              {isPayInFull
                ? "Pay now"
                : display?.regularLabel || "Weekly payment plan"}
            </p>
            <p className={styles.feeHint}>
              {isPayInFull ? "Pay in full today" : "StudentPay payment plan"}
            </p>
          </aside>
          )}
        </header>

        {error && !sectionErrors.dda && !sectionErrors.review && !sectionErrors.student ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}

        <div className={styles.form}>
          <CheckoutSection
            number={1}
            title={copy.paymentSectionTitle}
            status={planStatus}
            testId="nz-section-plan"
          >
            {planLead ? <p className={styles.lead}>{planLead}</p> : null}
            {(!courseSummary || !display || !preview || renderFlags.showPayInFullSummary) && kitDisclosure ? (
              <p className={styles.note} data-testid="nz-kit-disclosure">
                {kitDisclosure}
              </p>
            ) : null}
            {courseSummary && display && preview && !renderFlags.showPaymentMethodRadios && !renderFlags.showPayInFullSummary ? (
              <div className={styles.planCard} data-testid="nz-bela-plan-card">
                <div className={styles.planCardHead}>
                  <h3>{course.name}</h3>
                  {blackFridayOffer ? <p className={styles.offerBadge}>Black Friday offer</p> : null}
                </div>
                <div className={styles.planHighlight}>
                  <p className={styles.planWeekly}>
                    {formatNzdFromCents(preview.regularInstalmentAmountCents)}
                    <span>/{preview.frequency === "Weekly" ? "week" : preview.frequency.toLowerCase()}</span>
                  </p>
                  <p>{display.upfrontLabel}</p>
                </div>
                <dl className={styles.planStats}>
                  <div>
                    <dt>Course price</dt>
                    <dd data-testid="nz-authoritative-price">
                      {formatNzdFromCents(course.paymentPlanCourseFeeCents)}
                    </dd>
                  </div>
                  <div>
                    <dt>Upfront</dt>
                    <dd>{formatNzdFromCents(preview.upfrontAmountCents)}</dd>
                  </div>
                  <div>
                    <dt>Payments</dt>
                    <dd>{preview.numberOfInstalments}</dd>
                  </div>
                  <div>
                    <dt>Total</dt>
                    <dd>{display.totalLabel}</dd>
                  </div>
                </dl>
                {display.finalPaymentLabel ? (
                  <p className={styles.planResidual}>{display.finalPaymentLabel}</p>
                ) : null}
                {kitDisclosure ? (
                  <p className={styles.kitPanel} data-testid="nz-kit-disclosure">
                    {kitDisclosure}
                  </p>
                ) : null}
              </div>
            ) : renderFlags.showPaymentMethodRadios ? null : (
            <dl className={`${styles.review} ${styles.planFacts}`}>
              <dt>Course</dt>
              <dd>{course.name}</dd>
              {selectedGstRows ? (
                selectedGstRows.map((row) => (
                  <Fragment key={row.label}>
                    <dt>{row.label}</dt>
                    <dd data-testid={row.label === `Total incl. ${taxPresentation?.label}` ? "nz-authoritative-price" : undefined}>
                      {row.value}
                    </dd>
                  </Fragment>
                ))
              ) : (
                <>
                  <dt>{isPayInFull ? "Course price" : "Course fee"}</dt>
                  <dd data-testid="nz-authoritative-price">
                    {formatNzdFromCents(
                      isPayInFull ? displayedCoursePriceCents : course.paymentPlanCourseFeeCents,
                    )}
                  </dd>
                </>
              )}
              {renderFlags.showPayInFullSummary ? (
                <>
                  <dt>Pay now</dt>
                  <dd data-testid="nz-pay-in-full-today">
                    {formatNzdFromCents(displayedCoursePriceCents)} today
                  </dd>
                </>
              ) : renderFlags.showPlanSchedule ? (
                <>
                  <dt>Payment plan</dt>
                  <dd>
                    {display?.regularLabel || "Weekly payment plan"}
                    <br />
                    {display?.upfrontLabel || "$0.00 upfront"}
                  </dd>
                  <dt>Schedule</dt>
                  <dd>
                    {display?.regularCountLabel}
                    {display?.finalPaymentLabel ? (
                      <>
                        <br />
                        {display.finalPaymentLabel}
                      </>
                    ) : null}
                  </dd>
                  <dt>Total</dt>
                  <dd>{display?.totalLabel}</dd>
                </>
              ) : null}
            </dl>
            )}

            {derivedPlan || !renderFlags.showPlanSchedule || renderFlags.showPaymentMethodRadios ? null : (
              <div className={styles.grid}>
                <TextField
                  label="Payment-plan deposit (NZD)"
                  name="upfront"
                  type="number"
                  value={String(resolvedUpfront / 100)}
                  disabled={planLocked}
                  onChange={(value) =>
                    setUpfrontAmountCents(Math.round(Number(value || 0) * 100))
                  }
                />
                <label className={styles.field}>
                  <span>Frequency</span>
                  <select
                    value={resolvedFrequency}
                    disabled={planLocked}
                    onChange={(event) =>
                      setFrequency(event.target.value as typeof frequency)
                    }
                  >
                    {tenant.checkout.availableFrequencies.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>
                <TextField
                  label="Number of instalments"
                  name="instalments"
                  type="number"
                  value={String(resolvedInstalments)}
                  disabled={planLocked}
                  onChange={(value) => setNumberOfInstalments(Number(value || 0))}
                />
              </div>
            )}

            {renderFlags.showPaymentMethodRadios ? (
              <fieldset className={styles.choiceGrid} data-testid="nz-pay-in-full-secondary">
                <legend className={styles.choiceLegend}>Choose how to pay</legend>
                {renderFlags.showPayInFullChoice ? (
                <label
                  className={styles.choiceCard}
                  data-choice="pay-now"
                  data-hierarchy={tenant.checkout.paymentChoicePresentation || undefined}
                  data-layout={compactPricing ? "compact-pricing" : undefined}
                  data-selected={isPayInFull ? "true" : undefined}
                  data-testid="nz-pay-in-full-choice"
                >
                  <input
                    type="radio"
                    name="how-to-pay"
                    checked={isPayInFull}
                    disabled={planLocked}
                    onChange={() => selectPaymentOption("pay_in_full")}
                  />
                  <span className={styles.choiceCardInner}>
                    <span className={styles.choiceCardMain}>
                      <span className={styles.choiceCardHeading}>
                        <strong>{NZ_PAY_IN_FULL_COPY.choiceTitle}</strong>
                        {payNowSavingBadge ? (
                          <span className={styles.savingBadge} data-testid="nz-pay-now-saving">
                            {payNowSavingBadge}
                          </span>
                        ) : null}
                      </span>
                      <em data-testid="nz-pay-now-amount" className={showGstBreakdown && tenant.checkout.paymentChoicePresentation !== "savings_hierarchy" ? styles.srOnly : undefined}>
                        <span data-testid="nz-authoritative-price">
                          {tenant.checkout.paymentChoicePresentation === "savings_hierarchy" && payNowGstRows
                            ? `${payNowGstRows[0]?.value} + GST`
                            : formatNzdFromCents(course.paymentInFullCourseFeeCents)}
                        </span>
                      </em>
                      <span className={styles.choiceCardBody} data-testid="nz-pay-now-body">
                        {tenant.checkout.paymentChoicePresentation === "savings_hierarchy"
                          ? "One-off payment"
                          : payNowBody}
                      </span>
                      {showGstBreakdown && taxPresentation && !compactPricing ? (
                        <TaxBreakdown
                          grossCents={course.paymentInFullCourseFeeCents}
                          tax={taxPresentation}
                          testId="nz-pay-now-gst"
                        />
                      ) : null}
                      {isPayInFull ? (
                        <span className={styles.srOnly} data-testid="nz-pay-in-full-today">
                          {formatNzdFromCents(displayedCoursePriceCents)} today
                        </span>
                      ) : null}
                    </span>
                    {showGstBreakdown && taxPresentation && compactPricing ? (
                      <TaxBreakdown
                        compact
                        grossCents={course.paymentInFullCourseFeeCents}
                        tax={taxPresentation}
                        testId="nz-pay-now-gst"
                      />
                    ) : null}
                  </span>
                </label>
                ) : null}
                {renderFlags.showPaymentPlanChoice ? (
                <label
                  className={styles.choiceCard}
                  data-choice="payment-plan"
                  data-hierarchy={tenant.checkout.paymentChoicePresentation || undefined}
                  data-layout={compactPricing ? "compact-pricing" : undefined}
                  data-selected={!isPayInFull ? "true" : undefined}
                  data-testid="nz-payment-plan-choice"
                >
                  <input
                    type="radio"
                    name="how-to-pay"
                    checked={!isPayInFull}
                    disabled={planLocked}
                    onChange={() => selectPaymentOption("interest_free_payment_plan")}
                  />
                  <span className={styles.choiceCardInner}>
                    <span className={styles.choiceCardMain}>
                      <span className={styles.choiceCardHeading}>
                        <strong>{NZ_PAYMENT_PLAN_CHOICE_COPY.title}</strong>
                      </span>
                      <em data-testid="nz-payment-plan-amount">
                        {tenant.checkout.paymentChoicePresentation === "savings_hierarchy" && preview
                          ? `${formatCompactNzdFromCents(preview.regularInstalmentAmountCents)} / week`
                          : planChoice?.weeklyAmountLabel ||
                            display?.regularLabel ||
                            formatNzdFromCents(course.paymentPlanCourseFeeCents)}
                        {tenant.checkout.paymentChoicePresentation === "savings_hierarchy" || !planChoice ? null : (
                          <span className={styles.choiceCardPeriod}> {planChoice.periodSuffix}</span>
                        )}
                      </em>
                      {showGstBreakdown && taxPresentation && !compactPricing ? (
                        <TaxBreakdown
                          grossCents={course.paymentPlanCourseFeeCents}
                          tax={taxPresentation}
                          testId="nz-payment-plan-gst"
                        />
                      ) : null}
                      <span className={styles.choiceCardBody} data-testid="nz-payment-plan-body">
                        {tenant.checkout.hidePlanScheduleDetails
                          ? "Interest-free payment plan"
                          : showGstBreakdown
                            ? [
                                display?.regularCountLabel,
                                display?.finalPaymentLabel
                                  ? display.finalPaymentLabel.replace(/^Final payment of /, "Final payment ")
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(". ")
                            : planChoice?.body || NZ_PAYMENT_PLAN_CHOICE_COPY.lead}
                      </span>
                      {planChoice && !showGstBreakdown && !tenant.checkout.hidePlanScheduleDetails ? (
                        <small data-testid="nz-payment-plan-total">{planChoice.totalLine}</small>
                      ) : null}
                    </span>
                    {showGstBreakdown && taxPresentation && compactPricing ? (
                      <TaxBreakdown
                        compact
                        grossCents={course.paymentPlanCourseFeeCents}
                        tax={taxPresentation}
                        testId="nz-payment-plan-gst"
                      />
                    ) : null}
                  </span>
                </label>
                ) : null}
              </fieldset>
            ) : null}
            {!preview && renderFlags.allowPlanPreview ? (
              <p className={styles.error} role="alert">
                This plan cannot be reconciled in integer cents.
              </p>
            ) : null}
          </CheckoutSection>

          <CheckoutSection
            number={2}
            title={NZ_STUDENT_DETAILS_COPY.heading}
            status={studentStatus}
            testId="nz-section-student"
            sectionRef={studentSectionRef}
          >
            <p className={styles.lead}>
              {copy.studentLead}{" "}
              <a
                className={styles.privacyLink}
                data-testid="nz-student-privacy-link"
                href={tenant.privacyUrl}
              >
                {NZ_STUDENT_PRIVACY_LINK_LABEL}
              </a>
            </p>
            {sectionErrors.student ? (
              <p className={styles.error} role="alert">
                {sectionErrors.student}
              </p>
            ) : null}
            <div className={`${styles.grid} ${styles.studentGrid}`}>
              <TextField
                label="First name"
                name="given-name"
                autoComplete="given-name"
                value={resolvedStudent.firstName}
                error={fieldErrors.firstName}
                errorRef={fieldErrors.firstName ? firstErrorRef : undefined}
                onChange={(value) => updateStudent("firstName", value)}
              />
              <TextField
                label="Last name"
                name="family-name"
                autoComplete="family-name"
                value={resolvedStudent.lastName}
                error={fieldErrors.lastName}
                onChange={(value) => updateStudent("lastName", value)}
              />
              <TextField
                label="Date of birth"
                name="bday"
                type="date"
                autoComplete="bday"
                value={resolvedStudent.dateOfBirth}
                error={fieldErrors.dateOfBirth}
                span={!courseSummary}
                onChange={(value) => updateStudent("dateOfBirth", value)}
              />
              <TextField
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                value={resolvedStudent.email}
                error={fieldErrors.email}
                span={!courseSummary}
                onChange={(value) => updateStudent("email", value)}
              />
              <TextField
                label="Mobile"
                name="tel"
                type="tel"
                autoComplete="tel"
                value={resolvedStudent.mobile}
                error={
                  fieldErrors.mobile ||
                  (resolvedStudent.mobile.trim()
                    ? validateStudentDetails({ mobile: resolvedStudent.mobile }).mobile
                    : undefined)
                }
                span={!courseSummary}
                onChange={(value) => updateStudent("mobile", value)}
              />
              <TextField
                label="Country"
                name="country-name"
                autoComplete="country-name"
                value={resolvedStudent.country}
                error={fieldErrors.country}
                span={!courseSummary}
                onChange={(value) => updateStudent("country", value)}
              />
              <TextField
                label="Street address"
                name="address-line1"
                autoComplete="address-line1"
                value={resolvedStudent.streetAddress}
                error={fieldErrors.streetAddress}
                span
                onChange={(value) => updateStudent("streetAddress", value)}
              />
              <div className={styles.addressRow}>
                <TextField
                  label="Suburb"
                  name="address-level3"
                  autoComplete="address-line2"
                  value={resolvedStudent.suburb}
                  error={fieldErrors.suburb}
                  onChange={(value) => updateStudent("suburb", value)}
                />
                <TextField
                  label="City / region"
                  name="address-level1"
                  autoComplete="address-level1"
                  value={resolvedStudent.region}
                  error={fieldErrors.region}
                  onChange={(value) => {
                    setStudent((current) => {
                      const base = checkoutStudentForDisplay(current, storedDraft?.student);
                      return { ...base, region: value, city: value };
                    });
                  }}
                />
                <TextField
                  label="Postcode"
                  name="postal-code"
                  autoComplete="postal-code"
                  value={resolvedStudent.postcode}
                  error={fieldErrors.postcode}
                  onChange={(value) => updateStudent("postcode", value)}
                />
              </div>
            </div>
          </CheckoutSection>

          {renderFlags.showPayInFullSummary ? (
            <CheckoutSection
              number={3}
              title={NZ_PAY_IN_FULL_COPY.cardHeading}
              status={
                ledgerPosted || stripeSucceeded
                  ? "complete"
                  : clientSecret
                    ? "ready"
                    : studentValid
                      ? "ready"
                      : "not_started"
              }
              testId="nz-section-card"
              sectionRef={cardSectionRef}
            >
              <p className={styles.lead}>
                Pay {formatNzdFromCents(displayedCoursePriceCents)} securely by card. The amount
                cannot be changed.
              </p>
              {!alreadyCreated ? (
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary} ${styles.btnBlock}`}
                    disabled={!canCreate || busy}
                    onClick={() => void createCheckout()}
                  >
                    {busy ? "Preparing card payment…" : copy.continueCta}
                  </button>
                </div>
              ) : null}
              {clientSecret && publishableKey ? (
                <PayInFullCardForm
                  clientSecret={clientSecret}
                  publishableKey={publishableKey}
                  disabled={busy || alreadyConfirmed || pifPhase === "processing"}
                  onReady={(api) => {
                    stripeApiRef.current = api;
                  }}
                  onError={(message) => {
                    setSectionErrors((current) => ({ ...current, review: message }));
                  }}
                />
              ) : alreadyCreated ? (
                <p className={styles.note} role="status">
                  Loading secure card payment…
                </p>
              ) : null}
              {pifFailure.title ? (
                <div className={styles.completePanel} role="status" data-testid="nz-pay-in-full-status">
                  <h3>{pifFailure.title}</h3>
                  <p>{pifFailure.body}</p>
                </div>
              ) : null}
              {sectionErrors.dda ? (
                <p className={styles.error} role="alert">
                  {sectionErrors.dda}
                </p>
              ) : null}
            </CheckoutSection>
          ) : renderFlags.showDdaSection ? (
          <CheckoutSection
            number={3}
            title={NZ_DIRECT_DEBIT_COPY.heading}
            status={ddaStatus}
            testId="nz-section-dda"
            sectionRef={ddaSectionRef}
          >
            <p className={styles.lead}>
              {tenant.checkout.wording?.ddaLead ||
                "You are setting up a Direct Debit authority with StudentPay NZ. This is not a card payment."}
            </p>
            <div className={styles.ddaLayout}>
              {renderFlags.showFirstPaymentDate ? (
                <div className={courseSummary ? `${styles.ddaDateCol} ${styles.dateFrame}` : styles.ddaDateCol}>
                  <TextField
                    label="First payment date"
                    name="first-payment-date"
                    type="date"
                    value={resolvedFirstPaymentDate}
                    min={paymentDateWindow.min || undefined}
                    max={paymentDateWindow.max || undefined}
                    disabled={planLocked}
                    onChange={setFirstPaymentDate}
                  />
                  <p className={styles.ddaDateHint}>
                    <span>Selected date</span>
                    <strong>{formatEnrolmentDisplayDate(resolvedFirstPaymentDate)}</strong>
                    <span>
                      Scheduled payments start on{" "}
                      {formatEnrolmentDisplayDate(resolvedFirstPaymentDate)}.
                    </span>
                  </p>
                </div>
              ) : null}
              <div className={styles.ddaActionCol}>
                {setupComplete ? (
                  <div
                    className={styles.ddaStatusPanel}
                    data-state="complete"
                    data-testid={reviewMode ? "nz-review-dda" : "nz-dda-complete"}
                    role="status"
                  >
                    <h3>
                      {reviewMode
                        ? "Direct Debit preview"
                        : NZ_DIRECT_DEBIT_COPY.authorisedTitle}
                    </h3>
                    <p>
                      {reviewMode
                        ? REVIEW_DIRECT_DEBIT_MESSAGE
                        : NZ_DIRECT_DEBIT_COPY.authorisedBody}
                    </p>
                  </div>
                ) : (
                  <div
                    className={styles.ddaStatusPanel}
                    data-state={
                      preparingAuthorisation || ddaPopupOpen
                        ? "waiting"
                        : studentValid
                          ? "ready"
                          : "blocked"
                    }
                    data-dda-preparation={preparationState}
                    data-dda-prepare-ms={prepareMs ?? undefined}
                    data-dda-open-ms={openMs ?? undefined}
                  >
                    <div className={styles.ddaStatusActions}>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnPrimary} ${styles.btnBlock}`}
                        disabled={
                          (!canCreate && !alreadyCreated) ||
                          busy ||
                          awaitingDirectDebit ||
                          ddaPopupOpen
                        }
                        aria-describedby={ddaHelpId}
                        onClick={() => void startDirectDebitSetup()}
                      >
                        {directDebitActionLabel({
                          busy: busy || awaitingDirectDebit,
                          popupOpen: ddaPopupOpen,
                          alreadyCreated,
                          authorisationReady,
                        })}
                      </button>
                    </div>
                    {preparingAuthorisation ? (
                      <div data-testid="nz-dda-preparing" role="status">
                        <h3>{NZ_DIRECT_DEBIT_COPY.preparingTitle}</h3>
                        <p id={ddaHelpId}>{NZ_DIRECT_DEBIT_COPY.preparingBody}</p>
                      </div>
                    ) : ddaPopupOpen ? (
                      <div data-testid="nz-dda-waiting" role="status">
                        <h3>{NZ_DIRECT_DEBIT_COPY.waitingTitle}</h3>
                        <p id={ddaHelpId}>{NZ_DIRECT_DEBIT_COPY.waitingBody}</p>
                      </div>
                    ) : (
                      <p id={ddaHelpId} className={styles.ddaStatusCopy}>
                        {directDebitHelpCopy({
                          studentValid,
                          alreadyCreated,
                          authorisationReady,
                        })}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
            {ddaError ? (
              <p className={styles.error} role="alert">
                {ddaError}
              </p>
            ) : null}
          </CheckoutSection>
          ) : null}

          <CheckoutSection
            number={4}
            title={renderFlags.showPayInFullSummary ? NZ_REVIEW_COPY.payHeading : NZ_REVIEW_COPY.heading}
            status={reviewStatus}
            testId="nz-section-review"
            sectionRef={reviewSectionRef}
          >
            <div className={styles.reviewSplit}>
            {courseSummary ? null : (
            <aside
              className={styles.summaryCard}
              aria-label="Enrolment summary"
              data-testid="nz-enrolment-summary"
            >
              <h3>Your enrolment</h3>
            <dl className={styles.review}>
              <dt>Course</dt>
              <dd>{course.name}</dd>
              {selectedGstRows ? (
                selectedGstRows.map((row) => (
                  <Fragment key={row.label}>
                    <dt data-total={/total/i.test(row.label) ? "true" : undefined}>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </Fragment>
                ))
              ) : renderFlags.showPayInFullSummary ? (
                <>
                  <dt>Pay now</dt>
                  <dd>{formatNzdFromCents(displayedCoursePriceCents)}</dd>
                </>
              ) : (
                <>
                  <dt>Course fee</dt>
                  <dd>{formatNzdFromCents(course.paymentPlanCourseFeeCents)}</dd>
                </>
              )}
              {renderFlags.showPayInFullSummary ? (
                <>
                  <dt>Payment today</dt>
                  <dd>{formatNzdFromCents(displayedCoursePriceCents)}</dd>
                </>
              ) : null}
              {renderFlags.showPayInFullSummary ? null : renderFlags.showPlanSchedule ? (
                showGstBreakdown ? (
                  <>
                    <dt>Payment plan</dt>
                    <dd>
                      {tenant.checkout.hidePlanScheduleDetails && preview
                        ? `${formatCompactNzdFromCents(preview.regularInstalmentAmountCents)} / week`
                        : display?.regularLabel}
                    </dd>
                    {tenant.checkout.hidePlanScheduleDetails ? null : (
                    <>
                    <dt>Schedule</dt>
                    <dd>
                      {preview?.hasResidualFinal
                        ? `${preview.fullRegularInstalmentCount} × ${formatNzdFromCents(preview.regularInstalmentAmountCents)}`
                        : display?.regularCountLabel}
                      {display?.finalPaymentLabel ? (
                        <>
                          <br />
                          {display.finalPaymentLabel.replace(/^Final payment of /, "Final payment ")}
                        </>
                      ) : null}
                    </dd>
                    </>
                    )}
                    {renderFlags.showFirstPaymentDate ? (
                      <>
                        <dt>First payment date</dt>
                        <dd>
                          {tenant.checkout.hidePlanScheduleDetails
                            ? formatEnrolmentDisplayDate(resolvedFirstPaymentDate)
                            : resolvedFirstPaymentDate}
                        </dd>
                      </>
                    ) : null}
                  </>
                ) : (
                <>
                  <dt>Payment plan</dt>
                  <dd>
                    {display?.regularLabel}
                    {display?.finalPaymentLabel ? ` · ${display.finalPaymentLabel}` : ""}
                  </dd>
                  <dt>Regular instalment</dt>
                  <dd>
                    {preview
                      ? formatNzdFromCents(preview.regularInstalmentAmountCents)
                      : "—"}
                  </dd>
                  {preview?.hasResidualFinal && preview.finalInstalmentAmountCents != null ? (
                    <>
                      <dt>Final residual</dt>
                      <dd>{formatNzdFromCents(preview.finalInstalmentAmountCents)}</dd>
                    </>
                  ) : null}
                  {renderFlags.showFirstPaymentDate ? (
                    <>
                      <dt>First payment date</dt>
                      <dd>{resolvedFirstPaymentDate}</dd>
                    </>
                  ) : null}
                </>
                )
              ) : null}
              <dt>Student</dt>
              <dd>
                {resolvedStudent.firstName} {resolvedStudent.lastName}
                {resolvedStudent.email ? ` · ${resolvedStudent.email}` : ""}
              </dd>
            </dl>
            </aside>
            )}
            <div className={styles.reviewConfirm}>
            <fieldset className={styles.checks}>
              <legend>Agreements</legend>
              {providerAgreement ? (
                <>
                  {providerAgreement.reviewOnly ? (
                    <p className={styles.note} data-testid="nz-review-draft-agreement">
                      {REVIEW_DRAFT_AGREEMENT_NOTE}
                    </p>
                  ) : null}
                  <div className={styles.agreementItem}>
                    <label className={styles.check}>
                      <input
                        type="checkbox"
                        checked={declarations.provider_student_agreement_accepted}
                        onChange={(event) =>
                          setDeclarations((current) => ({
                            ...current,
                            provider_student_agreement_accepted: event.target.checked,
                          }))
                        }
                      />
                      <span>
                        I have read and agree to the {providerAgreement.title}
                        {providerAgreement.version ? (
                          <span className={styles.agreementMeta}>
                            {" "}
                            (version {providerAgreement.version})
                          </span>
                        ) : null}
                        . This is separate from the StudentPay Payment Plan Agreement.
                      </span>
                    </label>
                    <details
                      className={styles.agreementPanel}
                      open={providerAgreement.reviewOnly === true}
                    >
                      <summary>
                        Read {providerAgreement.title} version {providerAgreement.version}
                      </summary>
                      <div
                        className={styles.agreementHtml}
                        dangerouslySetInnerHTML={{ __html: providerAgreement.html }}
                      />
                    </details>
                  </div>
                </>
              ) : null}
              {renderFlags.showPayInFullSummary ? null : renderFlags.showPaymentPlanAccepted ? (
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={declarations.payment_plan_accepted}
                    onChange={(event) =>
                      setDeclarations((current) => ({
                        ...current,
                        payment_plan_accepted: event.target.checked,
                      }))
                    }
                  />
                  <span>
                    {providerAgreement ? (
                      <>I have read and agree to the </>
                    ) : (
                      <>
                        I have read and agree to the{" "}
                        <a href={tenant.termsUrl} target="_blank" rel="noreferrer">
                          {tenant.displayName} terms
                        </a>
                        {renderFlags.showPpaLink || renderFlags.showDdsaLink ? ", " : "."}
                      </>
                    )}
                    {renderFlags.showPpaLink ? (
                      <>
                        {providerAgreement ? "" : null}
                        <LegalAgreementLink kind="payment-plan">
                          StudentPay Payment Plan Agreement
                        </LegalAgreementLink>
                      </>
                    ) : null}
                    {renderFlags.showDdsaLink ? (
                      <>
                        {renderFlags.showPpaLink ? " and the " : ""}
                        <LegalAgreementLink kind="direct-debit">
                          Direct Debit Service Agreement
                        </LegalAgreementLink>
                      </>
                    ) : null}
                    {providerAgreement || renderFlags.showPpaLink || renderFlags.showDdsaLink
                      ? "."
                      : null}
                  </span>
                </label>
              ) : null}
              <label className={styles.check} data-testid="nz-combined-details-privacy">
                <input
                  type="checkbox"
                  checked={combinedDetailsPrivacyAccepted(declarations)}
                  onChange={(event) =>
                    setDeclarations((current) => ({
                      ...current,
                      ...setCombinedDetailsPrivacyDeclaration(event.target.checked),
                    }))
                  }
                />
                <span>
                  I confirm my details are true and complete, have read the{" "}
                  <a href={tenant.privacyUrl} target="_blank" rel="noreferrer">
                    privacy information
                  </a>
                  , and consent to {tenant.legalName} and StudentPay NZ using my details to
                  process this enrolment.
                </span>
              </label>
            </fieldset>
            <p id={confirmHelpId} className={styles.lead}>
              {renderFlags.showPayInFullSummary
                ? !studentValid
                  ? "Complete your details before paying."
                  : !clientSecret
                    ? "Continue to card payment before confirming."
                    : !pifDeclarationsOk
                      ? "Accept the required declarations before paying."
                      : pifPhase === "processing"
                        ? "Payment is being processed. Do not pay again."
                        : pifPhase === "confirming_enrolment" ||
                            pifPhase === "server_error_after_payment"
                          ? "Payment received. We are confirming your enrolment."
                          : "Ready to pay in full by card."
                : !studentValid
                  ? "Complete your details before confirming."
                  : !setupComplete
                    ? "Authorise Direct Debit before confirming enrolment."
                    : !canConfirm
                      ? "Accept every declaration to confirm enrolment."
                      : "Ready to confirm enrolment and activate the payment plan."}
            </p>
            {sectionErrors.review ? (
              <p className={styles.error} role="alert">
                {sectionErrors.review}
              </p>
            ) : null}
            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPrimary} ${styles.btnBlock}`}
                disabled={
                  renderFlags.showPayInFullSummary
                    ? busy ||
                      alreadyConfirmed ||
                      !clientSecret ||
                      !pifDeclarationsOk ||
                      pifPhase === "processing" ||
                      pifPhase === "confirming_enrolment" ||
                      pifPhase === "server_error_after_payment"
                    : !canConfirm || busy
                }
                aria-describedby={confirmHelpId}
                onClick={() =>
                  void (renderFlags.showPayInFullSummary ? payInFullNow() : confirmCheckout())
                }
              >
                {renderFlags.showPayInFullSummary
                  ? busy
                    ? stripeSucceeded
                      ? "Confirming enrolment…"
                      : "Processing payment…"
                    : copy.confirmCta
                  : busy
                    ? "Confirming…"
                    : NZ_CONFIRM_CTA}
              </button>
            </div>
            </div>
            </div>
          </CheckoutSection>
        </div>
        </div>
        {courseSummary && display && preview ? (
          <aside className={styles.courseRail} aria-label="Enrolment summary" data-testid="nz-enrolment-summary">
            <h2 className={styles.courseRailHeading}>Enrolment summary</h2>
            <p className={styles.courseRailKicker}>{tenant.displayName}</p>
            <h2 className={styles.courseRailName}>{course.name}</h2>
            {blackFridayOffer ? <p className={styles.offerBadge}>Black Friday offer</p> : null}
            <p className={styles.courseRailWeekly}>
              {formatNzdFromCents(preview.regularInstalmentAmountCents)}
              <span>/{preview.frequency === "Weekly" ? "week" : preview.frequency.toLowerCase()}</span>
            </p>
            <dl className={styles.courseRailRows}>
              <div>
                <dt>Course price</dt>
                <dd>{formatNzdFromCents(course.paymentPlanCourseFeeCents)}</dd>
              </div>
              <div>
                <dt>Upfront</dt>
                <dd>{formatNzdFromCents(preview.upfrontAmountCents)}</dd>
              </div>
              <div>
                <dt>{preview.frequency} payments</dt>
                <dd>{preview.numberOfInstalments}</dd>
              </div>
              <div className={styles.courseRailTotal}>
                <dt>Total</dt>
                <dd>{display.totalLabel}</dd>
              </div>
            </dl>
            {kitDisclosure ? <p className={styles.kitPanel}>{kitDisclosure}</p> : null}
            {tenant.supportPhone || tenant.supportEmail ? (
              <p className={styles.courseContact}>
                {tenant.supportPhone ? <span>{tenant.supportPhone}</span> : null}
                {tenant.supportEmail ? (
                  <a href={`mailto:${tenant.supportEmail}`}>{tenant.supportEmail}</a>
                ) : null}
              </p>
            ) : null}
          </aside>
        ) : null}
        </div>
        <StudentPayAttribution />
      </div>
    </div>
    </>
  );
}

function CheckoutSection({
  number,
  title,
  status,
  testId,
  children,
  sectionRef,
}: {
  number: number;
  title: string;
  status: ReturnType<typeof sectionStatus>;
  testId: string;
  children: ReactNode;
  sectionRef?: RefObject<HTMLElement | null>;
}) {
  const headingId = `nz-section-heading-${number}`;
  return (
    <section
      className={styles.section}
      data-testid={testId}
      data-status={status}
      aria-labelledby={headingId}
      tabIndex={-1}
      ref={sectionRef}
    >
      <div className={styles.sectionHeading}>
        <div className={styles.sectionTitle}>
          <span className={styles.sectionIndex}>{number}</span>
          <h2 id={headingId}>{title}</h2>
        </div>
        <span className={styles.statusBadge} data-status={status}>
          {sectionStatusLabel(status)}
        </span>
      </div>
      {children}
    </section>
  );
}

function TextField({
  label,
  name,
  value,
  onChange,
  type = "text",
  autoComplete,
  error,
  span,
  disabled,
  min,
  max,
  errorRef,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  error?: string;
  span?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  errorRef?: RefObject<HTMLSpanElement | null>;
}) {
  const id = `nz-enrol-${name}`;
  const errorId = `${id}-error`;
  return (
    <label className={styles.field} data-span={span ? "2" : undefined} data-invalid={Boolean(error)}>
      <span>{label}</span>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        inputMode={type === "number" ? "decimal" : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <span id={errorId} className={styles.error} role="alert" tabIndex={-1} ref={errorRef}>
          {error}
        </span>
      ) : null}
    </label>
  );
}

function LegalAgreementLink({
  kind,
  children,
}: {
  kind: HostedLegalKind;
  children: ReactNode;
}) {
  const href = hostedLegalDocumentHref(kind);
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      data-testid={kind === "payment-plan" ? "nz-legal-ppa-link" : "nz-legal-ddsa-link"}
      onClick={(event) => {
        openLegalAgreementDocument({
          href,
          preferDesktopPopup: shouldUseDesktopLegalPopup({
            innerWidth: window.innerWidth,
            userAgent: navigator.userAgent,
            maxTouchPoints: navigator.maxTouchPoints,
          }),
          screen: {
            screenX: window.screenX,
            screenY: window.screenY,
            outerWidth: window.outerWidth,
            outerHeight: window.outerHeight,
          },
          openWindow: (url, name, features) => window.open(url, name, features),
          event,
        });
      }}
    >
      {children}
    </a>
  );
}
