# Academy Australia NZ Enrolment Integration (API) demo

**Date:** 2 January 2027  
**Status:** Academy Australia API enrolment remains live with the bank-authorisation mobile-error fix. Dedicated hosted Academy NZ checkout still serves production commit `29c6097`, which does not include that course-card mobile-error display. Source control now consolidates the live Academy NZ lineage, the later Academy NZ API pages, and the established bank-authorisation fix. This document is not a production release. Do not merge to `main` until a production rebuild of the Provider Experience hosts is separately authorised.

This tracker covers the Academy Australia New Zealand API example on the
Academy demonstration site. It is the production counterpart to the hosted
New Zealand checkout, and it is the remaining Pay in Full acceptance path
after the owner completes a live enrolment.

## 2 January 2027 source-control position

Reverified on 2 January 2027, Australia/Sydney. No enrolment, mandate, or payment was created.

| Surface | Live deployment | Commit |
|---|---|---|
| `https://www.academyaustralia.com/` and the Academy NZ API enrol page | `dpl_GF8AVcrUG9SspEEs45UHQa8JWFD6` | Claimed `de00c21` in the 24 December 2026 release note. Live JavaScript on the API enrol page requires and displays the mobile error. The git SHA behind that deployment ID was not independently reconfirmed from Vercel. |
| `https://studentpay-academy-nz-enrolment.vercel.app/enrol/academy-australia-nz/makeup-artistry-demo` | `dpl_J8bS95dsZhXotEREtLcEzB5z34bw` | `29c6097`. GitHub maps that deployment ID to this commit. Live JavaScript still validates the course-card form with mobile optional, so a blank Academy mobile can leave bank authorisation without a visible mobile error. |
| OLI, Bela NZ, and `studentpay-provider-experience` production aliases | unchanged from `main` `c532ac8` | `c532ac8` |

`29c6097` is preserved on `cursor/preserve-academy-nz-live-7ed8`. Academy production does not follow `main`. A merge to `main` rebuilds the Provider Experience Vercel projects whose production branch is `main`.

## Scope

| Item | Status |
|---|---|
| Academy-branded course page `Makeup Artistry — NZ Demo` | Live |
| Homepage card: Makeup Artistry, NZD $5.00, interest-free plan; enrolment Pay in Full coming soon | Live |
| Reuse of NZ Enrolment Checkout: create, agreement, Stripe, GoCardless, confirmation | Live |
| Production NZ API `https://api.studentpay.co.nz` and provider `ACADEMYAU_NZ_DEMO` | Live |
| Public enrolment, consistent with the Australian and hosted NZ demonstrations | Live |
| Australian API example unchanged | Confirmed live on 2 January 2027 |
| Hosted AU and NZ checkout examples unchanged | Confirmed live on 2 January 2027 |
| Bela and OLI pages unchanged | Confirmed live on 2 January 2027 |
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

Current production deployment:
`dpl_GF8AVcrUG9SspEEs45UHQa8JWFD6`, commit `de00c21`.

Previous Academy production deployment, kept for rollback:
`dpl_Dgzk3GJ17vvQ3hQ6dTLA62fgz6Ys`, commit `5d83e82`.

Current NZ API production deployment:
`dpl_HxEENZjfWxyrYDjTnjxuBntxU2pf`, commit `b05867a`.
`GET /v1/environment` reports that commit and remains ready. GoCardless is configured.

Previous NZ API production deployment, kept for rollback:
`dpl_54T5cXoNgJRJUuYtavknX6x2QX4h`, commit `8ed803a`.

Production settings present:

- `HOSTED_PRODUCT_MODE=academy`
- `STUDENTPAY_ENV=production`
- `NZ_STUDENTPAY_API_BASE_URL=https://api.studentpay.co.nz`
- `PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO`
- `NZ_ENROLMENT_SESSION_SECRET`

Zero upfront and NZD $2.50 weekly instalments meet the existing processor floors. Payment and security validation was not weakened.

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

## Bank authorisation blocker

Investigated on 24 December 2026 against Academy production
`dpl_Dgzk3GJ17vvQ3hQ6dTLA62fgz6Ys` / `5d83e82` and NZ API runtime `8ed803a`.

