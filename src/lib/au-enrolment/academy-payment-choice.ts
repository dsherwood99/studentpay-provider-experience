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
