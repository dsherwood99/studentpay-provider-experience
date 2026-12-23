# Academy Australia NZ Enrolment Integration (API) demo

**Date:** 23 December 2026  
**Status:** Production demo prepared. Not deployed. No live plan created.

This tracker covers the Academy Australia New Zealand API example on the
Academy demonstration site. It is the production counterpart to the hosted
New Zealand checkout, and it is the remaining Pay in Full acceptance path
after the owner completes a live enrolment.

## Scope

| Item | Status |
|---|---|
| Academy-branded course page `Makeup Artistry — NZ Demo` | Prepared |
| Homepage card: Makeup Artistry, NZD $5.00, upfront or interest-free plan | Prepared |
| Reuse of NZ Enrolment Checkout: create, agreement, Stripe, GoCardless, confirmation | Prepared |
| Production NZ API `https://api.studentpay.co.nz` and provider `ACADEMYAU_NZ_DEMO` | Required |
| Restricted internal access for the NZD $5 path | Prepared |
| Australian API example unchanged | Required |
| Hosted AU and NZ checkout examples unchanged | Required |
| Bela and OLI pages unchanged | Required |
| Flexible payments, activity feed, and canary allowlists unchanged | Required |

## Production acceptance journey

Owner-run only. Do not create a live plan from this change.

1. Open the restricted Academy API enrol page with the internal access code.
2. Enrol on Makeup Artistry — NZ Demo.
3. Choose the interest-free plan: NZD $0 upfront, then two weekly payments of NZD $2.50.
4. Complete the Student Agreement and GoCardless Direct Debit authority.
5. Confirm the enrolment in production Salesforce.
6. Use Student Portal **Pay in Full** for the remaining balance.

Pay in Full **at enrolment** is a separate E13 path. The NZ production API
still fail-closes enrolment Pay in Full until
`ENROLMENT_PAY_IN_FULL_ENABLED=true` and
`ENROLMENT_PAY_IN_FULL_SF_READY=true`. The Academy API demo can offer the
upfront option in the checkout UI when the production course allows it.
A successful card payment still depends on those production API gates and
on the Salesforce course flags.

The final Pay in Full acceptance test for this demo is the Student Portal
Pay in Full step after the live $5 plan exists. That test stays blocked
until the owner completes the production enrolment.

## Release prerequisites

1. Confirm production Salesforce course `ACADEMYAU_NZ_MAKEUP_ARTISTRY_API_DEMO`
   with website slug `makeup-artistry-api-demo`, NZD $5.00, $0 plan upfront,
   two weekly $2.50 instalments, and the approved NZ student agreement.
2. Confirm `ACADEMYAU_NZ_DEMO` is the internal production provider and whether
   settlement, fees, and notifications are acceptable for a $5 test.
3. Set Academy production env: production NZ API URL, Academy NZ API key,
   session secret, and `ACADEMY_NZ_API_DEMO_ACCESS_TOKEN`.
4. Keep hosted checkout course `makeup-artistry-demo` plan-only.
5. Do not deploy production or create a live plan until the owner approves.

## Relationship to E13

NZ capability summary still lists E13 Pay in Full at enrolment as
sandbox-certified core, with production fail-closed. This Academy demo does
not mark E13 MET. It prepares the provider-owned production client and the
later Student Portal Pay in Full acceptance test.
