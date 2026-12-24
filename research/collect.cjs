const { app, safeStorage } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
app.setName("ReqTestAI");
process.chdir(__dirname);

async function collect() {
  await app.whenReady();
  const { aiAnalyze, normalizeResult, systemPrompt } = await import("../core.js");
  const model = "gemini-3.1-flash-lite";
  const key = process.env.GEMINI_API_KEY || JSON.parse((await safeStorage.decryptStringAsync(
    fs.readFileSync(path.join(app.getPath("userData"), "api-keys.bin"))
  )).result).gemini;
  if (!key) throw Error("Missing key");
  const pilot = !process.argv.includes("--main");
  const dir = pilot ? "pilot" : "primary";
  const base = systemPrompt + "\nAnalyze a single English story. Quote evidence. Score 0 for absent, 5 for partial, 10 for sufficient evidence. Return a meaning-preserving English rewrite in improved_requirement. Flag missing rules as questions. Conflict requires incompatible statements in the input.";
  const prompts = {
    zero: base,
    few: base + "\nCalibration examples (defect labels only):\n" +
      "As a member I want my profile to load quickly. => Ambiguity: quickly.\n" +
      "As a buyer I want a discount if my basket meets the minimum spend. => Incompleteness: minimum amount missing.\n" +
      "As a guest I want to cancel at noon. At noon cancellation is free and costs $5. => Conflict: incompatible fees."
  };
  const stories = pilot ? {C04:"As a member I want to sign out so that my session ends. After sign-out the old session token must be rejected."} : JSON.parse(fs.readFileSync("stories.json"));
  const schedule = [];
  for (const id of Object.keys(stories))
    for (const condition of ["zero","few"])
      for (let run=1; run <= (pilot ? 1 : 3); run++) schedule.push({id,condition,run});
  let seed = 20261224;
  for (let i=schedule.length-1; i>0; i--) {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    const j = Math.floor((seed/4294967296)*(i+1));
    [schedule[i],schedule[j]] = [schedule[j],schedule[i]];
  }
  fs.mkdirSync(dir,{recursive:true});
  const manifest = JSON.stringify({model,temperature:0.2,maxOutputTokens:16384,prompts,stories,schedule,
    core:createHash("sha256").update(fs.readFileSync("../core.js","utf8").replaceAll("\r\n","\n")).digest("hex")},null,2);
  const file = dir+"/manifest.json";
  if (!fs.existsSync(file)) fs.writeFileSync(file,manifest);
  if (fs.readFileSync(file,"utf8").replaceAll("\r\n","\n")!==manifest) throw Error("Manifest changed");
  let halted = false;
  let nextRequest = Date.now();
  const log = dir+"/transport.jsonl";
  const exhausted = new Map();
  if(fs.existsSync(log)) {
    for(const line of fs.readFileSync(log,"utf8").trim().split("\n")) {
      const event=JSON.parse(line);
      exhausted.set([event.id,event.condition,event.run].join("-"),event);
    }
  }
  async function collectOne({id,condition,run}) {
    const name = dir+"/"+id+"-"+condition+"-"+run+".json";
    if (fs.existsSync(name)) return;
    const prior=exhausted.get([id,condition,run].join("-"));
    if(prior) {
      fs.writeFileSync(name,JSON.stringify(prior,null,2),{flag:"wx"});
      return;
    }
    const record = {id,condition,run,date:new Date().toISOString(), attempts:[]};
    const start = Date.now();
    async function send(url,options) {
      const body = JSON.parse(options.body);
      body.generationConfig.temperature = 0.2;
      for (let n=0;n<3;n++) {
        const dispatch=Math.max(Date.now(),nextRequest);
        nextRequest=dispatch+4100;
        await new Promise(resolve=>setTimeout(resolve,dispatch-Date.now()));
        const attempt={date:new Date().toISOString()};
        record.attempts.push(attempt);
        let response;
        try {
          response=await fetch(url,{...options,body:JSON.stringify(body),signal:AbortSignal.timeout(120000)});
          attempt.status=response.status;
          if (response.ok) {
            record.raw=await response.clone().json();
            record.status=response.status;
            return response;
          }
          const error=(await response.json().catch(()=>({}))).error;
          attempt.reason=error?.status;
          attempt.quota=error?.details?.flatMap(d=>d.violations?.map(v=>v.quotaId)||[]);
          if (attempt.quota?.some(q=>/day/i.test(q)) || (response.status<500 && response.status!==429)) break;
        } catch (error) {
          attempt.reason=error.name;
        }
        if (n<2) await new Promise(resolve=>setTimeout(resolve,response?.status===429?65000:3000));
      }
      throw Error("Transport failure");
    }
    try {
      const answer = await aiAnalyze("gemini",model,key,stories[id],send,prompts[condition]);
      record.result = normalizeResult(answer,{clarity:1,measurability:1,completeness:1,determinism:1});
    } catch {
      record.error = record.status===200 ? "invalid output" : "API or network failure";
    }
    record.durationMs = Date.now()-start;
    const serialized = JSON.stringify(record,null,2);
    if (serialized.includes(key)) throw Error("Unsafe response");
    if (!record.status) {
      const last=record.attempts.at(-1);
      halted=halted || last.quota?.some(q=>/day/i.test(q)) || [400,401,403,404].includes(last.status);
      fs.appendFileSync(log,JSON.stringify(record)+"\n");
      console.log("Transport failure",name,last);
    }
    fs.writeFileSync(name,serialized,{flag:"wx"});
    console.log(name,record.status,record.error || "valid");
  }
  const queue=schedule.values();
  async function worker() {
    for(const item of queue) {
      if(halted) return;
      await collectOne(item);
    }
  }
  await Promise.all(Array.from({length:pilot?1:6},worker));
  if(halted) throw Error("Collection paused");
}
collect().then(()=>app.quit()).catch(e=>{console.error(e.name); app.exit(1)});
