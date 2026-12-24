import { test } from "node:test";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { katalonBundle } from "../katalon.js";
import { localAnalyze } from "../core.js";
test("bundle includes matching feature, runner, metadata, parameterized steps and explicit TODO failures", async () => {
  const r = {
    id: "12345678-1234-1234-1234-123456789012",
    result: localAnalyze("As a user I want to login"),
  };
  const zip = await JSZip.loadAsync(await katalonBundle(r));
  const files = Object.keys(zip.files);
  assert(files.some((f) => f.endsWith(".tc")));
  assert(files.some((f) => f.endsWith(".feature")));
  const groovy = await zip
    .file(files.find((f) => f.endsWith("RequirementSteps.groovy")))
    .async("string");
  assert(groovy.includes("UnsupportedOperationException"));
  assert(groovy.includes("String value0"));
  assert(groovy.includes("(.+)"));
  assert(!groovy.includes("<boundary>"));
});