Root cause: the Academy API page uses the course-card checkout. That checkout
treated mobile as optional and did not display a mobile error. Academy still
requires a valid New Zealand mobile, or a non-New Zealand number with `+` and
the country code. A blank mobile or an Australian `04` number left the bank
section on "Ready to authorise." The click revalidated, stored a hidden mobile
error, and returned without creating a checkout or opening GoCardless.

A valid NZ mobile did create a checkout and reached GoCardless. The return page
did not trust `https://www.academyaustralia.com` or the Academy API enrolment
path, and it did not use the stored opportunity success URL. Same-tab return
would have fallen back to `https://enrol.studentpay.co.nz/enrol/resume`.

Fix:

- Academy course-card checkout now requires and displays the mobile error. Bela still treats mobile as optional.
- GoCardless return now allowlists the Academy, hosted Academy NZ, Bela, and OLI production origins and uses the stored success URL.
- Academy `/enrol/resume` returns an Academy NZ API session to the API enrolment page.

Live verification on `dpl_GF8AVcrUG9SspEEs45UHQa8JWFD6`:

- Blank mobile and Australian `0412 345 678` show "Enter a valid mobile number. Use + and the country code outside New Zealand."
- NZ mobile `021 000 0000` reaches "Ready to authorise." and opens GoCardless.
- The check stopped on the GoCardless loading page. No bank was selected and no mandate or payment was created.
- Bela, hosted Academy NZ, OLI, the Academy homepage, and the Student Portal sign-in page still load. Bela still allows Authorise with a blank mobile.

## Existing enrolment records

The owner's attempt did not create an Opportunity, checkout, or Direct Debit
Authorisation. The owner should start again with their own details. Use a New
Zealand mobile, or enter an Australian mobile as `+61…`. First payment date
31 December 2026 remains selectable.

Investigation records were left unchanged. None has a mandate:

| Opportunity | Checkout | Direct Debit | Billing Request |
|---|---|---|---|
| `006RE00000iYXRdYAO` | `HOSTED-ACADEMYAU_NZ_DEMO-7a456d08-614a-4ba6-9049-b93226b20cb4` | `DDA-000484` | `BRQ01MAJW07E0G304EY5N323450FS` |
| `006RE00000iYZgLYAW` | `HOSTED-ACADEMYAU_NZ_DEMO-c9f3e115-7161-4aaa-92d4-9de8eb19cb5d` | `DDA-000487` | `BRQ01MAJX4TDDCYH3JMWYDQGK69GJ` |

Both are incomplete API-demo checkouts for the investigation identity, status
Direct Debit Setup Required. The hosted comparison checkout
`006RE00000iYY17YAG` / `DDA-000486` is also incomplete and was not changed.

## Release status

| Gate | Result |
|---|---|
| BANK_AUTHORISATION_ROOT_CAUSE | Silent mobile validation on the course-card checkout, plus an Academy return URL that was not allowlisted |
| ACADEMY_API_CONFIGURATION | PASS |
| GOCARDLESS_AUTHORISATION_FIX | PASS |
| EXISTING_ENROLMENT_SESSION_INTEGRITY | PASS — no owner session; investigation records left untouched |
| REGRESSION_TESTING | PASS |
| PRODUCTION_ENROLMENT_READY | PASS — owner can start a new enrolment |

PRs:

- Academy checkout: https://github.com/dsherwood99/studentpay-provider-experience/pull/67
- NZ API return: https://github.com/dsherwood99/studentpay-nz-api/pull/166

Live enrolment:
https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo/enrol

Rollback: redeploy Academy `dpl_Dgzk3GJ17vvQ3hQ6dTLA62fgz6Ys` and promote NZ API
`dpl_54T5cXoNgJRJUuYtavknX6x2QX4h` if this release must be reversed.

## Owner action

Start a new enrolment on the live page. Complete the bank authorisation
personally. Do not resume the investigation checkouts. After the plan is
confirmed, continue with the Student Portal Pay in Full acceptance test.

## Relationship to E13

NZ capability summary still lists E13 Pay in Full at enrolment as
sandbox-certified core, with production fail-closed. This Academy demo does
not mark E13 MET. It prepares the provider-owned production client and the
later Student Portal Pay in Full acceptance test.
