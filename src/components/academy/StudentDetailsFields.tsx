"use client";

import { useEffect, useState } from "react";
import styles from "@/components/nz-enrolment/bela-au-checkout.module.css";

export type StudentDetailsValues = {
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
};

const STATES = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "NT", "ACT"] as const;

function Mark({ required = false, optional = false }: { required?: boolean; optional?: boolean }) {
  if (required) return <abbr className={styles.requiredMark} title="required"> *</abbr>;
  if (optional) return <span className={styles.optional}> (optional)</span>;
  return null;
}

function FieldError({ name, errors }: { name: string; errors: Record<string, string> }) {
  if (!errors[name]) return null;
  return <p className={styles.error} id={`${name}-error`}>{errors[name]}</p>;
}

export function StudentDetailsFields({
  idPrefix = "",
  values,
  errors = {},
  disabled = false,
  onChange,
}: {
  idPrefix?: string;
  values: StudentDetailsValues;
  errors?: Record<string, string>;
  disabled?: boolean;
  onChange?: (name: keyof StudentDetailsValues, value: string) => void;
}) {
  const [unitOpen, setUnitOpen] = useState(Boolean(values.addressLine2.trim()));
  const showUnit = unitOpen || Boolean(values.addressLine2.trim());

  useEffect(() => {
    if (values.addressLine2.trim()) setUnitOpen(true);
  }, [values.addressLine2]);

  function set(name: keyof StudentDetailsValues, value: string) {
    onChange?.(name, value);
  }

  function revealUnit() {
    setUnitOpen(true);
    window.setTimeout(() => document.getElementById(`${idPrefix}addressLine2`)?.focus(), 0);
  }

  return (
    <div className={styles.detailFields}>
      <div className={styles.detailGroup}>
        <h3 className={styles.detailHeading}>Personal details</h3>
        <div className={styles.detailPair}>
          <label className={styles.field} htmlFor={`${idPrefix}firstName`}>
            <span>Legal first name{disabled ? null : <Mark required />}</span>
            <input id={`${idPrefix}firstName`} required={!disabled} disabled={disabled} autoComplete="given-name" aria-invalid={Boolean(errors.firstName)} aria-describedby={errors.firstName ? "firstName-error" : undefined} value={values.firstName} onChange={(event) => set("firstName", event.target.value)} />
            <FieldError name="firstName" errors={errors} />
          </label>
          <label className={styles.field} htmlFor={`${idPrefix}lastName`}>
            <span>Legal last name{disabled ? null : <Mark required />}</span>
            <input id={`${idPrefix}lastName`} required={!disabled} disabled={disabled} autoComplete="family-name" aria-invalid={Boolean(errors.lastName)} aria-describedby={errors.lastName ? "lastName-error" : undefined} value={values.lastName} onChange={(event) => set("lastName", event.target.value)} />
            <FieldError name="lastName" errors={errors} />
          </label>
        </div>
        <div className={styles.detailPair}>
          <label className={styles.field} htmlFor={`${idPrefix}dateOfBirth`}>
            <span>Date of birth{disabled ? null : <Mark required />}</span>
            <input id={`${idPrefix}dateOfBirth`} required={!disabled} disabled={disabled} type="date" autoComplete="bday" aria-invalid={Boolean(errors.dateOfBirth)} aria-describedby={errors.dateOfBirth ? "dateOfBirth-error" : undefined} value={values.dateOfBirth} onChange={(event) => set("dateOfBirth", event.target.value)} />
            <FieldError name="dateOfBirth" errors={errors} />
          </label>
        </div>
      </div>

      <div className={styles.detailGroup}>
        <h3 className={styles.detailHeading}>Contact details</h3>
        <div className={styles.detailPair}>
          <label className={styles.field} htmlFor={`${idPrefix}email`}>
            <span>Email address{disabled ? null : <Mark required />}</span>
            <input id={`${idPrefix}email`} required={!disabled} disabled={disabled} type="email" autoComplete="email" inputMode="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} value={values.email} onChange={(event) => set("email", event.target.value)} />
            <FieldError name="email" errors={errors} />
          </label>
          <label className={styles.field} htmlFor={`${idPrefix}mobile`}>
            <span>Mobile number{disabled ? null : <Mark required />}</span>
            <input id={`${idPrefix}mobile`} required={!disabled} disabled={disabled} type="tel" autoComplete="tel" inputMode="tel" aria-invalid={Boolean(errors.mobile)} aria-describedby={errors.mobile ? "mobile-error" : `${idPrefix}mobile-hint`} value={values.mobile} onChange={(event) => set("mobile", event.target.value)} />
            <p className={styles.fieldHint} id={`${idPrefix}mobile-hint`}>Australian mobile, such as 0412 345 678.</p>
            <FieldError name="mobile" errors={errors} />
          </label>
        </div>
      </div>

      <div className={styles.detailGroup}>
        <h3 className={styles.detailHeading}>Address</h3>
        <label className={styles.field} htmlFor={`${idPrefix}addressLine1`}>
          <span>Street address{disabled ? null : <Mark required />}</span>
          <input id={`${idPrefix}addressLine1`} required={!disabled} disabled={disabled} autoComplete="address-line1" aria-invalid={Boolean(errors.addressLine1)} aria-describedby={errors.addressLine1 ? "addressLine1-error" : undefined} value={values.addressLine1} onChange={(event) => set("addressLine1", event.target.value)} />
          <FieldError name="addressLine1" errors={errors} />
        </label>
        {showUnit ? (
          <label className={styles.field} htmlFor={`${idPrefix}addressLine2`}>
            <span>Unit or apartment<Mark optional /></span>
            <input id={`${idPrefix}addressLine2`} disabled={disabled} autoComplete="address-line2" value={values.addressLine2} onChange={(event) => set("addressLine2", event.target.value)} />
          </label>
        ) : (
          <button type="button" className={styles.addAddressLine} disabled={disabled} onClick={revealUnit}>
            + Add unit or apartment
          </button>
        )}
        <div className={styles.detailTrio}>
          <label className={styles.field} htmlFor={`${idPrefix}suburb`}>
            <span>Suburb{disabled ? null : <Mark required />}</span>
            <input id={`${idPrefix}suburb`} required={!disabled} disabled={disabled} autoComplete="address-level2" aria-invalid={Boolean(errors.suburb)} aria-describedby={errors.suburb ? "suburb-error" : undefined} value={values.suburb} onChange={(event) => set("suburb", event.target.value)} />
            <FieldError name="suburb" errors={errors} />
          </label>
          <label className={styles.field} htmlFor={`${idPrefix}state`}>
            <span>State{disabled ? null : <Mark required />}</span>
            <select id={`${idPrefix}state`} required={!disabled} disabled={disabled} value={values.state} autoComplete="address-level1" aria-invalid={Boolean(errors.state)} aria-describedby={errors.state ? "state-error" : undefined} onChange={(event) => set("state", event.target.value)}>
              <option value="">Select</option>
              {STATES.map((state) => <option key={state} value={state}>{state}</option>)}
            </select>
            <FieldError name="state" errors={errors} />
          </label>
          <label className={styles.field} htmlFor={`${idPrefix}postcode`}>
            <span>Postcode{disabled ? null : <Mark required />}</span>
            <input id={`${idPrefix}postcode`} required={!disabled} disabled={disabled} inputMode="numeric" autoComplete="postal-code" aria-invalid={Boolean(errors.postcode)} aria-describedby={errors.postcode ? "postcode-error" : undefined} value={values.postcode} onChange={(event) => set("postcode", event.target.value)} />
            <FieldError name="postcode" errors={errors} />
          </label>
        </div>
      </div>
    </div>
  );
}
