# Shared Australian enrolment checkout

Academy Australia is the first provider on one shared checkout. Later providers join the same Provider Experience project and the same Australian enrolment API. Do not create a Vercel project per provider.

## Decision

Use `studentpay-provider-experience` as the shared checkout application and `studentpay-api` as the shared Australian enrolment API. A provider is selected by the deployment hostname and its server environment, then every course and price is read from that provider's Salesforce catalogue. The checkout layout follows the Careers Collectiv enrolment page. Catalogue links follow the OLI New Zealand pattern: a provider listing, a stable course link, and a direct link that loads only that course.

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
| Catalogue read | `GET /api/au/academy-catalogue` and `GET /api/au/academy-catalogue?course={slug}` |
| Enrolment write | `POST /api/au/enrolments` |
| Site proxy | `GET` and `POST /api/studentpay/au-enrolments` |

The site proxy only forwards a path under `/academy-australia/{slug}`. The bridal bundle stays on its existing held page and is not part of this catalogue.

## Where each setting is managed

| Setting | Managed in |
| --- | --- |
| Custom domain | Vercel project `studentpay-academy-australia-demo`, then DNS. One project for every AU provider host. |
| Provider selected for a host | Server environment `ACADEMY_PROVIDER_CODE` on that deployment. The Academy host rejects every other provider slug. |
| Logo, colours, support link shown on the page | Provider Experience provider record for Academy. Support shown to students is `enrolments@academyaustralia.com`. |
| Course name, code, kit, status | Salesforce `Provider_Course__c` for provider `ACADEMYAU`. The public slug is the course code. |
| Price, upfront deposit, weekly amount, currency, effective date | Salesforce `Provider_Course_Price_Version__c`. The API keeps the current Active remainder price in AUD with no remainder payment. |
| Provider ownership of the course and price | API checks the Academy provider configuration is active, the course belongs to that configuration and account, and the submitted schedule matches the selected price. |
| Agreement text and hash | Approved Academy agreement module in the API and the same hash on the checkout. The page refuses to open when they differ. |
| Payment plan and direct debit agreements | Shared StudentPay versions `2026-08-02` and `2026-09-01`. |
| Consent sentence | `I have read and agree to the agreements above and authorise StudentPay to administer my payment plan.` |
| Bank capture | Shared StudentPay AU Pinch publishable key. Live capture is offered only on `www.academyaustralia.com` and `academyaustralia.com`. |
| Provider notification | Salesforce notification control for `ACADEMYAU` and the approved recipient in the production notification class. |
| First weekly debit | Australia/Sydney signing date plus eight calendar days, moved to Monday when that day is a weekend. |

## Hostname and price ownership

1. DNS for a verified host, such as `enrol.academyaustralia.com`, points at the existing Academy Vercel project.
2. That project already has `ACADEMY_PROVIDER_CODE=ACADEMYAU`. The server uses that value to choose Academy and to refuse other providers on the host.
3. The browser asks the site proxy for one course slug. The proxy calls the API with the server key. The key never reaches the browser.
4. The API loads the active Academy provider configuration, then the active course whose slug matches, then the one current price. A course or price that fails those rules is not listed, and a direct checkout returns unavailable before any enrolment is created.
5. On submit, the API accepts the enrolment only when the course, price version, and schedule still match that Salesforce price.

Adding the hostname to the live capture allowlist happens in the same change as the DNS cutover, not before.

## Cutover order for enrol.academyaustralia.com

Leave DNS and production routing unchanged during preview review.

1. Review the preview deployment on desktop and mobile, including the validation messages. Do not submit an enrolment from the preview.
2. Confirm `www.academyaustralia.com/enrol/academy-australia-au/makeup-artistry-demo` still shows the live Makeup quote.
3. In Vercel, add `enrol.academyaustralia.com` to `studentpay-academy-australia-demo`. Do not create a new project.
4. At the Academy DNS host, add the CNAME Vercel shows for that domain. Wait until the certificate is ready.
5. Add `enrol.academyaustralia.com` to the live bank-capture host check in the same release that switches the canonical checkout links.
6. Keep the existing `www.academyaustralia.com` course links working. Update the provider's public course buttons only after the new host serves the same Makeup quote.
7. Rollback is to remove the new domain from the project and leave the existing host in place. Do not point the domain at a second project.

## Onboarding checklist for the next provider

- [ ] Salesforce provider configuration is active for that provider only, with catalogue and hosted flags left as already agreed.
- [ ] Account, courses, kit flag, and current prices are Salesforce records. No course code is added to an allowlist.
- [ ] One approved agreement version and hash is bound on the checkout.
- [ ] Notification recipient and cutoff are approved before live email is enabled.
- [ ] The provider reuses this Vercel project and a hostname on it. No new project.
- [ ] Server environment selects that provider code, and the host still refuses every other provider.
- [ ] A sandbox course appears from Salesforce configuration alone, then disappears when it is made ineligible, and its direct link creates no enrolment.
- [ ] Bela, Careers, OLI, and Academy production behaviour stay unchanged.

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

These still need a code change before a second provider can onboard with configuration alone:

- The catalogue loader, agreement module, checkout prefix, and notification recipient are Academy-specific. A second provider cannot be switched on from Salesforce only.
- The production Academy provider id and account id are fixed in the API. Sandbox can fall back to the one Academy configuration in that org. A second provider needs its own resolved configuration.
- Careers Collectiv and Bela Beauty still enrol through the Australian website and their approved schedules. They are the layout reference, not yet tenants of this checkout.
- The Academy agreement body is an approved module, not a Salesforce document field.
- The marketing header on the Academy course listing is still the Academy demo navigation. The checkout itself uses the shared header.

## Sandbox configuration proof

In AU sandbox `00D8r00000DEoqHEAT` only, Salesforce course `a2F8r000002UyK9EAK` (`SHARED_CHECKOUT_SANDBOX`, Sandbox Shared Checkout) and price `a2E8r0000062hztEAA` were added with no code change. The catalogue lists it at `/enrol/academy-australia-au/shared-checkout-sandbox` for **$360**, **$0** upfront and **60 × $6**, with the Academy agreement. The earlier inactive course `SANDBOX_CATALOGUE_CHECK` returns `course_unavailable` and is not listed. Production Salesforce has neither course. The preview deployment reads the production catalogue, so its public listing stays Makeup Artistry Demo only.
