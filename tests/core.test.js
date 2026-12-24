import { test } from "node:test";
import assert from "node:assert/strict";
import {
  localAnalyze,
  normalizeResult,
  aiAnalyze,
  validateFeature,
} from "../core.js";
import { buildTestPlan, renderTestPlanMarkdown } from "../test-plan.js";
const weights = {
  clarity: 1,
  measurability: 1,
  completeness: 1,
  determinism: 1,
};
test("finds missing actor, vague wording and produces parseable Gherkin", () => {
  const r = normalizeResult(
    localAnalyze("Hệ thống phải nhanh chóng xử lý dữ liệu."),
    weights,
  );
  assert(r.validation_issues.some((x) => x.word === "Actor"));
  assert(r.validation_issues.some((x) => x.type === "Ambiguity"));
  assert(r.assumptions.length);
  validateFeature(r.gherkin_feature);
  assert(r.testability_score >= 0 && r.testability_score <= 100);
});
test("weighted formula matches report example", () => {
  const raw = localAnalyze("As a user I want to login");
  raw.score_breakdown = {
    clarity: 9,
    measurability: 8,
    completeness: 8,
    determinism: 9,
  };
  assert.equal(normalizeResult(raw, weights).testability_score, 85);
  assert.equal(
    normalizeResult(raw, { ...weights, clarity: 7 }).testability_score,
    88,
  );
});
test("rejects structurally invalid AI output and malformed Gherkin", () => {
  assert.throws(() => normalizeResult({}, weights));
  const r = localAnalyze("As a user I want to login");
  r.gherkin_feature = "hello";
  assert.throws(() => normalizeResult(r, weights));
  r.gherkin_feature = "Feature: Test\n Scenario: Test\n  Given nothing";
  assert.throws(() => normalizeResult(r, weights));
});
test("flags inverted numeric limits", () => {
  assert(
    localAnalyze(
      "Mật khẩu tối thiểu 32 và tối đa 8 ký tự",
    ).validation_issues.some((x) => x.type === "Conflict"),
  );
});
test("builds deterministic test plan with traceability and no invented document metadata", () => {
  const report = { id:"abc12345", title:"Login", input:"As a user I want to login", result:normalizeResult(localAnalyze("As a user I want to login"),weights) };
  const plan = buildTestPlan(report);
  assert.deepEqual(buildTestPlan(report), plan);
  assert.equal(plan.metadata.author, "");
  assert.equal(plan.metadata.date, "");
  assert(plan.tests.length > 0);
  assert(plan.traceability.length > 0);
  assert(renderTestPlanMarkdown(plan,report).includes("[Chưa điền]"));
});
for (const provider of ["gemini"])
  test(`${provider} adapter sends official auth and parses JSON`, async () => {
    const expected = localAnalyze("As a user I want to login");
    const fetcher = async (url, options) => {
      assert(url.startsWith("https://"));
      assert(!url.includes("SECRET"));
      assert(JSON.parse(options.body));
      assert(
        Object.values(options.headers).some((v) =>
          String(v).includes("SECRET"),
        ),
      );
      return {
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: { parts: [{ text: JSON.stringify(expected) }] },
            },
          ],
        }),
      };
    };
    assert.deepEqual(
      await aiAnalyze(provider, "test-model", "SECRET", "input", fetcher),
      expected,
    );
  });
test("provider error never exposes secret or raw response", async () => {
  await assert.rejects(
    aiAnalyze("gemini", "test", "SECRET", "test", async () => ({
      ok: false,
      status: 401,
    })),
    (e) => e.message.includes("401") && !e.message.includes("SECRET"),
  );
});

test("reports truncated Gemini output instead of accepting an incomplete report", async () => {
  const validButTruncated = JSON.stringify(localAnalyze("As a user I want to login"));
  await assert.rejects(
    aiAnalyze("gemini", "test", "SECRET", "test", async () => ({
      ok: true,
      json: async () => ({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: validButTruncated }] } }] }),
    })),
    /chia tài liệu/i,
  );
});

test("detailed findings, suggested changes and test steps survive validation and plan export", () => {
  const raw = localAnalyze("As a user I want to view my account");
  assert(!raw.improved_requirement.startsWith("As a user"));
  raw.test_cases = [{id:"TC-100",requirement_id:"ACCOUNT-01",title:"Deny another user's account",category:"permission",priority:"P1",preconditions:"Signed in as A",data:"Account B",steps:["Request account B"],expected:"Access denied and no account data returned"}];
  raw.suggested_changes = [{requirement_id:"ACCOUNT-01",original:"View account",proposed:"Only the account owner may view account details",reason:"Clarify authorization",needs_confirmation:true}];
  const result = normalizeResult(raw, weights);
  const report = {id:"detail123",title:"Account",input:"Account viewing",result};
  const plan = buildTestPlan(report);
  assert.equal(plan.tests[0].id,"TC-100");
  assert.equal(plan.traceability[0].requirement,"ACCOUNT-01");
  assert.equal(plan.traceability[0].scenario,"TC-100");
  const markdown = renderTestPlanMarkdown(plan, report);
  assert(markdown.includes("Request account B"));
  assert(markdown.includes("Only the account owner"));
  raw.test_cases[0].steps = [];
  assert.throws(() => normalizeResult(raw,weights));
});
