# Enrolment Checkout (NZ)

StudentPay-hosted enrolment UX over the same canonical NZ `/v1` provider-checkout
core used by Enrolment Integration (Bela).

OLI is the first configured tenant. OLI is not the product.

This document covers the product boundary, architecture, tenant/course
configuration, security, sandbox certification, and production enablement.
It does not authorise Production activation.

Provider commercial terms, payer treatment, and the inactive Bela agreement
skeleton are documented in `docs/provider-terms-architecture/`. That pack does
not activate a Provider Student Agreement.

The Bela course list includes the courses and bundles published at
`https://belabeautycollege.com/collections/all-courses-bundles`, captured
2026-09-29. Salesforce Production is the payment-plan authority for the courses
that fit the generic 400-instalment ceiling. Lash Business Bundle keeps
$2,800, $10 upfront, and $15 weekly for 186 weeks. Full Beauty Bundle + Kits
uses a Salesforce price of $25 weekly, $10 upfront, and a $15 final payment.
The other created courses use $10 upfront and $20 weekly, with an exact final
instalment when the financed amount does not divide evenly. Enrolment stays
closed while the Bela provider agreement is not Active. The authority table is in
`docs/provider-terms-architecture/BELA_NZ_FULL_CATALOGUE.md`.

---

## Product boundary

```
SHARED NZ ENROLMENT CORE
canonical POST/GET /v1/provider-checkouts (+ /confirm)
        |
 -----------------------------
 |                           |
Enrolment Integration       Enrolment Checkout
provider-owned UX           StudentPay-hosted UX
Bela certified              OLI first tenant
```

StudentPay owns hosted UX: course selection, student details, plan
presentation, declarations, GoCardless handoff, return/success.

Canonical `/v1` remains responsible for authentication, PIC resolution,
validation, plan maths, Salesforce Opportunity/Contact/DDA, hosted BECS NZ
setup, status, PPA, confirm, idempotency, and Charge Schedules.

Do not call `/api/demos/bela-beauty/*` from Enrolment Checkout. That path is
the Bela sandbox demonstration UI only.

---

## Authoritative repos and baseline

- Canonical NZ API: private `studentpay-nz-api`, certified Enrolment Integration on sandbox and production API hosts.
- Hosted Enrolment Checkout: this Provider Experience app, generic `/enrol/{providerSlug}` engine.
- NZ API sandbox host: `sandbox-api.studentpay.co.nz`
- NZ API production host: `api.studentpay.co.nz` (do not modify in this phase)
- Existing Bela hosted prototype: `/enrol/bela-beauty/` on the NZ API host. Provider-specific demo, not the generic product.

AU `studentpay-api` is not the NZ enrolment API.

---

## Hosted URL model

```
/enrol/{providerSlug}
/enrol/{providerSlug}/{courseSlug}
```

The preferred student journey is a **course-specific deep link**. The provider
website remains the catalogue. StudentPay hosts a provider-branded checkout
with the course already selected.

Examples:

- `/enrol/oli` → provider-native fallback catalogue (search + category filter)
- `/enrol/oli/certificate-in-animal-grooming` → preferred deep-link entry
- `/enrol/oli/certificate-in-psychology-counselling`
- `/enrol/oli/certification-course` (sandbox fixture only)
- `/enrol/fixture-institute/example-certificate` (sandbox only)

Current production origin: `https://enrol.studentpay.co.nz`.

Preferred future provider-owned origin (not configured in this change):
`https://enrol.onlinelearninginstitute.co.nz/{courseSlug}`.

Do not add `/enrol/oli-hardcoded-page`.

Return from GoCardless:

- `?dda=return`
- `?dda=cancelled`

Checkout JWTs are not placed in these URLs.

On the dedicated NZ enrolment host, `/` redirects to the default production
tenant catalogue (`/enrol/{slug}`). Generic StudentPay demo navigation is not
rendered.

---

## Tenant configuration

