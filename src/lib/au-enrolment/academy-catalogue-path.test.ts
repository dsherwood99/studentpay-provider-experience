import assert from "node:assert/strict";
import test from "node:test";
import { academyCatalogueCoursePath } from "./academy-catalogue-path.ts";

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
