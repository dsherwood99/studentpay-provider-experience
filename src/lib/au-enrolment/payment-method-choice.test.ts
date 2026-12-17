import assert from "node:assert/strict";
import test from "node:test";

import { paymentPlanChoiceLines } from "./payment-method-choice.ts";

test("Academy demo plan lines match the compact selector", () => {
  assert.deepEqual(paymentPlanChoiceLines({
    weeklyCents: 2000,
    installments: 60,
    upfrontCents: 0,
    totalCents: 120000,
    frequency: "Weekly",
  }), {
    amount: "$20.00 per week",
    detail: "60 weekly payments · $0 upfront",
    total: "$1,200.00 total",
  });
});

test("OLI test plan lines use fortnightly amounts", () => {
  assert.deepEqual(paymentPlanChoiceLines({
    weeklyCents: 500,
    installments: 10,
    upfrontCents: 0,
    totalCents: 5000,
    frequency: "Fortnightly",
  }), {
    amount: "$5.00 per fortnight",
    detail: "10 fortnightly payments · $0 upfront",
    total: "$50.00 total",
  });
});

test("a plan with an upfront instalment keeps that amount in the selector", () => {
  const lines = paymentPlanChoiceLines({
    weeklyCents: 2500,
    installments: 56,
    upfrontCents: 2450,
    totalCents: 142450,
    frequency: "Weekly",
  });
  assert.equal(lines.amount, "$25.00 per week");
  assert.equal(lines.detail, "56 weekly payments · $24.50 upfront");
  assert.equal(lines.total, "$1,424.50 total");
});

test("monthly plans keep the 30-day label", () => {
  const lines = paymentPlanChoiceLines({
    weeklyCents: 1000,
    installments: 12,
    upfrontCents: 0,
    totalCents: 12000,
    frequency: "Monthly",
  });
  assert.equal(lines.amount, "$10.00 Monthly (every 30 days)");
  assert.equal(lines.detail, "12 monthly payments · $0 upfront");
});