Source of truth:

| Data | Source |
|---|---|
| Commercial provider identity, PIC, API enabled, branding colours | Salesforce `Provider_Integration_Config__c` (canonical `/v1`) |
| Hosted slug, copy, course list, default plan, feature flags | App config in `src/lib/nz-enrolment/` |
| Provider API secret | Server env `PROVIDER_API_KEY_{PROVIDER_CODE}` (or tenant `apiKeyEnv`) |
| NZ API host | Server env `NZ_STUDENTPAY_API_BASE_URL` (never tenant-hardcoded) |
| Application environment | Server env `STUDENTPAY_ENV=sandbox` or `STUDENTPAY_ENV=production` |
| Hosted product | Server env `HOSTED_PRODUCT_MODE=nz_enrolment` |

Add a provider by:

1. Creating sandbox Account + PIC with a unique `provider_code`
2. Setting `PROVIDER_API_KEY_{CODE}` on **sandbox** NZ API
3. Adding a tenant object to `src/lib/nz-enrolment/tenants.ts` (no `apiBaseUrl`)
4. Adding courses in the generic catalogue (`courses.ts` / `catalogues/`)
5. Setting the same key on the dedicated NZ hosted app (server-only)
6. Pointing success/cancel URLs at `/enrol/{slug}/{course}`

Do not add `if (provider === '…')` in checkout components.
Do not select API environment by provider.
Do not infer sandbox vs production solely from `NODE_ENV` or Vercel Preview.

Provider-native presentation is also configuration, not a workflow branch:

- logo, colours, background, heading/body colours, button radius
- header/footer style and allowlisted provider website links
- StudentPay attribution label
- return-to-provider URL (allowlisted host only; never from query string)
- course website URL pattern, used only when the slug is known to exist

See `src/lib/nz-enrolment/presentation.ts` and `docs/artefacts/oli-website-integration.md`.

---

## Course configuration

Approved OLI Production courses come from `data/oli/2608-course-list-and-fees.csv`.
See `data/oli/README.md` and `docs/artefacts/oli-course-reconciliation.md`.

Each course stores two commercial prices:

- **Payment Plan Course Fee** — canonical `course_price` / amount financed for this launch
- **Payment in Full of Course Fees** — CSV “Upfront Payment of Course Fee”. This is **not** a payment-plan deposit. Pay-in-full processing is out of scope.

OLI payment-plan rule (generic derived-regular policy, not an OLI branch):

- frequency: Weekly
- regular instalment: $25.00
- payment-plan upfront: $0.00
- final instalment: exact residual below $25 when the financed amount is not divisible by $25
- no extra $0.00 row when it divides evenly

The hosted UI may preview maths. Canonical `/v1` remains arithmetic authority. Salesforce `ChargeScheduleOriginationService` already originates amount-conserving residual finals from Opportunity Amount + `Value_of_Each_Instalment__c`.

Sandbox fixtures (`OLI_SANDBOX_CERT_COURSE`, `fixture-institute`) remain available only when `STUDENTPAY_ENV=sandbox`.

---

## Security model

```
Browser
  → StudentPay hosted BFF  (/api/enrolment-checkout*)
  → canonical /v1
  → Salesforce / GoCardless
```

- Browser never receives `PROVIDER_API_KEY_*`
- Provider code is resolved from the URL slug on the server
- A posted slug cannot switch another tenant’s session
- Checkout token lives in an HttpOnly signed cookie (`sp_nz_enrolment_session`)
- CSRF: same-origin `Origin`/`Host` check on mutating BFF routes
- Idempotency-Key = hosted `provider_order_id`

---

## Checkout session / resume

1. Server generates `provider_order_id` and stores the session cookie.
2. Canonical create is idempotent on that order id.
3. User is redirected to `direct_debit.setup_url` (StudentPay `/api/dd-setup`).
4. Return hits `/enrol/{slug}/{course}?dda=return`.
5. BFF GET polls `/v1/provider-checkouts/{id}` until `direct_debit.setup_complete`.
6. Confirm uses the cookie token; replay is safe (`already_confirmed`).

