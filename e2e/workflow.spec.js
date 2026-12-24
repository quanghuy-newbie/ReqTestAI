import { test, expect } from "@playwright/test";
import JSZip from "jszip";
test("API rejects cross-origin writes, invalid weights, and unsupported files", async ({
  request,
}) => {
  expect(
    (
      await request.post("/api/analyze", {
        headers: { Origin: "https://evil.example" },
        data: {},
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/analyze", {
        data: {
          text: "a requirement long enough",
          weights: {
            clarity: 0,
            measurability: 0,
            completeness: 0,
            determinism: 0,
          },
        },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/import", {
        headers: { "Content-Type": "application/zip" },
        data: "fake",
      })
    ).status(),
  ).toBe(415);
  expect(
    (
      await request.post("/api/import", {
        headers: { "Content-Type": "application/pdf" },
        data: "fake",
      })
    ).status(),
  ).toBe(422);
});
test("PDF text extraction and Katalon ZIP export", async ({
  page,
  request,
}) => {
  await page.setContent(
    "<h1>Requirement import</h1><p>As a user I want to login with an email and password. Invalid credentials must be rejected without creating a session.</p>",
  );
  const pdf = await page.pdf({path:'test-results/import.pdf'});
  const imported = await request.post("/api/import", {
    headers: { "Content-Type": "application/pdf" },
    data: pdf,
  });
  expect(imported.ok()).toBeTruthy();
  expect((await imported.json()).text).toContain("As a user");
  const sections = await request.post("/api/import?view=sections", {
    headers: { "Content-Type": "application/pdf" }, data: pdf,
  });
  const pdfPages = (await sections.json()).pages;
  expect(pdfPages[0].page).toBe(1);
  expect(pdfPages[0].text).toContain("As a user");
  const response = await request.post("/api/analyze", {
    data: {
      text: "As a user I want to login with an email and password.",
      title: "Katalon export",
    },
  });
  expect(response.status()).toBe(201);
  const report = await response.json();
  const bundle = await request.get("/api/katalon/" + report.id);
  expect(bundle.headers()["content-type"]).toBe("application/zip");
  expect((await bundle.body()).subarray(0, 2).toString()).toBe("PK");
});

test("dropping a DOCX saves the report and makes the existing plan available on its page", async ({page}) => {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file("_rels/.rels", '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file("word/document.xml", '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>As a user I want to view my account. Invalid access must be rejected.</w:t></w:r></w:p></w:body></w:document>');
  await page.goto("/");
  let analysisRequests = 0;
  let analyzedText = "";
  page.on("request", request => {
    if (request.url().endsWith("/api/analyze")) {
      analysisRequests++;
      analyzedText = request.postDataJSON().text;
    }
  });
  await page.locator("#file").setInputFiles({name:"Account requirements.docx",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",buffer:await zip.generateAsync({type:"nodebuffer"})});
  await expect(page.locator("#document-reader")).toBeVisible();
  await expect(page.locator("#results")).toBeVisible();
  expect(analysisRequests).toBe(1);
  expect(analyzedText).toContain("## User story");
  expect(analyzedText).toContain("As a user I want to view my account.");
  await page.locator("#reader-matches button").first().click();
  const excerpt = await page.locator("#reader-excerpt").inputValue();
  expect(analysisRequests).toBe(1);
  const selectedAnalysis = page.waitForResponse(r => r.url().endsWith("/api/analyze"));
  await page.locator("#reader-only").click();
  expect((await selectedAnalysis).ok()).toBeTruthy();
  expect(analyzedText).toBe(excerpt.trim());
  await expect(page.locator(".result-panel")).toBeVisible();
  await page.locator("#reader-payload").fill("Một yêu cầu khác đang chờ phân tích.");
  await expect(page.locator(".result-panel")).toBeHidden();
  await page.locator("#reader-payload").fill(excerpt.trim());
  await expect(page.locator(".result-panel")).toBeVisible();
  await page.setViewportSize({width: 960, height: 500});
  await page.locator('nav [data-page="plan"]').click();
  await page.locator("#create-test-plan").click();
  await expect(page.locator(".plan-dialog")).toBeVisible();
  await expect(page.locator(".plan-cancel")).toBeInViewport();
  await page.locator(".plan-cancel").click();
  await expect(page.locator(".plan-dialog")).toHaveCount(0);
  await page.locator("#create-test-plan").click();
  await expect(page.locator(".plan-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".plan-dialog")).toHaveCount(0);
  await page.locator("#create-test-plan").click();
  await page.locator(".plan-editor").fill("Test plan được chỉnh sửa");
  const saved = page.waitForResponse(r => r.url().includes('/api/test-plan/') && r.request().method() === 'PUT');
  await page.locator(".plan-save").click();
  expect((await saved).ok()).toBeTruthy();
  await expect(page.locator(".plan-dialog")).toHaveCount(0);
  await page.locator("#create-test-plan").click();
  await expect(page.locator(".plan-editor")).toHaveValue("Test plan được chỉnh sửa");
  await page.getByRole("button", {name:"Đóng", exact:true}).first().click();
  await expect(page.locator("#requirement")).toHaveCount(0);
  await page.locator('[data-page="history"]').click();
  await expect(page.locator(".history-row").filter({hasText:"Account requirements.docx"}).first()).toBeVisible();
  await page.locator("#new-space input").fill("Projet "+Date.now());
  await page.locator("#new-space button").click();
  await page.locator('[data-page="history"]').click();
  await expect(page.locator(".history-row")).toHaveCount(0);
  await page.locator("#spaces").selectOption("default");
  await expect(page.locator(".history-row").first()).toBeVisible();
});
