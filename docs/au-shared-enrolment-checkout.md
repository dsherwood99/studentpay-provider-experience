# Shared Australian enrolment checkout

Academy Australia is the first provider on one shared checkout. Later providers join the same Provider Experience project and the same Australian enrolment API. Do not create a Vercel project per provider.

## Decision

Use `studentpay-provider-experience` as the shared checkout application and `studentpay-api` as the shared Australian enrolment API. The request hostname selects one active Provider Integration Config. The course, price, and agreement then come from that configuration. The checkout layout follows the Careers Collectiv enrolment page. Catalogue links follow the OLI New Zealand pattern: a provider listing, a stable course link, and a direct link that loads only that course.

The current Academy production host stays on `www.academyaustralia.com` until the cutover below is approved. The redesign is reviewed on a preview deployment first.

## What is deployed today

| Piece | Value |
| --- | --- |
| Checkout repo | `studentpay-provider-experience`, worktree branch `feat/academy-live-checkout` |
| Live site project | `studentpay-academy-australia-demo` |
| Live site | `https://www.academyaustralia.com` |
| Listing | `/providers/academy-australia/courses` |
| Stable course link | `/enrol/academy-australia-au/{course-slug}` |
| Live Makeup link | `/enrol/academy-australia-au/makeup-artistry-demo` |
| API project | `studentpay-api` |
| API host | `https://api.studentpay.com.au` |
| Live catalogue read | `GET /api/au/academy-catalogue` on the current production deployment |
| Shared catalogue read | `GET /api/au/provider-checkout` with the verified hostname |
| Enrolment write | `POST /api/au/enrolments` |
| Site proxy | `GET` and `POST /api/studentpay/au-enrolments` |

The live site keeps the current catalogue route until cutover. The preview sends the hostname to the shared route. The bridal bundle stays on its existing held page.

## Where each setting is managed

| Setting | Managed in |
| --- | --- |
| Custom domain | Vercel project `studentpay-academy-australia-demo`, then DNS. One project for every AU provider host. |
| Hostname for a provider | `Allowed_Domains__c` on that provider's `Provider_Integration_Config__c`. Exact hostnames only. Wildcards are ignored. |
| Provider, account, brand name, logo, colours | The same Provider Integration Config. |
| Support link | Academy uses the existing provider record, `enrolments@academyaustralia.com`. The configuration has no support-email field. |
| Course name, code, kit, status | `Provider_Course__c` owned by that configuration and account. The public slug is the course code. Inactive courses are omitted. |
| Price, upfront deposit, weekly amount, currency, effective date | `Provider_Course_Price_Version__c`. The API keeps the one current Active remainder price in AUD with no remainder payment. |
| Agreement | `Student_Agreement_*` fields on the Provider Integration Config. Academy is served only when that text and version match the approved Academy agreement. |
| Checkout prefix | `{Provider_Code}-CAT`. Academy remains `ACADEMYAU-CAT`. |
| Payment plan and direct debit agreements | Shared StudentPay versions `2026-08-02` and `2026-09-01`. |
| Consent sentence | `I have read and agree to the agreements above and authorise StudentPay to administer my payment plan.` |
| Bank capture | Shared StudentPay AU Pinch flow. Live capture stays limited to `www.academyaustralia.com` and `academyaustralia.com`. |
| Provider notification | `EnrolmentNotificationService` approved recipient for that provider. The checkout does not choose a different address. |
| First weekly debit | Australia/Sydney signing date plus eight calendar days, moved to Monday when that day is a weekend. |

## Hostname and price ownership

1. DNS for a verified host points at the existing Vercel project. Do not create a project per provider.
2. The site reads the request hostname and sends it to the API. The browser cannot choose a different provider.
3. The API loads the active Provider Integration Config records and keeps the one whose `Allowed_Domains__c` contains that exact hostname. The domain field is long text, so it cannot be filtered in the query. An unknown hostname, a wildcard, or two matches fail closed.
4. The course must belong to that configuration and its account. The price must be the one current price. A course from another provider is not listed and its direct link is refused.
5. On submit, the same hostname is sent again. The API loads the course from that host before it writes anything. The live site does not send a hostname yet, so its current Academy route stays in place until cutover.

Adding a hostname to `Allowed_Domains__c` makes the catalogue available. It does not turn on live bank capture. Adding `enrol.academyaustralia.com` to the live capture hosts happens in the same change as the DNS cutover.

## Cutover order for enrol.academyaustralia.com

Leave DNS and production routing unchanged during preview review.

