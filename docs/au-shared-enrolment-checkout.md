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
| Support link | Academy uses the provider record in `src/config/providers.ts`, `enrolments@academyaustralia.com`. The Provider Integration Config has no support-email field, so a second provider cannot set one without a code release. |
| Course name, code, kit, status | `Provider_Course__c` owned by that configuration and account. The public slug is the course code. Inactive courses are omitted. |
| Price, upfront deposit, weekly amount, currency, effective date | `Provider_Course_Price_Version__c`. The API keeps the one current Active remainder price in AUD with no remainder payment. |
| Agreement | `Student_Agreement_*` fields on the Provider Integration Config. Academy is served only when that text and version match the approved Academy agreement. |
| Checkout prefix | `{Provider_Code}-CAT`. Academy remains `ACADEMYAU-CAT`. |
| Payment plan and direct debit agreements | Shared StudentPay versions `2026-08-02` and `2026-09-01`. |
| Consent sentence | `I have read and agree to the agreements above and authorise StudentPay to administer my payment plan.` |
| Bank capture | Shared StudentPay AU Pinch flow. Live capture is an explicit provider-and-hostname binding in `lib/enrolment/live-capture-hosts.js`: Academy Australia on `www.academyaustralia.com` and `academyaustralia.com` only. A hostname in `Allowed_Domains__c` does not turn collection on. |
| Provider notification | `EnrolmentNotificationService.approvedRecipient` is the Salesforce source. The checkout reads the same address from `approvedNotificationRecipient` and does not keep a second copy. Academy's approved recipient is unchanged. A second provider has no recipient until that Apex list and the matching checkout function are released together. |
| First weekly debit | Australia/Sydney signing date plus eight calendar days, moved to Monday when that day is a weekend. |

## Hostname and price ownership

1. DNS for a verified host points at the existing Vercel project. Do not create a project per provider.
2. The site reads the hostname Vercel used for the request. It ignores a caller-supplied `host`, `provider`, or `x-studentpay-checkout-host`. The API uses only the hostname the site sends and ignores a query hostname or provider code. A provider or hostname in the enrolment body cannot replace that selection.
3. The API loads the active Provider Integration Config records and keeps the one whose `Allowed_Domains__c` contains that exact hostname. The domain field is long text, so it cannot be filtered in the query. An unknown hostname, a wildcard, or two matches fail closed.
4. The course must belong to that configuration and its account. The price must be the one current price. A course from another provider is not listed and its direct link is refused.
5. On submit, the same hostname is sent again. The API loads the course from that host before it writes anything. The live site does not send a hostname yet, so its current Academy route stays in place until cutover.

Adding a hostname to `Allowed_Domains__c` makes the catalogue available. It does not turn on live bank capture. The 14 December preview proved this: a verified preview hostname returned `liveCapture: false` for both providers.

## What a second provider can change without a code release

- Exact hostnames in `Allowed_Domains__c`.
- Brand name, logo, and colours on the Provider Integration Config.
- Courses, the kit flag, active or inactive status, and the one current AUD remainder price.
- The student agreement title, version, acceptance text, and HTML on that configuration. Academy is still served only when its stored text matches the approved agreement.

These still need a code release:

- Support email. There is no field for it.
- The notification recipient in `EnrolmentNotificationService` and `approvedNotificationRecipient`.
- A live-capture binding for that provider and hostname.
- Permission to submit an enrolment. Checkout Preview can be reviewed and cannot be submitted.

## Cutover order for enrol.academyaustralia.com

API PR 89 is already live at commit `cdcc25b` on deployment `dpl_HwggHv3X6ZwbRnREuz31saX7mr4v`. The public Academy listing and Makeup quote passed after that deployment. Do not deploy the API again as part of this cutover.

`enrol.academyaustralia.com` is attached to the existing project `studentpay-academy-australia-demo`. No second project was created. Cloudflare was not changed, so the hostname does not resolve and Vercel has not issued a certificate. The production Academy Provider Integration Config and the live `www` journey were left as they are. The live-capture binding does not include this hostname.

Vercel returned this record for `enrol` itself. Use this record. Do not use the rank-2 fallback `cname.vercel-dns.com`. Turn the Cloudflare proxy off.

| Type | Name | Target |
| --- | --- | --- |
| CNAME | enrol | 394284d8b97b7250.vercel-dns-016.com |

Approve this order before any of it is done.

