import fs from "node:fs";
import {createHash} from "node:crypto";
process.chdir(import.meta.dirname);
const raw = fs.readFileSync("stories.json","utf8");
const hash = createHash("sha256").update(JSON.stringify(JSON.parse(raw))).digest("hex");
for (const reviewer of ["R1","R2","R3"]) {
const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><title>ReqTestAI · ${reviewer}</title>
<style>body{font:16px/1.55 system-ui;background:#f2f5fa;color:#142945;max-width:820px;margin:auto;padding:20px}article,header,details{background:white;border-radius:14px;padding:20px;margin-bottom:16px}header{position:sticky;top:0;box-shadow:0 4px 14px #19304a15}input,select,button,textarea{font:inherit;padding:7px;border:1px solid #acbbd2;border-radius:6px}button{background:#2454ad;color:white;cursor:pointer}input[type=number]{width:54px}label{display:inline-block;margin:5px}textarea{width:96%}small{color:#496280}summary{cursor:pointer}p{margin:8px 0}h2{font-size:18px}</style>
<header><b>ReqTestAI · ${reviewer}</b>　<span id="progress"></span>　<button id="save">Tải bản đang làm</button> <button id="finish">Xuất phiếu hoàn tất</button><br>
<small id="state">Chỉ lưu trên trình duyệt này. Có thể mở lại bản JSON đang làm.</small> <input id="restore" type="file" accept=".json"></header>
<details open><summary><b>Hướng dẫn chấm độc lập</b></summary>
<p>Thống nhất cách chấm qua 6 câu luyện tập trước. Sau đó làm riêng 60 câu, chỉ dùng thông tin trong từng câu. Có thể chọn nhiều lỗi hoặc chọn Không cho cả ba.</p>
<p><b>Mơ hồ</b> có ít nhất hai cách hiểu dẫn đến hành vi khác nhau. <b>Thiếu</b> thiếu dữ kiện cần thiết để quyết định đạt hay trượt. <b>Mâu thuẫn</b> hai quy định không thể cùng đúng trong cùng điều kiện.</p>
<p>Với mỗi lỗi đã chọn, ghi loại lỗi, trích nguyên cụm từ và giải thích. Với thông tin thiếu, trích câu liên quan và nêu điều cần bổ sung.</p>
<p>Chấm từng tiêu chí từ 0 đến 10. 0 khi không có căn cứ, 5 khi đáp ứng một phần nhưng còn thiếu đáng kể, 10 khi đủ rõ để quyết định đạt hay trượt. Dùng các mức giữa tùy mức độ.</p>
<p>Rõ ràng = một cách hiểu. Đo được = có kết quả kiểm tra được. Đầy đủ = đủ vai trò, điều kiện, biên và ngoại lệ cần thiết. Xác định = cùng điều kiện cho cùng kết quả.</p>
</details>
<form id="sheet"><article>Kinh nghiệm phân tích yêu cầu hoặc kiểm thử (ghi thực tế, có thể ghi chưa có)<textarea required name="experience"></textarea></article></form>
<script>
const stories=${raw}, reviewer="${reviewer}", hash="${hash}";
const form=document.querySelector("form"), ids=Object.keys(stories), key=reviewer+hash;
for(const id of ids){
 const box=document.createElement("article");
 const title=document.createElement("h2");
 title.textContent=id+" · "+stories[id];
 box.append(title);
 for(const [i,label] of ["Mơ hồ","Thiếu","Mâu thuẫn"].entries()){
 box.insertAdjacentHTML("beforeend",'<label>'+label+' <select required name="'+id+'L'+i+'"><option value="">—</option><option value="1">Có</option><option value="0">Không</option></select></label>');
 }
 box.insertAdjacentHTML("beforeend",'<textarea placeholder="Trích dẫn và giải thích từng lỗi" name="'+id+'note"></textarea>');
 for(const [i,label] of ["Rõ ràng","Đo được","Đầy đủ","Xác định"].entries()){
 box.insertAdjacentHTML("beforeend",'<label>'+label+' <input required type="number" min="0" max="10" step="any" name="'+id+'S'+i+'"></label>');
 }
 form.append(box);
}
const fields=form.elements;
function snapshot(){return {reviewer,hash,values:Object.fromEntries(new FormData(form))}}
function update(){
 let count=0;
 for(const id of ids){
 const note=fields[id+"note"];
 note.required=[0,1,2].some(i=>fields[id+"L"+i].value==="1");
 note.setCustomValidity(note.required&&!note.value.trim()?"Cần ghi căn cứ cho lỗi":"");
 if([...note.parentElement.querySelectorAll("input,select,textarea")].every(x=>x.validity.valid))count++;
 }
 document.querySelector("#progress").textContent=count+" / 60";
 try{localStorage.setItem(key,JSON.stringify(snapshot()))}catch{document.querySelector("#state").textContent="Hãy tải bản đang làm để giữ tiến độ."}
}
function load(data){
 if(data.hash!==hash||data.reviewer!==reviewer)throw Error();
 for(const item of form.elements)item.value=data.values[item.name]??"";
}
try{if(localStorage.getItem(key))load(JSON.parse(localStorage.getItem(key)))}catch{}
update();
form.oninput=update;
document.querySelector("#restore").onchange=async e=>{
 try{const data=JSON.parse(await e.target.files[0].text());if(confirm("Thay nội dung hiện tại bằng bản đã lưu?")){load(data);update()}}catch{alert("Kiểm tra lại mã phiếu và phiên bản dữ liệu.")}
};
function download(done){
 if(done&&!form.reportValidity())return;
 const link=document.createElement("a");
 link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:"application/json"}));
 link.download=reviewer+(done?"":"-draft")+".json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
document.querySelector("#save").onclick=()=>download(false);
document.querySelector("#finish").onclick=()=>download(true);
</script></html>`;
fs.mkdirSync("review", { recursive: true });
fs.writeFileSync("review/"+reviewer+".html",html);
}
