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
  "# Kết quả tự động trên bộ dữ liệu bổ sung","",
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
  "","[Chi tiết từng lượt](observations.json) · [Cấu hình và thứ tự chạy](primary/manifest.json)",
  "","Kết quả mô tả trên dữ liệu tổng hợp. Chưa có căn cứ so sánh độ chính xác với người chấm.");
lines.push("", "## Kiểm tra tự động theo từng prompt", "",
  "| Prompt | Lượt hợp lệ có testcase | Lượt hợp lệ không có testcase | Testcase trùng trong cùng lượt | Testcase có dấu cần xác nhận |",
  "|---|---:|---:|---:|---:|");
for (const mode of ["zero","few"]) {
  const subset=rows.filter(r=>r.condition===mode && r.status==="valid");
  lines.push("| "+[mode,subset.filter(r=>r.cases>0).length,subset.filter(r=>r.cases===0).length,
    sum(subset,"exactDuplicates"),sum(subset,"reviewFlags")].join(" | ")+" |");
}
lines.push("", "Một bản trùng có cùng tiền điều kiện, dữ liệu, các bước và kết quả mong đợi với một bản trước trong cùng phản hồi. Dấu cần xác nhận được tìm bằng cụm “CẦN XÁC NHẬN” hoặc “NEEDS CONFIRMATION” trong bốn trường này. Việc đánh giá đúng nghiệp vụ, trùng ý và quyết định giữ, sửa, loại cần người rà soát.");
fs.writeFileSync("RESULTS.md",lines.join("\n")+"\n");
console.log(lines.slice(2,8).join("\n"));