1. Create that Cloudflare record, wait until Vercel verifies the hostname and issues TLS, and add `enrol.academyaustralia.com` to the production Academy `Allowed_Domains__c` only. Deploy site PR 63 to this same project so the hostname is resolved by the shared checkout. Do not add a live-capture binding in this step.
2. On the new host, check the catalogue and the direct Makeup checkout. Both must show AUD $1,200, $0 upfront, 60 weekly payments of $20, kit not included, and agreement `ACADEMYAU-AU-2026-11-16-v1`. Live bank capture must stay off. `https://www.academyaustralia.com/providers/academy-australia/courses` and the direct Makeup link must still show the same quote.
3. Add the explicit live-capture binding for provider `ACADEMYAU` and hostname `enrol.academyaustralia.com`, then confirm bank capture loads through the shared Australian Pinch integration. Do not submit an enrolment in that check.
4. Change the provider's public course links only after the new hostname and `www.academyaustralia.com` both serve that quote.

Rollback is to delete the Cloudflare record, remove `enrol.academyaustralia.com` from the Vercel project, from `Allowed_Domains__c`, and from the live-capture binding if it was added, then restore the site to deployment `dpl_EeaeT69B9qciESmM8S2uMZnE69o6`. Do not point the domain at a second project. Leave the live API on `dpl_HwggHv3X6ZwbRnREuz31saX7mr4v` unless that deployment itself is the failure. The earlier catalogue deployment is `dpl_5YbKAo5oDeu8ZajZV28vwApZScuj`.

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

- A new provider's live notification recipient is still added in `EnrolmentNotificationService` and `approvedNotificationRecipient`. Checkout Preview has no live recipient.
- The Provider Integration Config has no support-email field. Academy support stays `enrolments@academyaustralia.com` on the provider record.
- Live bank capture is the explicit Academy binding. A verified catalogue domain does not enable it, including `enrol.academyaustralia.com` until that binding is added in the cutover release.
- Careers Collectiv and Bela Beauty still enrol through the Australian website and their approved schedules.
- The Academy course listing still uses the Academy demo navigation. The checkout uses the shared header.
- Public submission remains limited to providers the enrolment gate already allows. The sandbox preview provider can be reviewed and cannot be submitted.

## Sandbox proof on one preview deployment

AU sandbox `00D8r00000DEoqHEAT` only. Production DNS and `www.academyaustralia.com` were not changed.

Both hostnames are aliases of site deployment `dpl_HBSdiKtc1Prz8zeqi1t6PRfwwF2c`. That deployment calls sandbox API deployment `dpl_AnR5ER92Xz5LyX7i1Nu89UJ2cXwa`. The provider comes from the hostname Vercel used, through the Salesforce resolver.

| Host | Result |
| --- | --- |
| `studentpay-academy-australia-demo-1xjqeok73-student-pay.vercel.app` | Academy Australia, `#EF5865`, Makeup Artistry Demo, $1,200, $0 upfront, 60 × $20, agreement `ACADEMYAU-AU-2026-11-16-v1`, `liveCapture` false |
| `studentpay-academy-australia-demo-checkout-preview.vercel.app` | Checkout Preview Provider, `#102A43`, Preview Provider Course, $240, $0 upfront, 60 × $4, agreement `CHECKOUT-PREVIEW-2026-12-14`, `liveCapture` false |
| Either host with the other provider's course | `course_unavailable` |
| Preview host with inactive `preview-closed-course` | `course_unavailable` |
| `studentpay-academy-australia-demo-unknown-host.vercel.app` on the same deployment | `hostname_not_verified` |
| Academy host with a caller-supplied preview host, provider, and checkout header | Still Academy Australia and the Makeup quote |

Academy configuration `a2B8r000001MUIDEA4` has `www.academyaustralia.com`, `academyaustralia.com`, and the Academy preview hostname. Checkout Preview Provider `a2B8r000001MVCfEAO` has only the checkout-preview hostname. The placeholder `enrol.checkout-preview.test` was replaced. Catalogue and hosted enrolment stay off. Active stays on.

The earlier Academy sandbox course `SHARED_CHECKOUT_SANDBOX` remains an Academy course. It appears on the Academy preview because that preview reads the sandbox catalogue. It is not on the live www listing.

On 14 December the live site, deployment `dpl_EeaeT69B9qciESmM8S2uMZnE69o6`, still listed only Makeup at $1,200 and 60 × $20, and the Makeup checkout still quoted $20.00/week, $1,200, $0 upfront, and 60 repayments. Nothing was submitted.
