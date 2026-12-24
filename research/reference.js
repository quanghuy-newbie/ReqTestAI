import fs from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
process.chdir(import.meta.dirname);
const stories=JSON.parse(fs.readFileSync("stories.json"));
const hash=createHash("sha256").update(JSON.stringify(stories)).digest("hex");
const reviews=["R1","R2","R3"].map(reviewer=>{
  const data=JSON.parse(fs.readFileSync(reviewer+".json"));
  assert(data.hash===hash && data.reviewer===reviewer && data.values.experience.trim(),reviewer);
  return data.values;
});
const reference={};
for(const id of Object.keys(stories)){
  const votes=reviews.map(values=>{
    const labels=[0,1,2].map(i=>values[id+"L"+i]);
    assert(labels.every(x=>["0","1"].includes(x)),id);
    if(labels.includes("1")) assert(values[id+"note"].trim(),id);
    const scores=[0,1,2,3].map(i=>values[id+"S"+i]);
    assert(scores.every(x=>x.trim()!=="" && Number(x)>=0 && Number(x)<=10),id);
    return {labels:labels.map(Number),score:scores.reduce((a,x)=>a+Number(x),0)*2.5};
  });
  const labels=["Ambiguity","Incompleteness","Conflict"].filter((_,i)=>votes.reduce((n,v)=>n+v.labels[i],0)>=2);
  reference[id]={labels,score:votes.reduce((n,v)=>n+v.score,0)/3,votes};
}
fs.writeFileSync("reference.json",JSON.stringify(reference,null,2));
