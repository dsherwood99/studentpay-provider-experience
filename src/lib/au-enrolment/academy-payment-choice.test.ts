import assert from "node:assert/strict";
import test from "node:test";

import {
  clearedCheckoutForMethodChange,
  planConfirmationReady,
  visibleLivePayNowOffer,
  visibleOliTestPayNowOffer,
  visiblePayInFullOffer,
} from "./academy-payment-choice.ts";

const sandboxOffer = {
  plan: { available: true, totalCents: 120000, upfrontCents: 0, weeklyCents: 2000, installments: 60 },
  payInFull: {
    available: true,
    live: false,
    sandbox: true,
    amountCents: 120000,
    label: "Sandbox demonstration only. This is not an approved Academy pay-in-full price.",
  },
};

test("live Academy hosts never show the sandbox pay-in-full price", () => {
  assert.equal(visiblePayInFullOffer(sandboxOffer, true), null);
  assert.equal(visiblePayInFullOffer({ payInFull: { available: false } }, false), null);
  const shown = visiblePayInFullOffer(sandboxOffer, false);
  assert.equal(shown?.amountCents, 120000);
  assert.equal(shown?.live, false);
});

test("the live host shows the approved Pay Now card offer", () => {
  const dollar = {
    payInFull: { available: true, live: true, sandbox: false, amountCents: 100, processor: "pinch-card" },
  };
  assert.equal(visibleLivePayNowOffer(dollar, true)?.amountCents, 100);
  assert.equal(visibleLivePayNowOffer(dollar, false), null);
  assert.equal(visiblePayInFullOffer(dollar, true), null);
  const catalogue = {
    payInFull: { available: true, live: true, sandbox: false, amountCents: 208450, processor: "pinch-card" },
  };
  assert.equal(visibleLivePayNowOffer(catalogue, true)?.amountCents, 208450);
  const disabled = {
    payInFull: { available: false, live: false, amountCents: 100, reason: "pay_now_not_enabled" },
  };
  assert.equal(visibleLivePayNowOffer(disabled, true), null);
});

test("the OLI test checkout shows only its one-dollar card offer", () => {
  const offer = {
    payInFull: { available: true, live: true, sandbox: false, amountCents: 100, processor: "pinch-card" },
  };
  assert.equal(
    visibleOliTestPayNowOffer(offer, "enrol.onlinelearninginstitute.com.au", "/enrol/oli-au/oli-au-test")?.amountCents,
    100,
  );
  assert.equal(visibleOliTestPayNowOffer(offer, "enrol.academyaustralia.com", "/enrol/oli-au/oli-au-test"), null);
  assert.equal(visibleOliTestPayNowOffer(offer, "enrol.onlinelearninginstitute.com.au", "/enrol/oli-au/oli-au-1277"), null);
  assert.equal(visibleOliTestPayNowOffer({
    payInFull: { available: false, live: false, amountCents: 296450, processor: "pinch-card" },
  }, "enrol.onlinelearninginstitute.com.au", "/enrol/oli-au/oli-au-test"), null);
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
