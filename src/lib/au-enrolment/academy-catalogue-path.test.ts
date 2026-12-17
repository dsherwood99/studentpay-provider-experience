import assert from "node:assert/strict";
import test from "node:test";
import { academyCatalogueCoursePath, forwardableAuCoursePath, publicAcademyCheckoutHref } from "./academy-catalogue-path.ts";

test("catalogue checkout accepts future Academy slugs and leaves bridal on its path", () => {
  assert.equal(academyCatalogueCoursePath("/academy-australia/bridal-freelancer-bundle"), null);
  assert.equal(
    academyCatalogueCoursePath("/academy-australia/makeup-artistry-demo"),
    "/academy-australia/makeup-artistry-demo",
  );
  assert.equal(
    academyCatalogueCoursePath("/academy-australia/future-course"),
    "/academy-australia/future-course",
  );
  assert.equal(academyCatalogueCoursePath("/belabeautycollege/makeup-artistry"), null);
});

test("only the OLI test course can be forwarded from the enrol path", () => {
  assert.equal(forwardableAuCoursePath("/enrol/oli-au/oli-au-test"), "/enrol/oli-au/oli-au-test");
  assert.equal(forwardableAuCoursePath("/enrol/oli-au/oli-au-1277"), null);
  assert.equal(forwardableAuCoursePath("/enrol/oli-au/oli-au-test?review=oli"), "/enrol/oli-au/oli-au-test");
  assert.equal(
    forwardableAuCoursePath("/academy-australia/makeup-artistry-demo"),
    "/academy-australia/makeup-artistry-demo",
  );
});

test("www course links open enrol and the enrol host keeps its own path", () => {
  const path = "/enrol/academy-australia-au/makeup-artistry-demo";
  assert.equal(
    publicAcademyCheckoutHref(path, "www.academyaustralia.com"),
    "https://enrol.academyaustralia.com/enrol/academy-australia-au/makeup-artistry-demo",
  );
  assert.equal(
    publicAcademyCheckoutHref(path, "academyaustralia.com"),
    "https://enrol.academyaustralia.com/enrol/academy-australia-au/makeup-artistry-demo",
  );
  assert.equal(publicAcademyCheckoutHref(path, "enrol.academyaustralia.com"), path);
});
