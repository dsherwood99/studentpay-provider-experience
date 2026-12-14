import assert from "node:assert/strict";
import test from "node:test";
import { academyCatalogueCoursePath, publicAcademyCheckoutHref } from "./academy-catalogue-path.ts";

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
