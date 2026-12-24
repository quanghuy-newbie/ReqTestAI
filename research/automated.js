import fs from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { validateFeature, normalizeResult } from "../core.js";
import { katalonBundle } from "../katalon.js";

process.chdir(import.meta.dirname);
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
const {model, stories, schedule} = read("primary/manifest.json");
assert.deepEqual(stories, read("stories.json"));
assert.equal(new Set(schedule.map(x => [x.id,x.condition,x.run].join("-"))).size, 360);
const rows = [];
const packages = new JSZip();
const weights = {clarity:1,measurability:1,completeness:1,determinism:1};
for (const {id,condition,run} of schedule) {
  const name = [id,condition,run].join("-");
  const file = "primary/"+name+".json";
  if (!fs.existsSync(file)) continue;
  const record = read(file);
  assert.deepEqual([record.id,record.condition,record.run],[id,condition,run]);
  const {raw,result,durationMs,date} = record;
  const usage = raw?.usageMetadata;
  const row = {id,condition,run,date,model:raw?.modelVersion,ms:durationMs,
    input:usage?.promptTokenCount,output:usage?.candidatesTokenCount,
    status:record.error || "valid"};
  rows.push(row);
  if (!raw) continue;
  if (!result) {
    try {
      const candidate = raw.candidates[0];
      const parsed = JSON.parse(candidate.content.parts.map(p=>p.text).join(""));
      normalizeResult(parsed,weights);
    } catch (error) {
      row.reason = error.name==="ZodError" ? "schema" :
        error instanceof SyntaxError ? "JSON" : error.message.includes("When") ? "When/Then" : "other";
    }
    continue;
  }
  const ast = validateFeature(result.gherkin_feature);
  assert.deepEqual(normalizeResult(result,weights),result);
  row.score = result.testability_score;
  row.cases = result.test_cases.length;
  const signatures = result.test_cases.map(test=>JSON.stringify([
    test.preconditions,test.data,test.steps,test.expected
  ]));
  row.exactDuplicates = signatures.length-new Set(signatures).size;
  row.reviewFlags = signatures.filter(s=>/CẦN XÁC NHẬN|NEEDS CONFIRMATION/i.test(s)).length;
  row.rewrite = result.improved_requirement;
  row.scenarios = ast.feature.children.flatMap(c=>c.rule?.children || [c]).filter(c=>c.scenario).length;
  row.issues = result.validation_issues.length;
  if (run===1) {
    const guid = createHash("sha256").update(name).digest("hex").slice(0,32)
      .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,"$1-$2-$3-$4-$5");
    const zip = await katalonBundle({id:guid,title:name,input:stories[id],result,created:date});
    const unpacked = await JSZip.loadAsync(zip,{checkCRC32:true});
    assert.equal(await unpacked.file(/\.feature$/)[0].async("string"),result.gherkin_feature);
    packages.file(name+".zip",zip);
  }
}
fs.mkdirSync("../data",{recursive:true});
fs.writeFileSync("../data/Katalon-run1.zip",await packages.generateAsync({type:"nodebuffer"}));
fs.writeFileSync("observations.json",JSON.stringify(rows,null,2));
const sum=(list,k)=>list.reduce((n,x)=>n+x[k],0);
const median=list=>{
  const sorted=list.sort((a,b)=>a-b);
  return sorted.length ? ((sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2).toFixed(2) : "—";
};
const lines=[
  "## Kết quả vận hành theo từng prompt","",
  model+" · "+rows.length+"/360 lượt đã xử lý · "+rows.filter(r=>r.status==="API or network failure").length+" lượt lỗi kết nối hoặc API.",
  "",
  "| Prompt | Phản hồi | Hợp lệ | Lỗi đầu ra | Testcase | Scenario | Token vào | Token ra | Trung vị thời gian (ms) | Số story đủ 3 điểm | Trung vị SD |",
  "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|"
];
for (const condition of ["zero","few"]) {
  const all=rows.filter(r=>r.condition===condition && r.status!=="API or network failure");
  const valid=all.filter(r=>r.status==="valid");
  const deviations=[];
  for(const id of Object.keys(stories)){
    const triple=valid.filter(r=>r.id===id);
    if(triple.length!==3) continue;
    const mean=sum(triple,"score")/3;
    deviations.push(Math.sqrt(triple.reduce((s,r)=>s+(r.score-mean)**2,0)/2));
  }
  lines.push("| "+[condition,all.length,valid.length,all.length-valid.length,sum(valid,"cases"),
    sum(valid,"scenarios"),sum(all,"input"),sum(all,"output"),median(all.map(r=>r.ms)),
    deviations.length,median(deviations)].join(" | ")+" |");
}
lines.push("","Token và thời gian tính trên phản hồi đã lưu, gồm cả đầu ra lỗi. Thời gian gồm xếp hàng, chờ thử lại và kiểm tra kết quả. Khoảng cách giữa các yêu cầu đã thay đổi trong quá trình chạy. Testcase và Scenario chỉ tính trên đầu ra đạt kiểm tra cấu trúc. Mỗi Scenario Outline được đếm một lần. SD là độ lệch chuẩn mẫu của ba điểm cùng story và prompt.",
  "",Object.keys(packages.files).length+" gói Katalon từ lượt 1 đã kiểm tra ZIP và đối chiếu văn bản feature. Các bước Groovy cần ánh xạ với ứng dụng đích. Chưa đo tỷ lệ thực thi hoặc độ bao phủ.",
  "","[Chi tiết từng lượt](observations.json) · [Cấu hình và thứ tự chạy](primary/manifest.json)");
lines.push("", "## Kiểm tra tự động theo từng prompt", "",
  "| Prompt | Lượt hợp lệ có testcase | Lượt hợp lệ không có testcase | Testcase trùng trong cùng lượt | Testcase có dấu cần xác nhận |",
  "|---|---:|---:|---:|---:|");
for (const mode of ["zero","few"]) {
  const subset=rows.filter(r=>r.condition===mode && r.status==="valid");
  lines.push("| "+[mode,subset.filter(r=>r.cases>0).length,subset.filter(r=>r.cases===0).length,
    sum(subset,"exactDuplicates"),sum(subset,"reviewFlags")].join(" | ")+" |");
}
lines.push("", "Một bản trùng có cùng tiền điều kiện, dữ liệu, các bước và kết quả mong đợi với một bản trước trong cùng phản hồi. Dấu cần xác nhận được tìm bằng cụm “CẦN XÁC NHẬN” hoặc “NEEDS CONFIRMATION” trong bốn trường này. Việc đánh giá đúng nghiệp vụ, trùng ý và quyết định giữ, sửa, loại cần người rà soát.");
const overview = [
  "# Kết quả thực nghiệm ReqTestAI",
  "",
  "## Thiết kế và phạm vi",
  "",
  "Đợt thực nghiệm bổ sung sau khi nộp paper dùng 60 user story tiếng Anh do AI hỗ trợ soạn, gồm 20 câu quản lý tài khoản, 20 câu thương mại điện tử và 20 câu đặt phòng. Mỗi story được gửi riêng cho Gemini theo hai cách: zero-shot (không kèm ví dụ) và few-shot (có ví dụ). Mỗi cách chạy ba lần ở nhiệt độ 0,2. Tổng cộng có 360 lượt trên cùng 60 story. Mẫu thí điểm C04 dùng để kiểm tra kết nối và cấu trúc đầu ra, được tính riêng. [Dữ liệu](stories.json) · [Prompt và lịch chạy](primary/manifest.json)",
  "",
  "Ba bảng chấm do nhóm cung cấp qua Claude được dùng để lập mốc đối chiếu: lấy nhãn đa số cho từng loại lỗi và trung bình ba điểm testability cho mỗi story. Điều kiện chấm độc lập, việc người chấm có xem đầu ra Gemini và mức độ giữ nguyên nội dung khi tổng hợp còn cần xác nhận. [Hồ sơ chấm](THUC_NGHIEM.md)",
];
const validRows = rows.filter(r => r.status === "valid");
const caseCount = sum(validRows, "cases");
const withCases = validRows.filter(r => r.cases > 0).length;
const findings = [
  "## Kết luận và giới hạn áp dụng",
  "",
];
if (fs.existsSync("metrics.json") && rows.length === schedule.length) {
  const m = read("metrics.json");
  const fmt = (x, digits = 1) => x.toFixed(digits).replace(".", ",");
  const avg = (mode, field) => m[mode].runs.reduce((total, r) => total + r[field], 0) / m[mode].runs.length;
  const diff = m.pairedBootstrap95.difference;
  overview.push("", "## Tổng quan theo câu hỏi nghiên cứu", "",
    "| Câu hỏi | Zero-shot | Few-shot | Cách đọc |",
    "|---|---:|---:|---|",
    `| RQ1 · Phát hiện lỗi (micro-F1) | ${fmt(100*m.zero.meanMicroF1)}% | ${fmt(100*m.few.meanMicroF1)}% | Trung bình ba lượt. Lượt lỗi được tính là không phát hiện nhãn nào. |`,
    `| RQ2 · Xếp hạng testability (Spearman) | ${fmt(avg("zero","rho"),2)} | ${fmt(avg("few","rho"),2)} | Đo mức tương ứng về thứ tự giữa điểm AI và điểm nhóm chấm. |`,
    `| RQ2 · Sai số điểm testability (MAE, thang 100) | ${fmt(avg("zero","mae"),2)} | ${fmt(avg("few","mae"),2)} | Sai lệch tuyệt đối trung bình trên đầu ra hợp lệ. |`,
    ...[["RQ3 · Số test case sinh được", "cases"], ["RQ3 · Số scenario Gherkin", "scenarios"]].map(([label,key]) =>
      `| ${label} | ${sum(validRows.filter(r=>r.condition==="zero"),key)} | ${sum(validRows.filter(r=>r.condition==="few"),key)} | Cộng dồn ba lượt trên cùng bộ story. |`),
    "", "[Đối chiếu với paper, kết quả từng loại lỗi và đồng thuận giữa ba bảng chấm](DOI_CHIEU.md)");
  findings.push(
    `**Phát hiện lỗi.** Few-shot tăng micro-F1 trung bình ${fmt(100*(m.few.meanMicroF1-m.zero.meanMicroF1))} điểm phần trăm trên bộ này. Khoảng tin cậy bootstrap ghép cặp 95% theo story cho chênh lệch là ${fmt(100*diff.lower)} đến ${fmt(100*diff.upper)} điểm phần trăm. Gộp ba lượt, few-shot bỏ sót ${m.few.pooledFailuresAsEmpty.micro.fn} nhãn lỗi và đưa ra ${m.few.pooledFailuresAsEmpty.micro.fp} cảnh báo ngoài nhãn đa số. Kết quả ủng hộ việc dùng few-shot để lập danh sách vấn đề cho người rà soát. Đối chứng dò từ khóa chỉ phát hiện ${m.ruleBasedAmbiguity.tp}/${m.ruleBasedAmbiguity.tp+m.ruleBasedAmbiguity.fn} story được gắn nhãn mơ hồ; phép đối chứng này chỉ xét một loại lỗi.`,
    "",
    `**Chấm testability.** Hai prompt đều xếp thứ tự các story khá gần với nhóm chấm, nhưng điểm few-shot vẫn lệch trung bình ${fmt(avg("few","mae"),2)}/100. Với một nhóm cần ưu tiên story để đọc lại, thứ hạng cung cấp một tín hiệu hữu ích. Nếu dùng điểm để quyết định một yêu cầu đã đạt ngưỡng hay chưa, sai số này là giới hạn đáng kể. Bảng độ lệch chuẩn bên trên cũng cho thấy điểm cùng một story có thể đổi giữa ba lần chạy.`,
    "");
}
findings.push(
  `**Sinh test case và bản viết lại.** ${withCases}/${validRows.length} phản hồi hợp lệ có ít nhất một test case. ${caseCount} case là tổng qua các lần lặp; cùng hành vi có thể xuất hiện ở nhiều lượt. Phép kiểm tra trùng chỉ so khớp nguyên văn bốn trường trong cùng phản hồi. Chưa có nhãn đánh giá độ đúng nghiệp vụ, bao phủ nhánh, chất lượng bản viết lại hay tỷ lệ giữ/sửa/loại. Vì vậy RQ3 hiện mới có kết quả về sản lượng và cấu trúc đầu ra.`,
  "",
  "**Phạm vi suy rộng.** Mỗi đầu vào là một story tổng hợp. Hiệu quả lọc một SRS dài, chất lượng Test Plan hoàn chỉnh, thời gian tiết kiệm so với tự làm và hiệu quả của bộ quy tắc AI mới đều cần phép đo riêng. Số liệu ở đây mô tả cấu hình prompt đã lưu của đợt bổ sung. Việc tái lập các con số của paper đã nộp cần bộ dữ liệu và phiếu chấm gốc.");
fs.writeFileSync("RESULTS.md",[...overview,"",...lines,"",...findings,""].join("\n"));
console.log(lines.slice(2,8).join("\n"));
