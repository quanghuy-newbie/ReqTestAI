function parseScenarios(feature) {
  const scenarios = [];
  let current = null;
  for (const line of String(feature || "").split(/\r?\n/)) {
    const match = line.match(/^\s*(Scenario(?: Outline)?):\s*(.*)$/i);
    if (match) {
      current = { title: match[2].trim(), steps: [] };
      scenarios.push(current);
    } else if (current && /^\s*(Given|When|Then|And|But)\b/i.test(line)) {
      current.steps.push(line.trim());
    }
  }
  return scenarios;
}

export function renderTestPlanMarkdown(plan, report) {
  return renderTestPlanBase(plan, report) + "\n## 14. Test case chi tiết\n" + plan.tests.filter(c => c.steps?.length).map(c => `\n### ${c.id} — ${c.title}\n- Yêu cầu: ${c.requirement}\n- Tiền điều kiện: ${c.preconditions}\n- Dữ liệu: ${c.data}\n${c.steps.map((s,i) => `${i+1}. ${s}`).join("\n")}\n- Kết quả mong đợi: ${c.expected}\n`).join("\n") + "\n## 15. Đề xuất sửa theo từng đoạn\n" + (report.result.suggested_changes || []).map(c => `\n### ${c.requirement_id}\n- Đoạn gốc: ${c.original}\n- Đề xuất: ${c.proposed}\n- Lý do: ${c.reason}\n- Cần xác nhận: ${c.needs_confirmation ? "Có" : "Không"}\n`).join("\n");
}

export function buildTestPlan(report, metadata = {}, previous = {}) {
  const result = report.result;
  const scenarios = parseScenarios(result.gherkin_feature);
  const issues = result.validation_issues || [];
  const highIssues = issues.filter((i) => i.severity === "high");
  const blocked = highIssues.length > 0 || issues.some((i) => i.type === "Conflict" && i.severity !== "low");
  const reqId = `REQ-${String(1).padStart(3, "0")}`;
  const idsInText = [...String(report.input || "").matchAll(/\bREQ-[A-Za-z0-9_-]+\b/gi)].map((m) => m[0].toUpperCase());
  const uniqueIds = [...new Set([...idsInText, ...(result.test_cases || []).map(c => c.requirement_id)])];
  const reqIds = uniqueIds.length ? uniqueIds : [reqId];
  const tests = result.test_cases?.length ? result.test_cases.map(c => ({...c, requirement:c.requirement_id, technique:c.category, type:"Thủ công · cần rà soát", status:"Chưa chạy"})) : scenarios.map((s, index) => {
    const title = s.title || `Kịch bản ${index + 1}`;
    const lower = title.toLowerCase();
    const technique = /boundary|biên|minimum|maximum|limit/.test(lower) ? "Giá trị biên" : /invalid|negative|error|sai|lỗi/.test(lower) ? "Kịch bản âm tính" : "Phân vùng tương đương";
    const priority = blocked ? "P1 · Chặn trước khi thực thi" : issues.length ? "P1 · Rủi ro cao" : "P2 · Tiêu chuẩn";
    return { id: `TC-${String(index + 1).padStart(3, "0")}`, requirement: reqIds[Math.min(index, reqIds.length - 1)], title, technique, priority, type: /draft|review_required|assumption/.test(String(result.gherkin_feature)) ? "Thủ công · cần rà soát" : "Thủ công", status: "Chưa chạy" };
  });
  const traceability = result.test_cases?.length ? result.test_cases.map(c => ({requirement:c.requirement_id, score:result.testability_score, criterion:c.expected, scenario:c.id})) : reqIds.flatMap((id) => (result.acceptance_criteria || []).map((criterion, index) => ({ requirement: id, score: result.testability_score, criterion, scenario: tests[index]?.id || "[Chưa sinh scenario tương ứng]" })));
  const riskScore = Math.max(0, 100 - Number(result.testability_score || 0)) + highIssues.length * 20 + issues.filter((i) => i.type === "Conflict").length * 15;
  return {
    metadata: { project: "", version: "", author: "", approver: "", date: "", environment: "", ...metadata },
    status: previous.status || "draft",
    objective: `Xác minh ${tests.length} test case từ ${reqIds.length} yêu cầu được nhận diện trong báo cáo “${report.title}”, tập trung vào điều kiện chấp nhận, lỗi và biên dữ liệu.`,
    scopeIn: blocked ? [] : reqIds,
    scopeOut: blocked ? [{ id: reqIds[0], reason: highIssues.map((i) => i.explanation).join("; ") || "Có xung đột yêu cầu cần được làm rõ.", prerequisite: "Chủ sở hữu yêu cầu xử lý phát hiện nghiêm trọng và phân tích lại." }] : [],
    strategy: ["Chức năng: thực thi từng test case theo acceptance criteria.", "Tích hợp: [Cần bổ sung hệ thống và giao diện tích hợp].", "Hồi quy: chạy lại các luồng liên quan sau thay đổi.", "Thiết kế: phân vùng tương đương, giá trị biên và kịch bản âm tính theo từng scenario.", "Tự động hóa: BDD/Katalon sau khi ánh xạ step definitions; các kiểm tra phụ thuộc giao diện, dữ liệu hoặc môi trường chưa mô tả thực hiện thủ công."],
    risk: { score: riskScore, formula: `Rủi ro = (100 − điểm testability) + 20 × số lỗi nghiêm trọng + 15 × số xung đột. Báo cáo này: (100 − ${result.testability_score}) + 20 × ${highIssues.length} + 15 × ${issues.filter((i) => i.type === "Conflict").length} = ${riskScore}.`, priority: blocked ? "P1 · Chặn thực thi đến khi làm rõ" : riskScore >= 40 ? "P1 · Ưu tiên cao" : "P2 · Ưu tiên tiêu chuẩn" },
    entryExit: ["Vào: yêu cầu, môi trường và dữ liệu cần thiết sẵn sàng [Đề xuất, cần xác nhận].", "Ra: các test case trong phạm vi đã được thực thi và kết quả được QA lead rà soát [Đề xuất, cần xác nhận].", "Đình chỉ: môi trường không ổn định hoặc phát hiện làm sai lệch kết quả [Đề xuất, cần xác nhận].", "Tiếp tục: nguyên nhân đình chỉ được xử lý và môi trường được xác nhận [Đề xuất, cần xác nhận]."],
    environment: metadata.environment || "[Cần bổ sung]",
    data: [...new Set((result.acceptance_criteria || []).filter((x) => /boundary|biên|minimum|maximum|tối thiểu|tối đa|ký tự|giây/i.test(x)).map((x) => `Chuẩn bị dữ liệu kiểm thử biên theo điều kiện: ${x}`))],
    deliverables: ["Test Plan", "BDD feature file", "Gói Katalon ZIP", "Ma trận truy vết", "Danh mục test case", "Báo cáo phân tích"],
    schedule: [{ activity: "Chuẩn bị", owner: "", start: "", end: "", effort: "" }, { activity: "Thực thi", owner: "", start: "", end: "", effort: "" }, { activity: "Rà soát và bàn giao", owner: "", start: "", end: "", effort: "" }],
    traceability, tests, assumptions: result.assumptions || [],
    limitation: "Bản nháp do AI hỗ trợ; QA lead cần rà soát phạm vi, dữ liệu, môi trường và các giả định trước khi sử dụng. Không tuyên bố tuân thủ IEEE 829 hoặc ISO 29119.",
  };
}

