import { renderTestPlanMarkdown } from "/test-plan.js";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const importStyles = document.createElement("link");
importStyles.rel = "stylesheet";
importStyles.href = "/import.css";
document.head.append(importStyles);
const bundleButton = document.createElement("button");
bundleButton.textContent = "↓ Katalon ZIP";
$(".katalon-export").append(bundleButton);
bundleButton.onclick = async () => {
  if (!current) { notice("Hãy phân tích hoặc mở một báo cáo trước."); return; }
  try {
    const response = await fetch("/api/katalon/" + current.id);
    if (!response.ok) throw Error("Không tạo được gói Katalon.");
    const u = URL.createObjectURL(await response.blob()),
      a = document.createElement("a");
    a.href = u;
    a.download = "ReqTestAI-Katalon-" + current.id.slice(0, 8) + ".zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  } catch (e) {
    notice(e.message);
  }
};
const dims = {
  clarity: "Clarity",
  measurability: "Measurability",
  completeness: "Completeness",
  determinism: "Determinism",
};
const dimensionDescriptions = { clarity: "Rõ ràng", measurability: "Đo lường được", completeness: "Đầy đủ", determinism: "Tính xác định" };
let current = null,
  tab = "issues",
  history = [],
  keys = {},
  configured = {},
  busy = false;
let attachedName = "";
let documentSections = [];
const selectionLimit = 400000;
const searchKey = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/\s+/g, " ");

