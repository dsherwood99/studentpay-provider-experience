# Academy Australia NZ Enrolment Integration (API) demo

**Date:** 24 December 2026  
**Status:** Production release is live. The NZD $5 API course and enrolment pages are public. No live plan has been created.

This tracker covers the Academy Australia New Zealand API example on the
Academy demonstration site. It is the production counterpart to the hosted
New Zealand checkout, and it is the remaining Pay in Full acceptance path
after the owner completes a live enrolment.

## Scope

| Item | Status |
|---|---|
| Academy-branded course page `Makeup Artistry — NZ Demo` | Live |
| Homepage card: Makeup Artistry, NZD $5.00, interest-free plan; enrolment Pay in Full coming soon | Live |
| Reuse of NZ Enrolment Checkout: create, agreement, Stripe, GoCardless, confirmation | Live; owner enrolment not started |
| Production NZ API `https://api.studentpay.co.nz` and provider `ACADEMYAU_NZ_DEMO` | Ready on runtime `8ed803a` |
| Public enrolment, consistent with the Australian and hosted NZ demonstrations | Live; no Vercel login or access code |
| Australian API example unchanged | Verified |
| Hosted AU and NZ checkout examples unchanged | Verified |
| Bela and OLI pages unchanged | Verified |
| Flexible payments, activity feed, and canary allowlists unchanged | Unchanged |

## Production provider configuration

Owner-confirmed NZ Production Provider Integration Configuration, re-read on 24 December 2026:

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

Created on PIC-00004. Hosted course `makeup-artistry-demo` was not modified.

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

Billing, notifications, and settlement: the new course reuses PIC-00004. Failed-payment and late fees remain disabled. Academy Australia has no separate `Provider_Commercial_Terms__c` record. No enrolment, opportunity, or payment was created during this release.

## Credential rotation

The owner replaced the Production `ACADEMYAU_NZ_DEMO` provider credential. The authoritative NZ API variable is `PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO`. The same Production variable was updated on:

- `studentpay-nz-api`
- `studentpay-academy-australia-demo`
- `studentpay-academy-nz-enrolment`

Salesforce does not store this provider key. PIC-00004 remains the provider registration. Other provider keys were not changed. Secret values are not recorded here.

## Production deployments

| Surface | Deployment | Notes |
|---|---|---|
| Academy website `https://www.academyaustralia.com/` | `dpl_Dgzk3GJ17vvQ3hQ6dTLA62fgz6Ys` | Merge commit `5d83e82` from PR #64 |
| Dedicated NZ hosted checkout | `dpl_J8bS95dsZhXotEREtLcEzB5z34bw` | Redeploy of `29c6097` with the new credential; Production is public, Preview remains protected |
| NZ API `https://api.studentpay.co.nz` | `dpl_54T5cXoNgJRJUuYtavknX6x2QX4h` | Runtime remains `8ed803a` |

PR #64 merged into `codex/academy-nz-enrolment-demo`. PR #163 merged into NZ API `main` as documentation only. The documentation merge queued a Production API deploy of `ce01a24`; that deploy was cancelled before it replaced `8ed803a`.

## Live verification

Checked 24 December 2026, Australia/Sydney. No enrolment or payment was submitted.

| Demonstration | Result |
|---|---|
| Homepage | Public, four demonstrations visible |
| Australian Enrolment Checkout | Public; AUD $1,200, 60 × AUD $20, upfront AUD $0 |
| New Zealand Enrolment Checkout | Public after redirect to the dedicated checkout; $1,200, 60 × $20, upfront $0 |
| Australian Enrolment Integration (API) | Public; AUD $3,500, AUD $4 upfront, 152 × AUD $23 |
| New Zealand Enrolment Integration (API) | Public; NZD $5.00, upfront NZD $0.00, 2 × NZD $2.50 |
| Bela Production catalogue | Authenticated catalogue returned 28 courses |
| OLI | Production key unchanged; workspace sandbox OLI key still authenticates on the sandbox API |
| Academy catalogue without a key | `401 MISSING_API_KEY` |
| Bela key on Academy catalogue | `403 PROVIDER_KEY_MISMATCH` |

Live URLs:

- Homepage: https://www.academyaustralia.com/
- Course: https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo
- Enrolment: https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo/enrol

## Owner acceptance journey

Owner-run only. Do not create a live plan from this change.

1. Open the Academy homepage and the Makeup Artistry NZ API course page.
2. Enrol on Makeup Artistry — NZ Demo.
3. Choose the interest-free plan: NZD $0 upfront, then two weekly payments of NZD $2.50.
4. Complete the Student Agreement and GoCardless Direct Debit authority.
5. Confirm the enrolment in production Salesforce.
6. Use Student Portal **Pay in Full** for the remaining balance.

Pay in Full **at enrolment** is a separate E13 path. PIC Pay in Full Enabled remains false. NZ production API enrolment Pay in Full remains fail-closed until `ENROLMENT_PAY_IN_FULL_ENABLED=true` and `ENROLMENT_PAY_IN_FULL_SF_READY=true`.

## Rollback

- Academy website: restore Production alias to `dpl_2nvcB5XdWW2ZLuz4uhRhPusJKyVK`, the deployment serving the site immediately before this release. The earlier owner rollback deployment is `dpl_674HFVXQoQbBZAdNztTEX6HhDroZ` / commit `c3e26b8`. After the key rotation, prefer a redeploy of the rollback commit so the deployment receives the current Production credential.
- Dedicated NZ hosted checkout: redeploy `29c6097` if a later hosted deploy must be reversed. Do not alias an older deployment that still holds the previous provider key.
- NZ API: keep `dpl_54T5cXoNgJRJUuYtavknX6x2QX4h` / `8ed803a`.
- Dedicated checkout protection: Production is public and Preview remains protected. Restore `ssoProtection.deploymentType=all` only if the dedicated checkout must be closed again.

## Relationship to E13

NZ capability summary still lists E13 Pay in Full at enrolment as
sandbox-certified core, with production fail-closed. This Academy demo does
not mark E13 MET. It prepares the provider-owned production client and the
later Student Portal Pay in Full acceptance test.
