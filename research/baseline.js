import fs from "node:fs";
import { createHash } from "node:crypto";
import { localAnalyze } from "../core.js";

process.chdir(import.meta.dirname);
const stories = JSON.parse(fs.readFileSync("stories.json", "utf8"));
const hash = text => createHash("sha256").update(text).digest("hex");
const predictions = {};
for (const [id, text] of Object.entries(stories)) {
  predictions[id] = localAnalyze(text).validation_issues
    .filter(issue => issue.type === "Ambiguity")
    .map(issue => issue.word);
}
const snapshot = JSON.stringify({
  dataset: hash(JSON.stringify(stories)),
  engine: hash(fs.readFileSync("../core.js", "utf8").replaceAll("\r\n", "\n")),
  predictions,
}, null, 2);
const file = "baseline.json";
if (!fs.existsSync(file)) fs.writeFileSync(file, snapshot, {flag:"wx"});
if (fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== snapshot)
  throw Error("Baseline changed. Preserve the frozen version and document any new run.");
console.log("Ambiguity baseline:", Object.keys(predictions).length, "stories");