function indexDocument(pages) {
  const sections = [];
  const heading = /^(?:#{1,6}\s+|(?:\d+(?:\.\d+)+(?:[.)])?|\d+[.)])\s+|(?:use case|user story|ca sử dụng|(?:uc|us|req)[-_]?\d+)\b)/i;
  for (const { page, text } of pages) {
    let title = "";
    let lines = [];
    function addSection() {
      const body = lines.join("\n").trim();
      if (!body) return;
      const label = title || (page ? `Trang ${page}` : `Đoạn ${sections.length + 1}`);
      sections.push({ page, label, body, searchable: searchKey(`${label} ${body}`) });
      lines = [];
    }
    for (const line of text.split(/\r?\n/)) {
      if (line.length <= 160 && heading.test(line.trim())) {
        addSection();
        title = line.trim().replace(/^#{1,6}\s+/, "");
      }
      if (lines.length && lines.join("\n").length + line.length > 3500) addSection();
      for (let offset = 0; offset < line.length; offset += 3500) {
        if (offset) addSection();
        lines.push(line.slice(offset, offset + 3500));
      }
      if (!line) lines.push("");
    }
    addSection();
  }
  return sections;
}

function showMatches() {
  const terms = searchKey($("#document-search").value).trim().split(/\s+/).filter(Boolean);
  const pageFilter = $("#document-page").value;
  const matches = documentSections.filter(section =>
    (!pageFilter || section.page === Number(pageFilter)) && terms.every(term => section.searchable.includes(term)),
  );
  $("#reader-match-count").textContent = matches.length ? `${matches.length} mục${matches.length > 80 ? " · hiển thị 80 mục đầu, hãy lọc thêm" : ""}` : "Không tìm thấy mục phù hợp.";
  $("#reader-matches").replaceChildren(...matches.slice(0, 80).map(section => {
    const button = document.createElement("button");
    button.type = "button";
    const label = section.page && section.label !== `Trang ${section.page}` ? `${section.label} · Trang ${section.page}` : section.label;
    const snippet = document.createElement("small");
    snippet.textContent = (section.body.split("\n").find(line => terms.length && terms.some(term => searchKey(line).includes(term))) || section.body).slice(0, 130);
    button.append(label, snippet);
    button.onclick = () => {
      $("#reader-matches [aria-current]")?.removeAttribute("aria-current");
      button.setAttribute("aria-current", "true");
      $("#reader-excerpt-label").textContent = label;
      $("#reader-excerpt").value = section.body;
      $("#reader-excerpt").setSelectionRange(0, 0);
      $("#reader-add").disabled = false;
      $("#reader-add-selection").disabled = false;
      updateSelectionSize();
    };
    return button;
  }));
}

function updateSelectionSize() {
  const draft = $("#reader-payload").value.trim();
  const length = draft.length;
  const excerptLength = $("#reader-excerpt").value.trim().length;
  $("#reader-only").disabled = busy || excerptLength < 15 || excerptLength > selectionLimit;
  $("#reader-size").textContent = `${length.toLocaleString("vi-VN")} / ${selectionLimit.toLocaleString("vi-VN")} ký tự · Chỉ nội dung trong ô này được đưa vào phân tích.`;
  $("#reader-submit [type=submit]").disabled = busy || length < 15 || length > selectionLimit;
  if (current && current.input !== draft) {
    $(".result-panel").hidden = true;
    $("#reader-size").textContent += " Nội dung đã thay đổi. Bấm phân tích để cập nhật điểm.";
  } else if (current) {
    $(".result-panel").hidden = false;
  }
}

function addExcerpt(text) {
  if (!text.trim()) { notice("Bôi đen phần nội dung muốn thêm trong ô xem trước."); return; }
  const payload = $("#reader-payload");
  payload.value = [payload.value.trim(), text.trim()].filter(Boolean).join("\n\n");
  updateSelectionSize();
}

$("#document-search").oninput = $("#document-page").oninput = showMatches;
$("#reader-payload").oninput = updateSelectionSize;
$("#reader-only").onclick = () => {
  $("#reader-payload").value = $("#reader-excerpt").value.trim();
  updateSelectionSize();
  $("#reader-submit").requestSubmit();
};
$("#reader-add").onclick = () => addExcerpt($("#reader-excerpt").value);
$("#reader-add-selection").onclick = () => {
  const excerpt = $("#reader-excerpt");
  addExcerpt(excerpt.value.slice(excerpt.selectionStart, excerpt.selectionEnd));
};
$("#reader-clear").onclick = () => { $("#reader-payload").value = ""; updateSelectionSize(); };
$("#reader-suggest").onclick = () => {
  if ($("#reader-payload").value.trim()) {
    notice("Ô nội dung đã có dữ liệu. Hãy xóa nội dung trước nếu muốn tạo lại gợi ý.");
    return;
  }
  $("#reader-payload").value = prepareMarkdown("workspace");
  updateSelectionSize();
};

function prepareMarkdown(feature) {
  const rules = [
    ["User story", /user stor(?:y|ies)|as (?:a|an) .{0,120}i want|toi muon/],
    ["Use case", /use[ -]?case|ca su dung|\buc[-_]?\d/],
    ["Yêu cầu và quy tắc", /\b(?:fr|nfr|br|req|us)[-_]\w|functional requirement|business rule|quy tac nghiep vu|yeu cau chuc nang|he thong (?:phai|cho phep)|system (?:shall|must)/],
    ["Tiêu chí chấp nhận", /acceptance criteria|tieu chi chap nhan|dieu kien chap nhan|given .+ when/],
  ];
  if (feature === "plan") rules.unshift(["Thông tin lập kế hoạch", /pham vi|scope|muc tieu|objective|rui ro|risk|moi truong|environment|nhan su|schedule|lich trinh|chien luoc|strategy|nguon luc/]);
  if (feature === "katalon") rules.splice(0, rules.length, ["Testcase và kịch bản", /test[ -]?case|\btc[-_]\w|scenario|gherkin|expected result|ket qua mong doi|given .+ when/]);
  const groups = new Map();
  for (const section of documentSections) {
    const match = rules.find(([, pattern]) => pattern.test(section.searchable));
    if (!match) continue;
    if (!groups.has(match[0])) groups.set(match[0], []);
    groups.get(match[0]).push(section.body + (section.page ? "\n(Trang " + section.page + ")" : ""));
  }
  return [...groups].map(([name, bodies]) => "## " + name + "\n\n" + bodies.join("\n\n")).join("\n\n");
}
$("#reader-export-markdown").onclick = () => {
  const content = $("#reader-payload").value.trim();
  if (!content) { notice("Chọn nội dung trước khi tải Markdown."); return; }
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${attachedName.replace(/\.[^.]+$/, "") || "tai-lieu"}-trich-xuat.md`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function notice(msg) {
  const el = $("#notice");
  el.textContent = msg;
  el.hidden = !msg;
}
async function api(url, options = {}) {
  const r = await fetch(url, options);
  const v = await r.json();
  if (!r.ok) throw new Error(v.error || "Không xử lý được yêu cầu.");
  return v;
}
function page(name) {
  $$(".page").forEach((x) => (x.hidden = x.id !== name));
  $$(".nav").forEach((x) =>
    x.classList.toggle("active", x.dataset.page === name),
  );
  $("#breadcrumb").textContent = {
    workspace: "Phân tích yêu cầu",
    plan: "Tạo Test Plan",
    katalon: "Xuất Katalon",
    history: "Lịch sử & so sánh",
    settings: "Kết nối AI",
  }[name];
  if (name === "history") loadHistory();
}
$$("[data-page]").forEach((x) => (x.onclick = () => page(x.dataset.page)));
$("#key-fields").innerHTML = ["gemini"]
  .map(
    (p) =>
      `<div class="form-group key-field-group"><label for="key-${p}">${p === "anthropic" ? "Anthropic Claude" : p === "gemini" ? "Google Gemini" : "OpenAI"} API key</label><input id="key-${p}" type="password" autocomplete="off" placeholder="Để trống để giữ khóa hiện tại"></div>`,
  )
  .join("");
$("#save-keys").onclick = async () => {
  const updates = {};
  for (const p of ["gemini"]) {
    const el = $(`#key-${p}`);
    if (el.value.trim()) updates[p] = keys[p] = el.value.trim();
    el.value = "";
  }
  try {
    if (window.reqtestaiSecrets) {
      configured = await window.reqtestaiSecrets.save(updates);
      keys = {};
      renderKeyStatus("Đã mã hóa và lưu khóa trên máy.");
    } else {
      renderKeyStatus("Bản web chỉ áp dụng khóa trong phiên hiện tại.");
    }
  } catch (e) {
    notice(e.message);
  }
};
$("#clear-keys").onclick = async () => {
  try {
    if (window.reqtestaiSecrets) await window.reqtestaiSecrets.clear();
    keys = {};
    configured = {};
    renderKeyStatus("Đã xóa tất cả khóa đã lưu.");
  } catch (e) {
    notice(e.message);
  }
};
function renderKeyStatus(message = "") {
  const active = Object.entries(configured).filter(([, value]) => value).map(([name]) => name);
  $("#key-status").textContent = `${message}${message ? " " : ""}Đang dùng: ${active.join(", ") || "chưa có khóa"}`;
}
let workspace = "default";
async function spaces(selected) {
  const rows=await api("/api/workspaces");
  workspace=rows.some(r=>r.id===selected)?selected:"default";
  $("#spaces").replaceChildren(...rows.map(r=>new Option(r.name,r.id)));
  $("#spaces").value=workspace;
  await switchWorkspace();
}
async function switchWorkspace() {
  workspace=$("#spaces").value;
  localStorage.setItem("workspace",workspace);
  current=null;
  $(".result-panel").hidden=true;
  $("#document-reader").hidden = true;
  documentSections = [];
  attachedName = "";
  $("#comparison").replaceChildren();
  $("#run-state").textContent="";
  notice("");
  await loadHistory();
}
$("#spaces").onchange=()=>switchWorkspace().catch(e=>notice(e.message));
$("#new-space").onsubmit=async e=>{
  e.preventDefault();
  try {
    const field=$("#new-space input");
    const row=await api("/api/workspaces",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:field.value.trim()})});
    field.value="";
    await spaces(row.id);
    page("workspace");
  } catch(err){notice(err.message);}
};
spaces(localStorage.getItem("workspace")).catch(e=>notice(e.message));
async function processFile(file, feature = "workspace") {
  if (busy || !file) return;
  busy=true;
  $("#spaces").disabled=true;
  $("#new-space button").disabled=true;
  try {
    const mime={pdf:"application/pdf",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",txt:"text/plain"}[file.name.split(".").pop().toLowerCase()];
    if (!mime || file.size>8*1024*1024) throw Error("Chọn PDF, DOCX hoặc TXT tối đa 8 MB.");
    $("#run-state").textContent=file.name+" · Đang đọc tài liệu…";
    const { pages } = await api("/api/import?view=sections", { method: "POST", headers: { "Content-Type": mime }, body: file });
    documentSections = indexDocument(pages);
    attachedName = file.name;
    current = null;
    $(".result-panel").hidden = true;
    for (const id of ["document-search", "document-page", "reader-excerpt", "reader-payload"]) $("#" + id).value = "";
    $("#reader-excerpt-label").textContent = "Xem nội dung";
    $("#reader-add").disabled = $("#reader-add-selection").disabled = true;
    $("#reader-page-filter").hidden = !pages.some(({ page }) => page !== null);
    $("#reader-status").textContent = documentSections.length
      ? "Chọn mục để xem, hoặc tìm theo từ khóa. Các tiêu đề nhận diện được dùng để chia nội dung."
      : "Chưa trích xuất được chữ. Nếu đây là tài liệu scan, bạn có thể dán nội dung cần phân tích vào ô bên dưới.";
    const emptyPages = pages.filter(entry => entry.page !== null && !entry.text).length;
    if (emptyPages && documentSections.length) $("#reader-status").textContent += ` ${emptyPages} trang PDF không trích xuất được chữ.`;
    $("#document-reader").hidden = false;
    $("#run-state").textContent = `${file.name} · Đã đọc trên máy`;
    showMatches();
    const markdown = prepareMarkdown(feature);
    $("#reader-payload").value = markdown;
    if (!markdown) {
      notice("Chưa tìm thấy nội dung phù hợp. Bạn có thể bổ sung đoạn nguồn để phân tích.");
      page("workspace");
      return;
    }
    notice("Đang phân tích phần tài liệu đã lọc…");
    await analyzeMarkdown(markdown, feature);
  } catch (e) { notice(e.message); $("#run-state").textContent = `${file.name} · Chưa đọc được tài liệu`; }
  finally {
    busy = false;
    $("#spaces").disabled = $("#new-space button").disabled = false;
    $("#file").value = "";
    updateSelectionSize();
  }
}

$("#reader-submit").onsubmit = async event => {
  event.preventDefault();
  const text = $("#reader-payload").value.trim();
  if (busy || text.length < 15 || text.length > selectionLimit) return;
  busy = true;
  updateSelectionSize();
  $("#spaces").disabled = $("#new-space button").disabled = true;
  $("#run-state").textContent = `${attachedName} · Đang phân tích nội dung đã chọn…`;
  try { await analyzeMarkdown(text, "workspace");
  } catch (e) { notice(e.message); $("#run-state").textContent = `${attachedName} · Chưa phân tích xong`; }
  finally { busy = false; $("#spaces").disabled = $("#new-space button").disabled = false; updateSelectionSize(); }
};
async function analyzeMarkdown(text, feature) {
    if (text.length > selectionLimit) throw Error("Phần trích xuất vượt 400.000 ký tự.");
    const report = await api("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, feature, automatic: true, credentials: keys, workspace, sourceName: attachedName.slice(0, 300), title: attachedName.slice(0, 120) }),
    });
    current=report;
    tab="rewrite";
    render();
    $("#run-state").textContent=attachedName+" · "+(report.reused?"Dùng lại báo cáo đã lưu":(report.result.stages||[]).join(" → "));
    notice("Đã lưu báo cáo phân tích.");
    await loadHistory();
    if (feature === "plan") $("#create-test-plan").click();
    if (feature === "katalon") {
      $("#feature-preview").textContent = report.result.gherkin_feature;
      $("#feature-preview").hidden = false;
    }
}
$("#file").onchange=e=>processFile(e.target.files[0]);
$("#drop").onkeydown=e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();$("#file").click();}};
document.addEventListener("dragover",e=>e.preventDefault());
for (const input of document.querySelectorAll("[data-import-feature]")) input.onchange = async () => {
  await processFile(input.files[0], input.dataset.importFeature);
  input.value = "";
};
document.addEventListener("drop", event => {
  event.preventDefault();
  const feature = $(".page:not([hidden])")?.id;
  if (["workspace", "plan", "katalon"].includes(feature)) processFile(event.dataTransfer.files[0], feature);
});
function render() {
  if (!current) return;
  $(".result-panel").hidden=false;
  const r = current.result;
  $("#empty").hidden = true;
  $("#results").hidden = false;
  $("#engine").textContent =
    current.provider === "local"
      ? "Cục bộ · Dự thảo"
      : `${current.provider} · ${current.model}`;
  
  // Set Score & Color Classification
  $("#score").textContent = r.testability_score;
  const ring = $("#score-ring");
  if (ring) {
    ring.style.setProperty("--score-progress", `${Math.max(0, Math.min(100, r.testability_score))}%`);
    ring.className = "";
    if (r.testability_score >= 80) ring.classList.add("score-pass");
    else if (r.testability_score >= 60) ring.classList.add("score-warn");
    else ring.classList.add("score-fail");
  }

  $("#score-label").textContent =
    r.testability_score >= 80
      ? "Có cơ sở kiểm thử"
      : r.testability_score >= 60
        ? "Cần hoàn thiện thêm"
        : "Cần làm rõ yêu cầu";
  $("#score-caption").textContent =
    `${r.validation_issues.length} vấn đề · ${r.acceptance_criteria.length} tiêu chí · ${(r.duration_ms / 1000).toFixed(1)}s · ${current.review === "reviewed" ? "Đã rà soát" : "Chưa rà soát"}`;
  
  $("#breakdown").innerHTML = Object.entries(dims)
    .map(
      ([k, v]) =>
        `<div class="metric"><div class="metric-header"><span>${v}<small>${dimensionDescriptions[k]}</small></span><strong>${r.score_breakdown[k]}<small>/10</small></strong></div><div class="bar"><i style="width:${r.score_breakdown[k] * 10}%"></i></div></div>`,
    )
    .join("");
  $$("[data-tab]").forEach((x) =>
    x.classList.toggle("selected", x.dataset.tab === tab),
  );
  const t = $("#tab-content");
  if (tab === "issues")
    t.innerHTML =
      r.validation_issues.length > 0
        ? `<div class="issues-container">${r.validation_issues
            .map(
              (i) =>
                `<article class="issue ${esc(i.severity)}"><div class="issue-head"><span class="badge ${esc(i.severity)}">${esc(i.type)} · ${esc(i.severity)}</span><strong>${esc(i.requirement_id || "")}</strong></div><blockquote>${esc(i.word)}</blockquote><p>${esc(i.explanation)}</p>${i.impact ? `<p><strong>Tác động:</strong> ${esc(i.impact)}</p>` : ""}${i.question ? `<p><strong>Cần làm rõ:</strong> ${esc(i.question)}</p>` : ""}</article>`,
            )
            .join("")}</div>`
        : "<p class='muted'>Không phát hiện vấn đề trong phạm vi phương pháp phân tích. Vẫn cần rà soát nghiệp vụ.</p>";
  if (tab === "rewrite") {
    t.innerHTML = `<details><summary>Tiêu chí chấp nhận và điểm cần xác nhận</summary><h3>Tiêu chí chấp nhận</h3><ol>${r.acceptance_criteria.map((a) => `<li>${esc(a)}</li>`).join("")}</ol><div class="assumptions"><h3>Điểm cần xác nhận</h3>${r.assumptions.map((a) => `<p>${esc(a)}</p>`).join("") || "Không có giả định được liệt kê."}</div></details>`;
  }
  if (tab === "issues" && r.summary) t.insertAdjacentHTML("afterbegin", `<div class="analysis-summary">${esc(r.summary)}</div>`);
  if (tab === "changes") {
    t.innerHTML = `<h3>Đề xuất sửa theo từng yêu cầu</h3><p class="muted">Đối chiếu đoạn gốc và nội dung đề xuất. Các quyết định chưa có trong tài liệu cần được xác nhận trước khi áp dụng.</p>` +
      ((r.suggested_changes || []).map(c => `<article class="change-card"><h4>${esc(c.requirement_id)} ${c.needs_confirmation ? '· Cần xác nhận' : '· Làm rõ cách diễn đạt'}</h4><strong>Đoạn gốc</strong><blockquote>${esc(c.original)}</blockquote><strong>Đề xuất thay thế / bổ sung</strong><blockquote class="proposed">${esc(c.proposed)}</blockquote><p><strong>Lý do:</strong> ${esc(c.reason)}</p></article>`).join("") || '<p>Báo cáo này chưa có đề xuất sửa theo từng đoạn. Phân tích lại bằng prompt mới để tạo đề xuất có đối chiếu.</p>');
  }
  if (tab === "rewrite") {
    const cases = r.test_cases || [];
    t.insertAdjacentHTML("afterbegin", r.summary ? `<div class="analysis-summary">${esc(r.summary)}</div>` : "");
    t.insertAdjacentHTML("beforeend", `<h3>Test case (${cases.length})</h3><p class="muted">Mở từng case để rà soát. Số lượng không chứng minh đã bao phủ đủ yêu cầu; hãy đối chiếu từng chức năng với tài liệu nguồn.</p>` + cases.map(c => `<details class="test-case"><summary><strong>${esc(c.id)} · ${esc(c.title)}</strong> <span class="pill">${esc(c.requirement_id)} · ${esc(c.category)} · ${esc(c.priority)}</span></summary><p><strong>Tiền điều kiện:</strong> ${esc(c.preconditions)}</p><p><strong>Dữ liệu:</strong> ${esc(c.data)}</p><ol>${c.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol><p><strong>Kết quả mong đợi:</strong> ${esc(c.expected)}</p></details>`).join("") + (cases.length ? "" : `<p class="muted">${current.provider === "local" ? "Chế độ cục bộ chỉ tạo khung chung, không sinh test case nghiệp vụ. Kết nối Gemini và phân tích lại." : "AI chưa trả về test case chi tiết. Hãy thử phân tích từng chức năng hoặc module và kiểm tra lại yêu cầu đầu vào."}</p>`) + `<details><summary>Phạm vi và phần chưa bao phủ</summary>${(r.coverage_notes || []).map(n => `<p>${esc(n)}</p>`).join("") || '<p class="muted">Chưa có ghi chú phạm vi. Cần đối chiếu thủ công với tài liệu.</p>'}</details>`);
  }
  if (tab === "gherkin") {
    t.innerHTML = `<p class="muted">${current.provider === "local" ? "Khung dự thảo tổng quát, cần thay bước bằng quy tắc nghiệp vụ đã duyệt." : "Đọc lại các kịch bản và xác nhận giả định trước khi chạy."}</p><pre>${esc(r.gherkin_feature)}</pre><button id="copy-feature">Sao chép Gherkin</button><details><summary>Tích hợp Katalon Studio</summary><ol><li>Tải file .feature vào Include/features.</li><li>Tạo Groovy step definitions trong Include/scripts/groovy.</li><li>Ánh xạ Given/When/Then với WebUI và Object Repository của ứng dụng.</li><li>Chạy bằng CucumberKW.runFeatureFile hoặc Test Suite.</li></ol><p>Gherkin đã được kiểm tra cú pháp. Chưa có step definitions, locator hoặc kết quả thực thi trên ứng dụng đích.</p></details>`;
    $("#copy-feature").onclick = async () => {
      try {
        await navigator.clipboard.writeText(r.gherkin_feature);
        notice("Đã sao chép Gherkin.");
      } catch {
        notice("Không sao chép được. Hãy tải file .feature.");
      }
    };
  }
  if (tab === "review") {
    t.innerHTML = `<p>Ghi lại quyết định nghiệp vụ, các giả định đã xác nhận và chỉnh sửa cần thiết.</p><label for="notes">Ghi chú rà soát</label><textarea id="notes" class="review-area">${esc(current.notes)}</textarea><label class="review-checkbox-label"><input type="checkbox" id="reviewed" style="width:auto" ${current.review === "reviewed" ? "checked" : ""}> Tôi đã rà soát yêu cầu, giả định và kịch bản</label><button id="save-review" class="primary">Lưu trạng thái</button>`;
    $("#save-review").onclick = async () => {
      try {
        current = await api("/api/history/" + current.id, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            review: $("#reviewed").checked ? "reviewed" : "draft",
            notes: $("#notes").value,
          }),
        });
        render();
        notice("Đã lưu rà soát.");
      } catch (e) {
        notice(e.message);
      }
    };
  }
}
$$("[data-tab]").forEach(
  (x) =>
    (x.onclick = () => {
      tab = x.dataset.tab;
      render();
    }),
);
function download(text, ext, mime) {
  const a = document.createElement("a"),
    u = URL.createObjectURL(new Blob([text], { type: mime }));
  a.href = u;
  a.download =
    (current.title.replace(/[^\p{L}\p{N}_-]/gu, "_").slice(0, 70) ||
      "reqtestai") +
    "." +
    ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
let openingPlan = false;
$("#create-test-plan").onclick = async () => {
  if (!current) { notice("Hãy phân tích hoặc mở một báo cáo trước."); return; }
  if (openingPlan || document.querySelector(".plan-dialog")) return;
  openingPlan = true;
  try {
    const plan = await api(`/api/test-plan/${current.id}`);
    const report = current;
    const dialog = document.createElement("dialog");
    dialog.className = "plan-dialog";
    dialog.setAttribute("aria-labelledby", "plan-dialog-title");
    dialog.innerHTML = `<div class="plan-dialog-header"><h2 id="plan-dialog-title">Chỉnh sửa Test Plan</h2><button type="button" class="plan-close" aria-label="Đóng">×</button></div><textarea class="plan-editor" aria-label="Nội dung Test Plan"></textarea><p class="plan-error" role="alert" hidden></p><div class="plan-actions"><button type="button" class="plan-cancel">Đóng</button><button type="button" class="primary plan-save">Lưu / Xuất Test Plan</button></div>`;
    const editor = dialog.querySelector(".plan-editor");
    const save = dialog.querySelector(".plan-save");
    const error = dialog.querySelector(".plan-error");
    const context = report.result.coverage_notes || [];
    editor.value = plan.markdown || [renderTestPlanMarkdown(plan, report), report.result.summary, ...context].filter(Boolean).join("\n\n");
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove());
    dialog.querySelectorAll(".plan-close, .plan-cancel").forEach(button => {
      button.onclick = () => dialog.close();
    });
    save.onclick = async () => {
      save.disabled = true;
      error.hidden = true;
      try {
        plan.markdown = editor.value;
        await api(`/api/test-plan/${report.id}`, { method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify({plan}) });
        const response = await fetch(`/api/test-plan/${report.id}.xlsx`);
        if (!response.ok) throw Error("Đã lưu Test Plan nhưng không xuất được Excel. Hãy thử lại.");
        const excel = await response.blob();
        const base = `TestPlan-${report.id.slice(0,8)}-${Date.now()}`;
        download(plan.markdown, `${base}.md`, "text/markdown;charset=utf-8");
        download(`<!doctype html><meta charset="utf-8"><style>body{font:15px/1.6 Arial;max-width:900px;margin:40px auto}pre{white-space:pre-wrap}</style><pre>${esc(plan.markdown)}</pre>`, `${base}.html`, "text/html;charset=utf-8");
        const a = document.createElement("a"), u = URL.createObjectURL(excel);
        a.href = u; a.download = `${base}.xlsx`; a.click();
        setTimeout(() => URL.revokeObjectURL(u), 1000);
        dialog.close();
        notice("Đã lưu và xuất Test Plan: Markdown, HTML, Excel.");
      } catch (e) {
        error.textContent = e.message;
        error.hidden = false;
      } finally { save.disabled = false; }
    };
    dialog.showModal();
  } catch(e) { notice(e.message); }
  finally { openingPlan = false; }
};
$$("[data-export]").forEach(
  (x) =>
    (x.onclick = () => {
      if (!current) { notice("Hãy phân tích hoặc mở một báo cáo trước."); return; }
      const r = current.result;
      if (x.dataset.export === "feature")
        return download(
          r.gherkin_feature,
          "feature",
          "text/plain;charset=utf-8",
        );
      if (x.dataset.export === "json")
        return download(
          JSON.stringify(current, null, 2),
          "json",
          "application/json",
        );
      download(
        `# Test plan: ${current.title}\n\n${current.created} · ${current.provider} ${current.model}\nReview: ${current.review}\n\n${r.summary || ""}\n\n## Đề xuất sửa từng đoạn\n${(r.suggested_changes || []).map(c => `### ${c.requirement_id}\nGốc: ${c.original}\n\nĐề xuất: ${c.proposed}\n\nLý do: ${c.reason}\n${c.needs_confirmation ? "Cần xác nhận nghiệp vụ." : ""}`).join("\n\n")}\n\n## Test case chi tiết\n${(r.test_cases || []).map(c => `### ${c.id}: ${c.title}\n${c.requirement_id} · ${c.category} · ${c.priority}\nTiền điều kiện: ${c.preconditions}\nDữ liệu: ${c.data}\n${c.steps.map((s,i) => `${i+1}. ${s}`).join("\n")}\nKết quả: ${c.expected}`).join("\n\n")}\n\n## Testability: ${r.testability_score}/100\n${Object.entries(
          r.score_breakdown,
        )
          .map(([k, v]) => `- ${k}: ${v}/10 (weight ${current.weights[k]})`)
          .join(
            "\n",
          )}\n\n## Issues\n${r.validation_issues.map((i) => `- [${i.type}/${i.severity}] ${i.word}: ${i.explanation}`).join("\n")}\n\n## Suggested requirement\n${r.improved_requirement}\n\n## Acceptance criteria\n${r.acceptance_criteria.map((a) => "- " + a).join("\n")}\n\n## Assumptions\n${r.assumptions.map((a) => "- " + a).join("\n")}\n\n## Gherkin\n\`\`\`gherkin\n${r.gherkin_feature}\`\`\`\n\n## Review notes\n${current.notes}\n`,
        "md",
        "text/markdown;charset=utf-8",
      );
    }),
);
async function loadHistory() {
  try {
    const target=workspace;
    const rows=await api("/api/history?workspace="+encodeURIComponent(target));
    if(target!==workspace)return;
    history=rows;
    renderHistory();
  } catch (e) {
    notice(e.message);
  }
}
function renderHistory() {
  const q = $("#search").value.toLowerCase();
  const filtered = history.filter((x) => x.title.toLowerCase().includes(q));
  const hb = $("#history-badge");
  if (hb) {
    hb.textContent = history.length;
    hb.hidden = history.length === 0;
  }
  $("#history-list").innerHTML =
    filtered
      .map(
        (x) =>
          `<article class="history-row"><input type="checkbox" aria-label="Chọn ${esc(x.title)}" value="${x.id}"><div class="info"><h3>${esc(x.title)}</h3><p>${new Date(x.created).toLocaleString("vi-VN")} · ${esc(x.provider)} ${esc(x.model)} · <span class="pill">${x.review === "reviewed" ? "Đã rà soát" : "Dự thảo"}</span></p></div><span class="history-score">${x.score}</span><button data-open="${x.id}">Mở</button><button data-delete="${x.id}">Xóa</button></article>`,
      )
      .join("") || '<p class="muted">Chưa có báo cáo phù hợp.</p>';
  $$("[data-open]").forEach(
    (x) =>
      (x.onclick = async () => {
        try {
          current = await api("/api/history/" + x.dataset.open);
          $("#run-state").textContent=current.source_name || current.title;
          tab = "issues";
          render();
          page("workspace");
        } catch (e) {
          notice(e.message);
        }
      }),
  );
  $$("[data-delete]").forEach(
    (x) =>
      (x.onclick = async () => {
        if (!confirm("Xóa vĩnh viễn báo cáo này khỏi máy?")) return;
        try {
          await api("/api/history/" + x.dataset.delete, { method: "DELETE" });
          if (current?.id === x.dataset.delete) {
            current = null;
            $("#results").hidden = true;
            $("#empty").hidden = false;
            $("#engine").textContent = "Chưa phân tích";
          }
          $("#comparison").innerHTML = "";
          await loadHistory();
          notice("Đã xóa báo cáo được chọn.");
        } catch (e) {
          notice(e.message);
        }
      }),
  );
}
$("#search").oninput = renderHistory;
$("#compare").onclick = async () => {
  const ids = $$("#history-list input:checked").map((x) => x.value);
  if (ids.length !== 2) return notice("Chọn đúng 2 báo cáo để so sánh.");
  try {
    const rows = await Promise.all(ids.map((id) => api("/api/history/" + id)));
    $("#comparison").innerHTML =
      '<div class="comparison">' +
      rows
        .map(
          (a) =>
            `<section class="panel"><h3>${esc(a.title)}</h3><p class="muted">${esc(a.provider)} ${esc(a.model)}</p><strong class="history-score">${a.result.testability_score}/100</strong><p>${a.result.validation_issues.length} vấn đề · ${a.result.assumptions.length} giả định</p>${Object.entries(
              a.result.score_breakdown,
            )
              .map(
                ([k, v]) =>
                  `<p>${esc(k)}: ${v}/10 · trọng số ${a.weights[k]}</p>`,
              )
              .join(
                "",
              )}</section>`,
        )
        .join("") +
      "</div>";
    notice(
      "Điểm dùng trọng số của từng báo cáo; so sánh trực tiếp khi đầu vào và trọng số tương đương.",
    );
  } catch (e) {
    notice(e.message);
  }
};
Promise.all([
  api("/api/status"),
  window.reqtestaiSecrets?.status?.() || Promise.resolve(null),
])
  .then(([serverStatus, desktopStatus]) => {
    configured = desktopStatus?.providers || serverStatus.providers;
    renderKeyStatus(
      desktopStatus?.available === false
        ? "Kho mã hóa Windows chưa sẵn sàng."
        : "",
    );
  })
  .catch((e) => notice(e.message));
