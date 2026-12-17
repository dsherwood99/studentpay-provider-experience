export type PayInFullOffer = {
  available?: boolean;
  live?: boolean;
  sandbox?: boolean;
  amountCents?: number;
  processor?: string;
  label?: string;
};

export type AcademyPaymentMethods = {
  plan?: {
    available?: boolean;
    totalCents?: number;
    upfrontCents?: number;
    weeklyCents?: number;
    installments?: number;
  };
  payInFull?: PayInFullOffer;
};

/** Live Pay Now is the card offer the checkout API has already approved. */
export function visibleLivePayNowOffer(
  methods: AcademyPaymentMethods | null | undefined,
  productionHost: boolean,
): PayInFullOffer | null {
  const offer = methods?.payInFull;
  if (!productionHost || !offer?.available || offer.live !== true || offer.sandbox === true) return null;
  if (!Number.isInteger(offer.amountCents) || (offer.amountCents ?? 0) <= 0 || offer.processor !== "pinch-card") return null;
  return offer;
}

const OLI_TEST_HOST = "enrol.onlinelearninginstitute.com.au";
const OLI_TEST_PATH = "/enrol/oli-au/oli-au-test";

/** The approved OLI test course offers its $1 card price on the OLI hostname. */
export function visibleOliTestPayNowOffer(
  methods: AcademyPaymentMethods | null | undefined,
  host: string,
  coursePath: string,
): PayInFullOffer | null {
  if (host !== OLI_TEST_HOST || coursePath !== OLI_TEST_PATH) return null;
  const offer = methods?.payInFull;
  if (!offer?.available || offer.live !== true || offer.sandbox === true) return null;
  if (offer.amountCents !== 100 || offer.processor !== "pinch-card") return null;
  return offer;
}

/** A sandbox demonstration is never offered on the live Academy hosts. */
export function visiblePayInFullOffer(
  methods: AcademyPaymentMethods | null | undefined,
  productionHost: boolean,
): PayInFullOffer | null {
  const offer = methods?.payInFull;
  if (!offer?.available || productionHost) return null;
  if (offer.sandbox !== true || offer.live === true) return null;
  if (!Number.isInteger(offer.amountCents) || (offer.amountCents ?? 0) <= 0) return null;
  return offer;
}

export function planConfirmationReady(input: {
  detailsValid: boolean;
  dateAllowed: boolean;
  documentHash: string;
  accepted: boolean;
  captureReady: boolean;
}) {
  return input.detailsValid
    && input.dateAllowed
    && /^[a-f0-9]{64}$/.test(input.documentHash)
    && input.accepted
    && input.captureReady;
}

export function clearedCheckoutForMethodChange() {
  return {
    documentHash: "",
    planHtml: "",
    accepted: false,
    message: "",
    enrolmentId: "",
    recoveryToken: "",
  };
}
