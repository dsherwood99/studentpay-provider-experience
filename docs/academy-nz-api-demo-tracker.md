# Academy Australia NZ Enrolment Integration (API) demo

**Date:** 24 December 2026  
**Status:** Public Production demonstration is live. The owner can complete the NZD $5.00 payment-plan enrolment. No live plan has been created from this release.

This tracker covers the Academy Australia New Zealand API example on the
Academy demonstration site. It is the production counterpart to the hosted
New Zealand checkout, and it is the remaining Pay in Full acceptance path
after the owner completes a live enrolment.

## Scope

| Item | Status |
|---|---|
| Academy-branded course page `Makeup Artistry — NZ Demo` | Live |
| Homepage card: Makeup Artistry, NZD $5.00, interest-free plan; enrolment Pay in Full coming soon | Live |
| Reuse of NZ Enrolment Checkout: create, agreement, Stripe, GoCardless, confirmation | Live |
| Production NZ API `https://api.studentpay.co.nz` and provider `ACADEMYAU_NZ_DEMO` | Live catalogue loaded on the Academy enrol page |
| Public enrolment, consistent with the Australian and hosted NZ demonstrations | Live; no access code |
| Australian API example unchanged | Confirmed live |
| Hosted AU and NZ checkout examples unchanged | Confirmed live |
| Bela and OLI pages unchanged | Confirmed live |
| Flexible payments, activity feed, and canary allowlists unchanged | Required |

## Production provider configuration

Owner-confirmed NZ Production Provider Integration Configuration:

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

On 24 December 2026 the live Academy enrol page loaded the authoritative Production catalogue for this course: NZD $5.00, upfront NZD $0.00, weekly NZD $2.50, 2 repayments. No enrolment, opportunity, or payment was created during release verification.

## Academy Production Vercel configuration

Project serving `https://www.academyaustralia.com/`:
`studentpay-academy-australia-demo` on team `student-pay`.

Live deployment id:
`dpl_Dgzk3GJ17vvQ3hQ6dTLA62fgz6Ys`.

Merge commit:
`5d83e82d94fe1b19ca3eea527aa655caa3341d03`.

The live enrol page loaded the Production course, which confirms the Academy host can authenticate to `https://api.studentpay.co.nz` as `ACADEMYAU_NZ_DEMO`. The existing provider key was not rotated. Secret values are not recorded here.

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
`ENROLMENT_PAY_IN_FULL_SF_READY=true`. Public copy says enrolment Pay in
Full is coming soon. Checkout keeps the Pay in Full implementation and hides
that selection unless the course and environment gates allow it.

The final Pay in Full acceptance test for this demo is the Student Portal
Pay in Full step after the live $5 plan exists.

## Release status

| Gate | Result |
|---|---|
| PRODUCTION_PROVIDER_CONFIGURATION | PASS — PIC-00004 reused; live Academy host authenticates as `ACADEMYAU_NZ_DEMO` |
| PRODUCTION_SALESFORCE_COURSE | PASS — live Production catalogue returned the $5.00 / $0.00 / $2.50 / 2-instalment course |
| ACADEMY_PRODUCTION_API_CONFIGURATION | PASS — live enrol page loaded the Production catalogue |
| PUBLIC_ENROLMENT_ACCESS | PASS — course and enrol pages load without an access code |
| NZ_PAYMENT_PLAN_ENROLMENT_READY | PASS — live $5 plan checkout is available for the owner |
| ACADEMY_PRODUCTION_DEPLOYMENT | PASS — `dpl_Dgzk3GJ17vvQ3hQ6dTLA62fgz6Ys` on the custom domain |

PR #64 merged into `codex/academy-nz-enrolment-demo` as `5d83e82`. PR #163 merged to NZ API `main` as documentation only. Production NZ API runtime remains `8ed803a`.

Live URLs:

- Homepage: https://www.academyaustralia.com/
- Course: https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo
- Enrolment: https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo/enrol

Rollback: redeploy previous Academy Production deployment
`dpl_674HFVXQoQbBZAdNztTEX6HhDroZ`, or previous Academy commit `c3e26b8`.
NZ API runtime stays on `8ed803a`.

## Owner action

Do not paste secret values into chat, GitHub, or documents.

1. Complete the live NZD $5.00 payment-plan enrolment, Student Agreement, and GoCardless Direct Debit Authorisation.
2. After the plan exists, separately approve adding its plan number to the Student Portal flexible-payment and activity-feed canaries.

A mobile header overflow remains on Academy pages: the enrolments email control extends past a 390px viewport. That does not block the live $5 enrolment path.

## Relationship to E13

NZ capability summary still lists E13 Pay in Full at enrolment as
sandbox-certified core, with production fail-closed. This Academy demo does
not mark E13 MET. It prepares the provider-owned production client and the
later Student Portal Pay in Full acceptance test.
