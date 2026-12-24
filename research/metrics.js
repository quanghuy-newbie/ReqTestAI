import fs from "node:fs";
import {icc,fleiss,pairedBootstrap} from "./agreement.js";
import "./reference.js";
const reference=JSON.parse(fs.readFileSync("reference.json"));
const classes=["Ambiguity","Incompleteness","Conflict"];
const ratio=(a,b)=>b?a/b:null;
function ranks(values){
  return values.map(v=>1+values.filter(x=>x<v).length+(values.filter(x=>x===v).length-1)/2);
}
function spearman(rows){
  const x=ranks(rows.map(r=>r.score)), y=ranks(rows.map(r=>r.predicted));
  const mean=(rows.length+1)/2;
  const covariance=(a,b)=>a.reduce((s,v,i)=>s+(v-mean)*(b[i]-mean),0);
  return ratio(covariance(x,y),Math.sqrt(covariance(x,x)*covariance(y,y)));
}
function detection(rows,labels){
  let tp=0,fp=0,fn=0;
  for(const row of rows) for(const label of labels){
    const actual=row.labels.includes(label);
    const predicted=row.found.includes(label);
    if(actual && predicted) tp++;
    else if(predicted) fp++;
    else if(actual) fn++;
  }
  return {tp,fp,fn,precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),f1:ratio(2*tp,2*tp+fp+fn)};
}
function summarize(rows){
  const perClass=Object.fromEntries(classes.map(c=>[c,detection(rows,[c])]));
  const scores=Object.values(perClass).map(x=>x.f1);
  return {micro:detection(rows,classes),perClass,
    macroF1:scores.includes(null)?null:scores.reduce((s,x)=>s+x,0)/scores.length};
}
await import("./baseline.js");
const {predictions} = JSON.parse(fs.readFileSync("baseline.json"));
const baselineRows = Object.entries(reference).map(([id,ref]) => ({
  labels:ref.labels, found:predictions[id].length ? ["Ambiguity"] : [],
}));
const report={ruleBasedAmbiguity:detection(baselineRows,["Ambiguity"])};
const panel=Object.values(reference).map(ref=>ref.votes);
report.expertICC=icc(panel.map(votes=>votes.map(v=>v.score)));
report.agreement=Object.fromEntries(classes.map((label,i)=>
  [label,fleiss(panel.map(votes=>votes.map(v=>v.labels[i])))]));
const counts={zero:[],few:[]};
function heldOut(rows){
  const human=[], model=[];
  let unresolved=0;
  for(const row of rows) for(let reviewer=0;reviewer<3;reviewer++){
    const others=row.votes.filter((_,j)=>j!==reviewer);
    classes.forEach((label,i)=>{
      if(others[0].labels[i]!==others[1].labels[i]) {
        unresolved++;
        return;
      }
      const labels=others[0].labels[i]?[label]:[];
      human.push({labels,found:row.votes[reviewer].labels[i]?[label]:[]});
      model.push({labels,found:row.found.includes(label)?[label]:[]});
    });
  }
  return {resolved:human.length,unresolved,human:detection(human,classes),model:detection(model,classes)};
}
for(const condition of ["zero","few"]){
  const runs=[], pooled=[];
  for(const run of [1,2,3]){
    const valid=[],all=[];
    for(const [id,ref] of Object.entries(reference)){
      const record=JSON.parse(fs.readFileSync("primary/"+id+"-"+condition+"-"+run+".json"));
      const result=record.result;
      const row={...ref,found:result?.validation_issues.map(issue=>issue.type)??[],predicted:result?.testability_score};
      all.push(row);
      if(result) valid.push(row);
    }
    pooled.push(...all);
    counts[condition].push(all.map(row=>detection([row],classes)));
    runs.push({run,invalid:all.length-valid.length,validOnly:summarize(valid),failuresAsEmpty:summarize(all),
      heldOut:heldOut(all),iccSingle:icc(valid.map(r=>[r.score,r.predicted]))?.single??null,
      rho:spearman(valid),mae:ratio(valid.reduce((s,r)=>s+Math.abs(r.score-r.predicted),0),valid.length)});
  }
  const scores=runs.map(r=>r.failuresAsEmpty.micro.f1);
  report[condition]={runs,pooledFailuresAsEmpty:summarize(pooled),meanMicroF1:scores.includes(null)?null:scores.reduce((s,x)=>s+x,0)/3};
}
report.pairedBootstrap95=pairedBootstrap(counts);
fs.writeFileSync("metrics.json",JSON.stringify(report,null,2));
