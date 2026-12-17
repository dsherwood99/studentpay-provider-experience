import assert from "node:assert/strict";
import test from "node:test";
import { checkoutLogoSrc, providerCheckoutIcon } from "./checkout-brand.ts";

test("a broken Academy asset URL uses the approved local logo", () => {
  assert.equal(
    checkoutLogoSrc("https://www.academyaustralia.com/assets/academy-australia-logo.png"),
    "/providers/academy-australia/academy-australia-logo.png",
  );
  assert.equal(
    checkoutLogoSrc("https://enrol.academyaustralia.com/providers/academy-australia/academy-australia-logo.png"),
    "/providers/academy-australia/academy-australia-logo.png",
  );
  assert.equal(checkoutLogoSrc("/providers/other/logo.png"), "/providers/other/logo.png");
  assert.equal(checkoutLogoSrc("https://example.com/logo.png").startsWith("/providers/academy-australia/"), true);
});

test("checkout icons follow the provider", () => {
  assert.equal(providerCheckoutIcon("ACADEMYAU"), "/providers/academy-australia/favicon.png");
  assert.equal(providerCheckoutIcon("CHECKOUT_PREVIEW"), null);
});
