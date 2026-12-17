"use client";

import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import styles from "@/components/nz-enrolment/bela-au-checkout.module.css";

type CaptureResult = { ok: true; token: string } | { ok: false; message: string };

export type BankCaptureHandle = {
  tokenise(): Promise<CaptureResult>;
};

const SCRIPT = "https://cdn.getpinch.com.au/capturejs/pinch.capture.v2.js";

function digits(value: string, max: number) {
  return value.replace(/\D/g, "").slice(0, max);
}

function tokenFrom(result: { token?: string; source_token?: string; sourceToken?: string; id?: string } | undefined): string {
  for (const candidate of [result?.token, result?.source_token, result?.sourceToken, result?.id]) {
    if (typeof candidate === "string" && /^[A-Za-z0-9._:-]{8,200}$/.test(candidate) && !/^\d+$/.test(candidate)) {
      return candidate;
    }
  }
  return "";
}

export const BankSourceCapture = forwardRef<BankCaptureHandle, { publishableKey: string; disabled?: boolean }>(
  function BankSourceCapture({ publishableKey, disabled = false }, ref) {
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [accountName, setAccountName] = useState("");
    const [bsb, setBsb] = useState("");
    const [accountNumber, setAccountNumber] = useState("");

    useEffect(() => {
      if (disabled) return;
      if (window.Pinch?.Capture) {
        setReady(true);
        return;
      }
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      script.onload = () => setReady(true);
      script.onerror = () => setFailed(true);
      document.head.appendChild(script);
    }, [disabled]);

    useImperativeHandle(ref, () => ({
      async tokenise() {
        if (disabled || failed || !ready || !window.Pinch?.Capture || !publishableKey.startsWith("pk_")) {
          return { ok: false, message: "Payment capture is unavailable. No plan was created." };
        }
        const name = accountName.trim();
        const routing = digits(bsb, 6);
        const number = digits(accountNumber, 9);
        if (!name || routing.length !== 6 || !number || /^0+$/.test(number)) {
          return { ok: false, message: "Enter the account name, a 6-digit BSB, and the account number." };
        }
        try {
          const Capture = window.Pinch?.Capture;
          if (!Capture) return { ok: false, message: "Payment capture is unavailable. No plan was created." };
          const capture = new Capture({ publishableKey });
          const result = await capture.createToken({
            sourceType: "bank-account",
            bankAccountName: name,
            bankAccountRouting: routing,
            bankAccountNumber: number,
          });
          const token = tokenFrom(result || {});
          if (!token) return { ok: false, message: "The bank account was not tokenised. No plan was created." };
          setBsb("");
          setAccountNumber("");
          return { ok: true, token };
        } catch {
          return { ok: false, message: "The bank account was not tokenised. No plan was created." };
        }
      },
    }), [accountName, accountNumber, bsb, disabled, failed, publishableKey, ready]);

    return (
      <>
        <label className={styles.field}>
          <span>Account name</span>
          <input autoComplete="off" disabled={disabled} value={accountName} onChange={(event) => setAccountName(event.target.value)} />
        </label>
        <div className={styles.pair}>
          <label className={styles.field}>
            <span>BSB</span>
            <input inputMode="numeric" autoComplete="off" disabled={disabled} value={bsb} onChange={(event) => setBsb(digits(event.target.value, 6))} />
          </label>
          <label className={styles.field}>
            <span>Account number</span>
            <input inputMode="numeric" autoComplete="off" disabled={disabled} value={accountNumber} onChange={(event) => setAccountNumber(digits(event.target.value, 9))} />
          </label>
        </div>
      </>
    );
  },
);
