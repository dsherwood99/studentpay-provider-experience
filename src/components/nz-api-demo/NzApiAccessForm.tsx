"use client";

import { type FormEvent, useState } from "react";
import { NZ_API_DEMO_ENROL_PATH } from "@/lib/nz-api-demo/course";

export function NzApiAccessForm() {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const accessCode = String(form.get("accessCode") || "");
    const response = await fetch("/api/studentpay/nz-api-demo/access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessCode }),
    });
    if (!response.ok) {
      setSubmitting(false);
      setError("That access code is not valid for this production demonstration.");
      return;
    }
    window.location.assign(NZ_API_DEMO_ENROL_PATH);
  }

  return (
    <form className="simple-course-card" onSubmit={submit}>
      <span className="simple-course-card__label">Restricted production test</span>
      <h2>Enter the internal access code</h2>
      <p>
        This NZD $5.00 production enrolment is limited to StudentPay testing.
        The access code stays on the server.
      </p>
      <label>
        Access code
        <input
          name="accessCode"
          type="password"
          autoComplete="off"
          required
        />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button className="button button--primary" type="submit" disabled={submitting}>
        Continue to enrolment
      </button>
    </form>
  );
}
