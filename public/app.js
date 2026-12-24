import { buildTestPlan, renderTestPlanMarkdown } from "/test-plan.js";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const importStyles = document.createElement("link");
importStyles.rel = "stylesheet";
importStyles.href = "/import.css";
document.head.append(importStyles);
const bundleButton = document.createElement("button");
bundleButton.textContent = "↓ Katalon ZIP";
$(".export-row").append(bundleButton);
bundleButton.onclick = async () => {
  if (!current) return;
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
let current = null,
  tab = "issues",
  history = [],
  keys = {},
  configured = {},
  busy = false;
let attachedName = "";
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
async function processFile(file) {
  if (busy || !file) return;
  busy=true;
  $("#spaces").disabled=true;
  $("#new-space button").disabled=true;
  current=null;
  $(".result-panel").hidden=true;
  try {
    const mime={pdf:"application/pdf",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",txt:"text/plain"}[file.name.split(".").pop().toLowerCase()];
    if (!mime || file.size>8*1024*1024) throw Error("Chọn PDF, DOCX hoặc TXT tối đa 8 MB.");
    $("#run-state").textContent=file.name+" · Đang đọc tài liệu…";
    const {text}=await api("/api/import",{method:"POST",headers:{"Content-Type":mime},body:file});
    $("#run-state").textContent=file.name+" · Đang phân tích và tạo Test Plan…";
    const report=await api("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,automatic:true,credentials:keys,workspace,sourceName:file.name,title:file.name.slice(0,120)})});
    current=report;
    tab="rewrite";
    render();
    $("#run-state").textContent=file.name+" · "+(report.reused?"Dùng lại báo cáo đã lưu":(report.result.stages||[]).join(" → "));
    download(renderTestPlanMarkdown(buildTestPlan(report),report),"md","text/markdown;charset=utf-8");
    notice("Đã lưu báo cáo và xuất Test Plan.");
    await loadHistory();
  } catch(e){notice(e.message);$("#run-state").textContent=file.name+" · Chưa hoàn tất";}
  finally {busy=false;$("#spaces").disabled=false;$("#new-space button").disabled=false;$("#file").value="";}
}
$("#file").onchange=e=>processFile(e.target.files[0]);
$("#drop").onkeydown=e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();$("#file").click();}};
document.addEventListener("dragover",e=>e.preventDefault());
document.addEventListener("drop",e=>{e.preventDefault();page("workspace");processFile(e.dataTransfer.files[0]);});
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
        `<div class="metric"><div class="metric-header"><span>${v}</span><strong>${r.score_breakdown[k]}/10</strong></div><div class="bar"><i style="width:${r.score_breakdown[k] * 10}%"></i></div></div>`,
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
    t.innerHTML = `<h3>Mục tiêu kiểm thử</h3><p>Đánh giá các hành vi có thể quan sát được trong yêu cầu, ưu tiên luồng chính, lỗi và biên dữ liệu.</p><h3>Điều kiện kiểm thử</h3><ol>${r.acceptance_criteria.map((a) => `<li>${esc(a)}</li>`).join("")}</ol><div class="assumptions"><h3>Rủi ro & điểm cần xác nhận</h3>${r.assumptions.map((a) => `<p>${esc(a)}</p>`).join("") || "Không có giả định được liệt kê."}</div><p class="muted">Chi tiết Given / When / Then nằm trong tab BDD / Katalon.</p>`;
  }
  if (tab === "issues" && r.summary) t.insertAdjacentHTML("afterbegin", `<div class="analysis-summary">${esc(r.summary)}</div>`);
  if (tab === "changes") {
    t.innerHTML = `<h3>Đề xuất sửa theo từng yêu cầu</h3><p class="muted">Đối chiếu đoạn gốc và nội dung đề xuất. Các quyết định chưa có trong tài liệu cần được xác nhận trước khi áp dụng.</p>` +
      ((r.suggested_changes || []).map(c => `<article class="change-card"><h4>${esc(c.requirement_id)} ${c.needs_confirmation ? '· Cần xác nhận' : '· Làm rõ cách diễn đạt'}</h4><strong>Đoạn gốc</strong><blockquote>${esc(c.original)}</blockquote><strong>Đề xuất thay thế / bổ sung</strong><blockquote class="proposed">${esc(c.proposed)}</blockquote><p><strong>Lý do:</strong> ${esc(c.reason)}</p></article>`).join("") || '<p>Báo cáo này chưa có đề xuất sửa theo từng đoạn. Phân tích lại bằng prompt mới để tạo đề xuất có đối chiếu.</p>');
  }
  if (tab === "rewrite") {
    const cases = r.test_cases || [];
    t.insertAdjacentHTML("afterbegin", r.summary ? `<div class="analysis-summary">${esc(r.summary)}</div>` : "");
    t.insertAdjacentHTML("beforeend", `<h3>Phạm vi và độ bao phủ</h3>${(r.coverage_notes || []).map(n => `<p>${esc(n)}</p>`).join("") || '<p class="muted">Chưa có đánh giá độ bao phủ chi tiết trong báo cáo này.</p>'}<h3>Test case chi tiết (${cases.length})</h3>` + cases.map(c => `<article class="test-case"><h4>${esc(c.id)} · ${esc(c.title)}</h4><span class="pill">${esc(c.requirement_id)} · ${esc(c.category)} · ${esc(c.priority)}</span><p><strong>Tiền điều kiện:</strong> ${esc(c.preconditions)}</p><p><strong>Dữ liệu:</strong> ${esc(c.data)}</p><ol>${c.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol><p><strong>Kết quả mong đợi:</strong> ${esc(c.expected)}</p></article>`).join("") + (cases.length ? "" : '<p class="muted">Chế độ cục bộ chỉ tạo khung bằng luật. Chọn nhà cung cấp AI và phân tích lại để nhận test case theo nghiệp vụ.</p>'));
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
  if (!current) return;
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
    editor.value = plan.markdown || renderTestPlanMarkdown(plan, report);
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
      if (!current) return;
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