If the cookie is lost after GoCardless, the user cannot confirm (token is not
in the URL). They can restart; create replay remains unique per new order id.

---

## Canonical `/v1` usage

Create:

```
POST /v1/provider-checkouts
Authorization: Bearer <server key>
Idempotency-Key: <provider_order_id>
```

Confirm:

```
POST /v1/provider-checkouts/{id}/confirm
```

Declarations: `payment_plan_accepted`, `information_confirmed`,
`privacy_consent_accepted`. `payment.deposit_confirmed=true` is required and
does not charge a deposit.

---

## Academy Australia NZ demo

Use a dedicated hosted checkout deployment (`studentpay-academy-nz-enrolment`)
with `HOSTED_PRODUCT_MODE=nz_enrolment`,
`NZ_HOSTED_TENANT_SLUG=academy-australia-nz`, `STUDENTPAY_ENV=production` and
`NZ_STUDENTPAY_API_BASE_URL=https://api.studentpay.co.nz`.
Set a dedicated `NZ_ENROLMENT_SESSION_SECRET` and a server-side
`PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO` issued for the Production provider.
Do not reuse the Australian `ACADEMY_API_KEY`.

The NZ Production catalogue must return provider code `ACADEMYAU_NZ_DEMO`,
Academy Australia branding and support details, the active demo course
`makeup-artistry-demo`, and its active Production provider-student agreement.

The Australian Academy site (`HOSTED_PRODUCT_MODE=academy`) links to that
checkout on the same host at
`/enrol/academy-australia-nz/makeup-artistry-demo`. The route stays limited to
that tenant. It loads the live plan only when this deployment also has
`STUDENTPAY_ENV=production`,
`NZ_STUDENTPAY_API_BASE_URL=https://api.studentpay.co.nz`,
`PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO` and `NZ_ENROLMENT_SESSION_SECRET`.
Other NZ tenants stay unavailable on the Academy host, and the Academy
homepage stays the marketing site. Do not submit a live enrolment, mandate
or payment as a check.

## OLI first tenant (sandbox)

| Field | Value |
|---|---|
| Slug | `oli` |
| Assigned provider code | `OLI_NZ` (new sandbox assignment; Production has no PIC/code) |
| Production Account (read-only) | Online Learning Institute `001RE00000kov0dYAA` |
| Sandbox Account / PIC | Created only in Salesforce sandbox if missing |
| Course | `OLI_SANDBOX_CERT_COURSE` / `certification-course` |
| Price fixture | NZD 1200 · 48 × $25 weekly · $0 upfront |
| Branding | Public OLI logo + teal palette fallback; no Salesforce logo URL |

Production-looking catalogue prices were not present in Salesforce. The sandbox
course is a certification fixture, not a live offering.

---

## Adding a course

For OLI Production courses, update the approved CSV and regenerate:

```
python3 scripts/generate-oli-catalogue.py
```

For a future provider, add a tenant in `tenants.ts` and courses in the generic catalogue using the same two-price + `planPolicy` schema.

Sandbox-only certification fixtures stay in `courses.ts` with `sandboxOnly: true`.

---

## Environment, host, and secrets

Dedicated NZ Enrolment Checkout (intended Production host `enrol.studentpay.co.nz`) must set:

| Env | Purpose | Fail-closed |
|---|---|---|
| `HOSTED_PRODUCT_MODE=nz_enrolment` | Enables `/enrol/*` NZ routes | Missing → NZ routes 404 on Bela/Academy/generic hosts |
| `STUDENTPAY_ENV=sandbox\|production` | Fixture vs approved catalogue | Missing on NZ host → 503 |
| `NZ_STUDENTPAY_API_BASE_URL` | Sandbox: `https://sandbox-api.studentpay.co.nz`. Production: `https://api.studentpay.co.nz` | Production + sandbox URL or missing → 503 |
| `NZ_ENROLMENT_SESSION_SECRET` | HttpOnly session HMAC | Production missing/short → 503; no dev fallback |
| `PROVIDER_API_KEY_OLI_NZ` | Server-side provider key | Create/confirm 503 |
| `NZ_HOSTED_TENANT_SLUG` | Optional dedicated tenant slug. Unset keeps the current shared default. When set, only that slug resolves and `/` redirects there | Unknown slug on an NZ host → home 404, no other provider |
| `NZ_HOSTED_REVIEW_MODE` | Review checkout. Renders the real checkout, including a Draft agreement, and refuses create, Direct Debit, and confirm. A Bela preview (`VERCEL_ENV=preview` and `NZ_HOSTED_TENANT_SLUG=bela-nz`) is in review mode when this is unset. Set `false` to turn that off. `VERCEL_ENV=production` forces review mode off even if this flag is true | Production customer deployments stay on the real enrolment path |

Bela Production (`STUDENTPAY_PROVIDER_CODE=BELA`) and Academy (`ACADEMYAU`) are not NZ hosted product deployments. NZ routes must not render there.

Cookie: HttpOnly, host-only (`path=/`), SameSite=Lax, Secure when `STUDENTPAY_ENV=production` or `NODE_ENV=production`.

Instalment ceiling: generic 400 recurring schedules, matching Salesforce `ChargeScheduleOriginationService.MAX_RECURRING_SCHEDULES`. Not a 4–52 demo cap and not hardcoded to OLI’s current 207.

---

## OLI first tenant

| Field | Value |
|---|---|
| Slug | `oli` |
| Provider code | `OLI_NZ` |
| Production Account (read-only) | Online Learning Institute `001RE00000kov0dYAA` |
| Production PIC | None yet. Do not create in this phase. |
| Production catalogue | 64 CSV courses |
| Sandbox fixture | `OLI_SANDBOX_CERT_COURSE` $1,200 / 48 × $25 / $0 upfront |

CSV course codes TRA101–TRA104 are duplicated across Personal Training and Trades. Hosted slugs are unique course names. Codes were not invented.

---

## Sandbox certification

1. Open `/enrol/oli`
2. Use fictional student details
3. Choose the payment plan (preview maths)
4. Create canonical checkout (replay once)
5. Complete GoCardless sandbox BECS NZ setup
6. GET until `setup_complete`
7. Confirm, then confirm replay
8. Audit one PPA and expected Charge Schedules
9. No Production mutation

Suggested unique order id: `OLI-HOSTED-CERT-20260909-001` (confirm unused first).

---

## Production enablement checklist

Do not execute in this phase.

Remaining Production-only writes:

- Dedicated Vercel project linked to this repo (do not reuse Bela or Academy)
- Assign `enrol.studentpay.co.nz`
- `HOSTED_PRODUCT_MODE=nz_enrolment`
- `STUDENTPAY_ENV=production`
- `NZ_STUDENTPAY_API_BASE_URL=https://api.studentpay.co.nz`
- Production PIC `OLI_NZ` on Account `001RE00000kov0dYAA`
- Production `PROVIDER_API_KEY_OLI_NZ` (never copy sandbox)
- Production `NZ_ENROLMENT_SESSION_SECRET`
- PIC success/cancel URLs on the dedicated host
- Controlled Production canary, then cancel/neutralise like Bela

Rollback: disable PIC `API_Enabled__c` and remove the Production key.

---

## Operational support

Hosted 4xx messages are mapped. Raw Salesforce ids, stack traces, and API keys
must not appear in the browser. Server logs may include `request_id`,
`checkout_id`, and `provider_order_id`.

Pay in full is modelled as **Payment in Full of Course Fees** (`comingSoon`) and
must not block launch. It is not a payment-plan upfront payment. No Stripe or
other pay-in-full processor is included.

