import assert from "node:assert/strict";
import test from "node:test";

import {
  clearedCheckoutForMethodChange,
  planConfirmationReady,
  visiblePayInFullOffer,
} from "./academy-payment-choice.ts";

const sandboxOffer = {
  plan: { available: true, totalCents: 120000, upfrontCents: 0, weeklyCents: 2000, installments: 60 },
  payInFull: {
    available: true,
    live: false,
    sandbox: true,
    amountCents: 99000,
    label: "Sandbox demonstration only. This is not an approved Academy pay-in-full price.",
  },
};

test("live Academy hosts never show the sandbox pay-in-full price", () => {
  assert.equal(visiblePayInFullOffer(sandboxOffer, true), null);
  assert.equal(visiblePayInFullOffer({ payInFull: { available: false } }, false), null);
  const shown = visiblePayInFullOffer(sandboxOffer, false);
  assert.equal(shown?.amountCents, 99000);
  assert.notEqual(shown?.amountCents, sandboxOffer.plan.totalCents);
});

test("plan confirmation waits for the prepared agreement, consent and bank capture", () => {
  const ready = {
    detailsValid: true,
    dateAllowed: true,
    documentHash: "a".repeat(64),
    accepted: true,
    captureReady: true,
  };
  assert.equal(planConfirmationReady(ready), true);
  assert.equal(planConfirmationReady({ ...ready, accepted: false }), false);
  assert.equal(planConfirmationReady({ ...ready, captureReady: false }), false);
  assert.equal(planConfirmationReady({ ...ready, documentHash: "" }), false);
});

test("changing payment method clears the prepared plan and consent", () => {
  assert.deepEqual(clearedCheckoutForMethodChange(), {
    documentHash: "",
    planHtml: "",
    accepted: false,
    message: "",
    enrolmentId: "",
    recoveryToken: "",
  });
});
