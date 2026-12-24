import { _electron as electron } from "@playwright/test";
import assert from "node:assert/strict";
import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const executable = process.env.REQTESTAI_EXE;
const profile = await mkdtemp(join(tmpdir(), "reqtestai-smoke-"));
const profileArg = `--user-data-dir=${profile}`;
const env = {
  ...process.env,
  REQTESTAI_DATA: join(profile, "data"),
  GEMINI_API_KEY: "",
};
const app = await electron.launch(
  executable ? { executablePath: executable, args: [profileArg], env } : { args: [".", profileArg], env },
);
try {
  const window = await app.firstWindow({ timeout: 60000 });
  await window.waitForFunction(() => document.querySelector("#spaces")?.value && document.querySelector("#file")?.onchange);
  await window.locator("#file").setInputFiles({name:"Smoke.txt",mimeType:"text/plain",buffer:Buffer.from("As a user I want to view my account. Invalid access returns an error.")});
  await window.locator("#results").waitFor({ state: "visible" });
  assert((await window.locator("#score").textContent()) !== "0");
  const response = await window.evaluate(async () => {
    const r = await fetch("/api/history");
    const list = await r.json();
    const zip = await fetch("/api/katalon/" + list[0].id);
    const report = await (await fetch('/api/history/' + list[0].id)).json();
    return { ok: zip.ok, type: zip.headers.get("content-type"), feature: report.result.gherkin_feature };
  });
  assert(response.feature.includes("Scenario Outline"));
  assert.equal(response.type, "application/zip");
  assert(response.ok);
  await window.evaluate(()=>scrollTo(0,0));
  await window.screenshot({ path: "test-results/desktop.png", fullPage: false });
  console.log(
    "Desktop smoke passed: window, local analysis, Gherkin, SQLite history, Katalon ZIP.",
  );
  if (process.env.REQTESTAI_IMPORT_DOCX) {
    const buffer = await readFile(process.env.REQTESTAI_IMPORT_DOCX);
    const result = await window.evaluate(
      async (bytes) => {
        const r = await fetch("/api/import", {
          method: "POST",
          headers: {
            "Content-Type":
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          },
          body: new Uint8Array(bytes),
        });
        return { ok: r.ok, data: await r.json() };
      },
      [...buffer],
    );
    assert(result.ok);
    assert(result.data.text.includes("ReqTestAI"));
    console.log("Reference DOCX import passed.");
  }
  if(process.env.REQTESTAI_IMPORT_PDF){
    const buffer=await readFile(process.env.REQTESTAI_IMPORT_PDF);
    const result=await window.evaluate(async bytes=>{const r=await fetch('/api/import',{method:'POST',headers:{'Content-Type':'application/pdf'},body:new Uint8Array(bytes)});return {ok:r.ok,data:await r.json()};},[...buffer]);
    assert(result.ok,JSON.stringify(result.data));assert(result.data.text.includes('As a user'));console.log('Packaged PDF import passed.');
  }
  const secureStore = await window.evaluate(async () => {
    if (!window.reqtestaiSecrets) return { available: false, skipped: true };
    const before = await window.reqtestaiSecrets.status();
    if (!before.available) return before;
    await window.reqtestaiSecrets.save({ gemini: "smoke-test-key" });
    const saved = await window.reqtestaiSecrets.status();
    await window.reqtestaiSecrets.clear();
    return saved;
  });
  if (!secureStore.skipped && secureStore.available) {
    assert.equal(secureStore.providers.gemini, true);
    console.log("Encrypted persistent API-key store passed.");
  }
} finally {
  await app.close();
}
