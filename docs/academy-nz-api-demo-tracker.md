# Academy Australia NZ Enrolment Integration (API) demo

**Date:** 23 December 2026  
**Status:** Production Salesforce course created. Academy Production NZ URL, environment, and session secret configured. Release blocked because the existing Academy NZ provider API key is stored as a Vercel Secret and cannot be read back for reuse. Not deployed. No live plan created.

This tracker covers the Academy Australia New Zealand API example on the
Academy demonstration site. It is the production counterpart to the hosted
New Zealand checkout, and it is the remaining Pay in Full acceptance path
after the owner completes a live enrolment.

## Scope

| Item | Status |
|---|---|
| Academy-branded course page `Makeup Artistry — NZ Demo` | Prepared |
| Homepage card: Makeup Artistry, NZD $5.00, interest-free plan; enrolment Pay in Full coming soon | Prepared |
| Reuse of NZ Enrolment Checkout: create, agreement, Stripe, GoCardless, confirmation | Prepared |
| Production NZ API `https://api.studentpay.co.nz` and provider `ACADEMYAU_NZ_DEMO` | API ready; Academy host key not yet copied |
| Public enrolment, consistent with the Australian and hosted NZ demonstrations | Prepared in code; live URLs not deployed |
| Australian API example unchanged | Required |
| Hosted AU and NZ checkout examples unchanged | Required |
| Bela and OLI pages unchanged | Required |
| Flexible payments, activity feed, and canary allowlists unchanged | Required |

## Production provider configuration

Owner-confirmed NZ Production Provider Integration Configuration, re-read on 23 December 2026:

