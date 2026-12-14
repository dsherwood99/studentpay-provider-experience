import assert from "node:assert/strict";
import test from "node:test";

import { toAcademyCatalogueView } from "./academy-catalogue-path.ts";

test("an Academy catalogue row keeps the stable checkout link and price", () => {
  const view = toAcademyCatalogueView({
    slug: "makeup-artistry-demo",
    checkoutPath: "/enrol/academy-australia-au/makeup-artistry-demo",
    courseCode: "MAKEUP_ARTISTRY_DEMO",
    courseName: "Makeup Artistry Demo",
    kitIncluded: false,
    kitLabel: "Kit not included",
    schedule: {
      coursePriceCents: 120000,
      upfrontPaymentCents: 0,
      weeklyAmountCents: 2000,
      numberOfInstallments: 60,
    },
  });

  assert.equal(view?.checkoutPath, "/enrol/academy-australia-au/makeup-artistry-demo");
  assert.equal(view?.coursePriceCents, 120000);
  assert.equal(view?.recurringCount, 60);
  assert.equal(
    toAcademyCatalogueView({
      slug: "makeup-artistry-demo",
      checkoutPath: "/providers/academy-australia/courses/makeup-artistry-demo",
    }),
    null,
  );
});
