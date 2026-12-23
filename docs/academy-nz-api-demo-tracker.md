# Academy Australia NZ Enrolment Integration (API) demo

**Date:** 23 December 2026  
**Status:** Public production demo prepared. Production Salesforce course and Academy Vercel configuration are blocked on restored NZ Production credentials. Not deployed. No live plan created.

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
| Production NZ API `https://api.studentpay.co.nz` and provider `ACADEMYAU_NZ_DEMO` | API ready; Academy host key not confirmed |
| Public enrolment, consistent with the Australian and hosted NZ demonstrations | Prepared in code; live URLs not deployed |
| Australian API example unchanged | Required |
| Hosted AU and NZ checkout examples unchanged | Required |
| Bela and OLI pages unchanged | Required |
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
| Pay in Full Enabled | false (leave unchanged) |
| Owner | StudentPay NZ Support |
| Support Email | partners@studentpay.co.nz |

Do not create a new PIC, duplicate Account, or alternative provider code.

This environment could not re-query NZ Production Salesforce. The injected
generic `SF_*` secrets currently point at NZ sandbox (`test.salesforce.com`,
org prefix `00DBn`, username domain `studentpay.co.nz.api`). Sandbox PIC-00004
is a different record: `a0JBn0000035xovMAA`, provider `ACADEMY_NZ_TEST`.
Sandbox JWT against `login.salesforce.com` and
`studentpaynz.my.salesforce.com` returns `app_not_found`. Salesforce CLI has
no authenticated `nz-api-production` org. AU Production JWT reaches
StudentPay Pty Ltd only.

Previous StudentPay NZ Production agents authenticated with JWT using
unprefixed `SF_CLIENT_ID`, `SF_USERNAME`, `SF_PRIVATE_KEY`,
`SF_LOGIN_URL=https://login.salesforce.com`, and `SF_EXPECTED_ORG_ID`, then
verified `StudentPay NZ` / `IsSandbox=false` on
`studentpaynz.my.salesforce.com`.

## Production course

Required course, not yet confirmed or created:

- Provider: `ACADEMYAU_NZ_DEMO`
- PIC: PIC-00004 / `a0KRE00000YTDSv2AP`
- Course name: Makeup Artistry — NZ Demo
- Course code: `ACADEMYAU_NZ_MAKEUP_ARTISTRY_API_DEMO`
- Website slug: `makeup-artistry-api-demo`
- Currency: NZD
- Total course price: $5.00
- Payment-plan upfront amount: $0.00
- Weekly instalment amount: $2.50
- Number of instalments: 2
- Student fees: Nil
- `Payment_Plan_Enabled__c`: true
- `Pay_In_Full_Enabled__c`: false until enrolment Pay in Full is separately activated
- Approved NZ Student Agreement on PIC-00004

Do not modify hosted checkout course `makeup-artistry-demo`.

Bela NZ Production reference course `lash-bundle-black-friday` currently
returns `enrolment_payment_options=["payment_plan"]`, plan upfront 0, and an
active Production provider-student agreement.

## Academy Production Vercel configuration

Project serving `https://www.academyaustralia.com/`:
`studentpay-academy-australia-demo` on team `student-pay`.

Live deployment id observed on 23 December 2026:
`dpl_674HFVXQoQbBZAdNztTEX6HhDroZ`.

Required Production settings:

- `STUDENTPAY_ENV=production`
- `NZ_STUDENTPAY_API_BASE_URL=https://api.studentpay.co.nz`
- `PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO`
- `NZ_ENROLMENT_SESSION_SECRET`

Production NZ API `GET /v1/environment` is ready and lists
`ACADEMYAU_NZ_DEMO`. Catalogue reads without that provider key return
`MISSING_API_KEY`. The Bela Production key is rejected for Academy with
`PROVIDER_KEY_MISMATCH`. This environment does not hold
`PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO`.

`VERCEL_TOKEN` is present and Vercel returns HTTP 403 `invalidToken`. Academy
Production env cannot be inspected or set until that token is replaced.
GitHub Vercel integration still builds previews. Academy Production builds
for this PR branch are canceled by Ignored Build Step, which is expected
until merge into `codex/academy-nz-enrolment-demo`.

Do not rotate an existing working Academy NZ API credential.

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
| PRODUCTION_PROVIDER_CONFIGURATION | FAIL — owner-confirmed PIC-00004; Production Salesforce re-read blocked |
| PRODUCTION_SALESFORCE_COURSE | FAIL — course not confirmed or created |
| ACADEMY_PRODUCTION_API_CONFIGURATION | FAIL — Vercel env and Academy NZ key not confirmed |
| PUBLIC_ENROLMENT_ACCESS | FAIL — live course URL still 404 |
| NZ_PAYMENT_PLAN_ENROLMENT_READY | FAIL — live $5 plan path not deployed |
| ACADEMY_PRODUCTION_DEPLOYMENT | FAIL — PR #64 not merged; live Academy unchanged |

PR #64 head `33feefd` remains mergeable and CI green. PR #163 head `0ca6aa2`
remains documentation-only. Neither PR is merged.

Live URLs after a successful release:

- Homepage: https://www.academyaustralia.com/
- Course: https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo
- Enrolment: https://www.academyaustralia.com/providers/academy-australia/courses/makeup-artistry-api-demo/enrol

Rollback: keep Academy Production on the current live deployment
`dpl_674HFVXQoQbBZAdNztTEX6HhDroZ`, or redeploy previous Academy commit
`c3e26b8` if a later Academy production deploy must be reversed. NZ API
runtime stays on `8ed803a`.

## Owner actions required to resume release

Do not paste secret values into chat, GitHub, or documents.

1. Restore Cloud Agent NZ Production Salesforce JWT secrets used by earlier
   Production agents: `SF_CLIENT_ID`, `SF_USERNAME`, `SF_PRIVATE_KEY`,
   `SF_LOGIN_URL=https://login.salesforce.com`, and `SF_EXPECTED_ORG_ID` for
   StudentPay NZ (`IsSandbox=false`, org prefix `00DQE`). Keep
   `NZ_SANDBOX_SF_*` as sandbox. Alternatively authenticate Salesforce CLI
   alias `nz-api-production`.
2. Replace Cloud Agent secret `VERCEL_TOKEN` with a current token for team
   `student-pay` that can read and write Production env on
   `studentpay-academy-australia-demo`.
3. After Vercel access is restored, reuse the existing
   `PROVIDER_API_KEY_ACADEMYAU_NZ_DEMO` from NZ API Production or the Academy
   hosted checkout project. Do not rotate it unless it is missing or invalid.
4. If the dedicated Production course is created in Lightning before agent
   access returns, use the required course fields above on PIC-00004.

## Relationship to E13

NZ capability summary still lists E13 Pay in Full at enrolment as
sandbox-certified core, with production fail-closed. This Academy demo does
not mark E13 MET. It prepares the provider-owned production client and the
later Student Portal Pay in Full acceptance test.