1. Review the preview deployment on desktop and mobile, including the validation messages. Do not submit an enrolment from the preview.
2. Confirm `www.academyaustralia.com/enrol/academy-australia-au/makeup-artistry-demo` still shows the live Makeup quote.
3. On the production Academy Provider Integration Config, set `Allowed_Domains__c` to `www.academyaustralia.com` and `academyaustralia.com`. Confirm the stored agreement still matches the approved Academy version. Leave catalogue and hosted enrolment flags as they are.
4. Deploy the shared catalogue route to the production API. The live site keeps using its current route until the next step.
5. In Vercel, add `enrol.academyaustralia.com` to `studentpay-academy-australia-demo`. Do not create a new project.
6. At the Academy DNS host, add the CNAME Vercel shows for that domain. Wait until the certificate is ready.
7. Add `enrol.academyaustralia.com` to `Allowed_Domains__c` and to the live bank-capture host check in the same release that switches the site onto the shared route.
8. Keep the existing `www.academyaustralia.com` course links working. Update the provider's public course buttons only after the new host serves the same Makeup quote.
9. Rollback is to remove the new domain from the project and point the site back at the current catalogue route. Do not point the domain at a second project.

## Onboarding checklist for the next provider

- [ ] Provider Integration Config is active, with catalogue and hosted flags left as already agreed.
- [ ] `Allowed_Domains__c` lists the exact hostnames for that provider. No wildcard.
- [ ] Brand name, logo, and colours are set on that configuration.
- [ ] Account, courses, kit flag, and one current AUD remainder price are Salesforce records.
- [ ] The student agreement fields on that configuration are the approved text. Academy must match the approved Academy agreement before it is served.
- [ ] The notification recipient is added to `EnrolmentNotificationService` before live email is enabled.
- [ ] The provider reuses this Vercel project. No new project.
- [ ] A sandbox course appears from that configuration, disappears when it is made inactive, and cannot be opened from another provider's host.
- [ ] Bela, Careers, OLI, and the current Academy production links stay unchanged.

## PR checklist

- [ ] Preview only, unless production routing was explicitly requested.
- [ ] Live Academy, Bela, Careers, and OLI paths still resolve.
- [ ] Course name and price shown on the page come from Salesforce, not from a hard-coded course.
- [ ] Agreement text and the consent sentence are the approved versions.
- [ ] Bank details are tokenised by the shared Pinch flow and are not logged or stored in the page.
- [ ] A preview host cannot start a live capture.
- [ ] Direct course links stay stable, and an ineligible course is absent from the listing and cannot be submitted.
- [ ] Desktop and mobile both show the summary, the four steps, and a field error beside the field that failed.
- [ ] No enrolment or payment was created to review the preview.

## Product gaps

- A new provider's live notification recipient is still added in `EnrolmentNotificationService`. The checkout reads that approved address and does not keep its own copy. Checkout Preview has no live recipient.
- The Provider Integration Config has no support-email field. Academy support stays on the existing provider record.
- Live bank capture is still limited to the two current Academy hosts. A new domain does not enable it.
- Careers Collectiv and Bela Beauty still enrol through the Australian website and their approved schedules.
- The Academy course listing still uses the Academy demo navigation. The checkout uses the shared header.
- Public submission remains limited to providers the enrolment gate already allows. The sandbox preview provider can be reviewed and cannot be submitted.

## Sandbox configuration proof

AU sandbox `00D8r00000DEoqHEAT` only.

Academy configuration `a2B8r000001MUIDEA4` now has `www.academyaustralia.com` and `academyaustralia.com` on `Allowed_Domains__c`. Its stored agreement version is `ACADEMYAU-AU-2026-11-16-v1` and the text matches the approved agreement. Catalogue and hosted enrolment stay off. Active stays on.

Checkout Preview Provider configuration `a2B8r000001MVCfEAO`, account `0018r00001EoxcHAAR`, hostname `enrol.checkout-preview.test`. Course `a2F8r000002V5BzEAK` (`PREVIEW_PROVIDER_COURSE`) and price `a2E8r0000062kHDEAY` are **$240**, **$0** upfront and **60 × $4**, with agreement `CHECKOUT-PREVIEW-2026-12-14`. The direct link is `/checkout/checkout-preview/preview-provider-course`. Inactive course `a2F8r000002VA8PEAW` (`PREVIEW_CLOSED_COURSE`) is omitted and its direct link is refused. Neither the provider nor the course exists in production.

The earlier Academy sandbox course `SHARED_CHECKOUT_SANDBOX` remains an Academy course. It is not the second provider.
