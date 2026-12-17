"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { formatAud, paymentPlanChoiceLines } from "@/lib/au-enrolment/payment-method-choice";
import styles from "@/components/nz-enrolment/bela-au-checkout.module.css";

type Method = "payment_plan" | "pay_in_full";

type HighlightBox = { x: number; y: number; width: number; height: number };

export function PaymentMethodSelector({
  payNowCents,
  payNowUnavailable = false,
  weeklyCents,
  installments,
  upfrontCents,
  totalCents,
  frequency,
  selected,
  onSelect,
  groupName = "how-to-pay",
}: {
  payNowCents: number | null;
  payNowUnavailable?: boolean;
  weeklyCents: number;
  installments: number;
  upfrontCents: number;
  totalCents: number;
  frequency?: string | null;
  selected: Method;
  onSelect: (method: Method) => void;
  groupName?: string;
}) {
  const showPayNow = payNowCents != null || payNowUnavailable;
  const plan = paymentPlanChoiceLines({ weeklyCents, installments, upfrontCents, totalCents, frequency });
  const trackRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Partial<Record<Method, HTMLLabelElement | null>>>({});
  const [highlight, setHighlight] = useState<HighlightBox | null>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const option = optionRefs.current[selected];
    if (!track || !option) return;
    const measure = () => {
      const current = optionRefs.current[selected];
      if (!current) return;
      const trackBox = track.getBoundingClientRect();
      const optionBox = current.getBoundingClientRect();
      setHighlight({
        x: optionBox.left - trackBox.left,
        y: optionBox.top - trackBox.top,
        width: optionBox.width,
        height: optionBox.height,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [selected, showPayNow, plan.amount, plan.detail]);

  return (
    <fieldset className={styles.payChoice}>
      <legend className={styles.choiceLegend}>How would you like to pay?</legend>
      <div
        ref={trackRef}
        className={styles.payChoiceTrack}
        data-options={showPayNow ? "2" : "1"}
        data-selected={selected === "pay_in_full" ? "pay-now" : "plan"}
      >
        <span
          className={styles.payChoiceHighlight}
          aria-hidden="true"
          style={highlight ? {
            left: highlight.x,
            top: highlight.y,
            width: highlight.width,
            height: highlight.height,
          } : { visibility: "hidden" }}
        />
        {showPayNow ? (
          <label
            ref={(node) => { optionRefs.current.pay_in_full = node; }}
            className={styles.payChoiceOption}
            data-choice="pay-in-full"
            data-unavailable={payNowUnavailable ? "true" : undefined}
          >
            <input
              type="radio"
              name={groupName}
              value="pay_in_full"
              checked={selected === "pay_in_full"}
              disabled={payNowUnavailable || payNowCents == null}
              onChange={() => onSelect("pay_in_full")}
            />
            <span className={styles.payChoiceTop}>
              <strong>Pay Now</strong>
              {payNowCents != null ? <em>{formatAud(payNowCents)}</em> : null}
            </span>
            <span className={styles.payChoiceBottom}>
              <span>{payNowUnavailable || payNowCents == null ? "Currently unavailable" : "One card payment"}</span>
            </span>
          </label>
        ) : null}
        <label
          ref={(node) => { optionRefs.current.payment_plan = node; }}
          className={styles.payChoiceOption}
          data-choice="payment-plan"
        >
          <input
            type="radio"
            name={groupName}
            value="payment_plan"
            checked={selected === "payment_plan"}
            onChange={() => onSelect("payment_plan")}
          />
          <span className={styles.payChoiceTop}>
            <strong>Payment plan</strong>
            <em>{plan.amount}</em>
          </span>
          <span className={styles.payChoiceBottom}>
            <span>{plan.detail}</span>
            <span>{plan.total}</span>
          </span>
        </label>
      </div>
    </fieldset>
  );
}