| Field | Value |
|---|---|
| Record | [PIC-00004](https://studentpaynz.lightning.force.com/lightning/r/Provider_Integration_Config__c/a0KRE00000YTDSv2AP/view) |
| Record ID | `a0KRE00000YTDSv2AP` |
| Account | Academy Australia |
| Brand Name | Academy Australia |
| Environment | Production |
| Provider Code | `ACADEMYAU_NZ_DEMO` |
| Active | true |
| API Enabled | true |
| Pay in Full Enabled | false (left unchanged) |
| Support Email | partners@studentpay.co.nz |

Organisation `StudentPay NZ`, `IsSandbox=false`, instance `https://studentpaynz.my.salesforce.com`.

Do not create a new PIC, duplicate Account, or alternative provider code.

## Production course

Created on PIC-00004. Hosted checkout course `makeup-artistry-demo` was not modified.

| Field | Value |
|---|---|
| Course record | `a0TRE000012YJDI2A4` / `PC-000095` |
| Course name | Makeup Artistry — NZ Demo |
| Course code | `ACADEMYAU_NZ_MAKEUP_ARTISTRY_API_DEMO` |
| Website slug | `makeup-artistry-api-demo` |
| Environment / status | Production / Active |
| Payment Plan Enabled | true |
| Pay in Full Enabled | false |
| Price version | `a0SRE00000DOKxN2AX` / `PCPV-000095` |
| Price version status | Active, effective 23 December 2026 |
| Currency | NZD |
| Total course price | $5.00 |
| Payment-plan upfront amount | $0.00 |
| Weekly instalment amount | $2.50 |
| Number of instalments | 2 |
| Student fees | Nil |
| Agreement | [PSAT-000005](https://studentpaynz.lightning.force.com/lightning/r/Provider_Student_Agreement_Template__c/a0URE00000ZeaQP2AZ/view) `2026-12-09-v1`, Active |

Hosted course `PC-000094` / `makeup-artistry-demo` remains Active at NZD $1,200.00, 60 × NZD $20.00.

Billing, notifications, and settlement: the new course reuses PIC-00004. Failed-payment and late fees remain disabled. The existing hosted Academy NZ opportunity recorded `Fees_Charged__c = 0`. Academy Australia has no separate `Provider_Commercial_Terms__c` record; creating this course does not add one. No enrolment, opportunity, or payment was created.

## Academy Production Vercel configuration

Project serving `https://www.academyaustralia.com/`:
`studentpay-academy-australia-demo` on team `student-pay`.

Live deployment id remains:
`dpl_674HFVXQoQbBZAdNztTEX6HhDroZ`.

Production settings now present:

- `HOSTED_PRODUCT_MODE=academy`
- `STUDENTPAY_ENV=production`
- `NZ_STUDENTPAY_API_BASE_URL=https://api.studentpay.co.nz`
- `NZ_ENROLMENT_SESSION_SECRET` set as a new Production Secret for this host

Still missing:

- `PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO`

The existing key is present as a Vercel Secret on `studentpay-nz-api` and `studentpay-academy-nz-enrolment`. Vercel does not return Secret values, and this workspace has no other authorised copy. The key was not rotated. Production NZ API `GET /v1/environment` remains ready on `8ed803a` and lists `ACADEMYAU_NZ_DEMO`. Catalogue reads without that provider key return `MISSING_API_KEY`. The Bela Production key is rejected for Academy with `PROVIDER_KEY_MISMATCH`.

Do not reinstate the internal access code.

## Production acceptance journey

Owner-run only. Do not create a live plan from this change.

1. Open the Academy homepage and the Makeup Artistry NZ API course page.
2. Enrol on Makeup Artistry — NZ Demo.
3. Choose the interest-free plan: NZD $0 upfront, then two weekly payments of NZD $2.50.
4. Complete the Student Agreement and GoCardless Direct Debit authority.
5. Confirm the enrolment in production Salesforce.
6. Use Student Portal **Pay in Full** for the remaining balance.

Pay in Full **at enrolment** is a separate E13 path. PIC Pay in Full Enabled
remains false. NZ production API enrolment Pay in Full remains fail-closed
until `ENROLMENT_PAY_IN_FULL_ENABLED=true` and
`ENROLMENT_PAY_IN_FULL_SF_READY=true`. Public copy now says enrolment Pay in
Full is coming soon. Checkout keeps the Pay in Full implementation and hides
that selection unless the course and environment gates allow it.

The final Pay in Full acceptance test for this demo is the Student Portal
Pay in Full step after the live $5 plan exists.

## Release status

| Gate | Result |
|---|---|
| PRODUCTION_PROVIDER_CONFIGURATION | PASS — PIC-00004 re-read on NZ Production |
| PRODUCTION_SALESFORCE_COURSE | PASS — `a0TRE000012YJDI2A4` / `PCPV-000095` |
| ACADEMY_PRODUCTION_API_CONFIGURATION | FAIL — Academy NZ provider key cannot be read from Vercel Secrets |
| PUBLIC_ENROLMENT_ACCESS | FAIL — live course URL still 404 |
| NZ_PAYMENT_PLAN_ENROLMENT_READY | FAIL — live $5 plan path not deployed |
| ACADEMY_PRODUCTION_DEPLOYMENT | FAIL — PR #64 not merged; live Academy unchanged |

PR #64 head `6a346f2` remains mergeable. Combined Vercel checks succeeded. PR #163 head `c59514f` remains documentation-only and CI green. Neither PR is merged.

Live URLs after a successful release:

- Homepage: https://www.academyaustralia.com/
- Course: https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo
- Enrolment: https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo/enrol

Rollback: keep Academy Production on the current live deployment
`dpl_674HFVXQoQbBZAdNztTEX6HhDroZ`, or redeploy previous Academy commit
`c3e26b8` if a later Academy production deploy must be reversed. NZ API
runtime stays on `8ed803a`.

## Owner action required to resume release

Do not paste secret values into chat, GitHub, or documents.

1. Provide the existing Production `PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO` through an authorised secret channel, or add that same existing value to Academy Production env `studentpay-academy-australia-demo`. Do not rotate it unless it is missing or invalid.
2. After the key is present, merge PR #64 into `codex/academy-nz-enrolment-demo`, deploy that Academy release, and verify the live URLs and catalogue.

## Relationship to E13

NZ capability summary still lists E13 Pay in Full at enrolment as
sandbox-certified core, with production fail-closed. This Academy demo does
not mark E13 MET. It prepares the provider-owned production client and the
later Student Portal Pay in Full acceptance test.