function renderTestPlanBase(plan, report) {
  const m = plan.metadata;
  const rows = (headers, records) => [headers, ...records].map((row) => `| ${row.map((x) => String(x ?? "").replaceAll("|", "\\|").replaceAll("\n", " ")).join(" | ")} |`).join("\n");
  return `# Test Plan — ${m.project || report.title}\n\n- Mã báo cáo: ${report.id}\n- Phiên bản: ${m.version || "[Chưa điền]"}\n- Người lập: ${m.author || "[Chưa điền]"}\n- Người duyệt: ${m.approver || "[Chưa điền]"}\n- Ngày: ${m.date || "[Chưa điền]"}\n- Trạng thái: ${plan.status === "reviewed" ? "Đã rà soát" : "Bản nháp"}\n\n## 1. Mục tiêu\n${plan.objective}\n\n## 2. Phạm vi kiểm thử\nTrong phạm vi: ${plan.scopeIn.join(", ") || "Không có; yêu cầu đang bị chặn."}\n\nNgoài phạm vi:\n${plan.scopeOut.map((x) => `- ${x.id}: ${x.reason} Việc cần làm: ${x.prerequisite}`).join("\n") || "- Không có."}\n\n## 3. Tham chiếu yêu cầu và testability\n${rows(["REQ-ID", "Điểm testability"], plan.scopeIn.concat(plan.scopeOut.map(x=>x.id)).map(id=>[id, `${report.result.testability_score}/100`]))}\n\n## 4. Chiến lược kiểm thử\n${plan.strategy.map(x=>`- ${x}`).join("\n")}\n\n## 5. Rủi ro và ưu tiên\n${plan.risk.priority}. ${plan.risk.formula}\n\n## 6. Tiêu chí vào/ra, đình chỉ/tiếp tục\n${plan.entryExit.map(x=>`- ${x}`).join("\n")}\n\n## 7. Môi trường và dữ liệu\n- Môi trường: ${plan.environment}\n${plan.data.map(x=>`- ${x}`).join("\n")}\n\n## 8. Sản phẩm bàn giao\n${plan.deliverables.map(x=>`- ${x}`).join("\n")}\n\n## 9. Lịch trình và nguồn lực\n${rows(["Hoạt động", "Phụ trách", "Bắt đầu", "Kết thúc", "Công sức"], plan.schedule.map(x=>[x.activity,x.owner,x.start,x.end,x.effort]))}\n\n## 10. Ma trận truy vết\n${rows(["Yêu cầu", "Điểm", "Acceptance criteria", "Scenario/TC"], plan.traceability.map(x=>[x.requirement,x.score,x.criterion,x.scenario]))}\n\n## 11. Danh mục test case\n${rows(["ID", "Yêu cầu", "Tiêu đề", "Kỹ thuật", "Ưu tiên", "Loại", "Trạng thái"], plan.tests.map(x=>[x.id,x.requirement,x.title,x.technique,x.priority,x.type,x.status]))}\n\n## 12. Giả định và câu hỏi mở\n${plan.assumptions.map(x=>`- ${x}`).join("\n") || "- [Cần bổ sung]"}\n\n## 13. Giới hạn tài liệu\n${plan.limitation}\n`;
}
