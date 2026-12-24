import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import os from "node:os";
import { writeFile, rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { katalonBundle } from "./katalon.js";
import { buildTestPlan } from "./test-plan.js";
import ExcelJS from "exceljs";
import { z } from "zod";
import {
  dimensions,
  localAnalyze,
  aiAnalyze,
  systemPrompt,
  normalizeResult,
} from "./core.js";
const models = { gemini: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite" };
const rules = await readFile(new URL("./AI_RULES.md", import.meta.url), "utf8");
const rulesVersion = createHash("sha256").update(systemPrompt).update(rules).digest("hex");
function instructionsFor(feature) {
  return [systemPrompt, rules, `Tính năng đang chạy: ${feature}. Áp dụng quy tắc đầu ra tương ứng ở trên.`].join("\n\n");
}
async function runTeam(input, team) {
  const stages = ["Trích xuất văn bản cục bộ"];
  if (!team.gemini)
    return { ...localAnalyze(input.text), stages: [...stages, "Rà soát cục bộ · bản nháp"] };
  const report = await aiAnalyze("gemini", models.gemini, team.gemini, input.text, fetch,
    instructionsFor(input.feature));
  return {
    ...report,
    stages: [...stages, "Gemini · phân tích, thiết kế và rà soát Test Plan"],
    analyst: "gemini",
  };
}
const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.REQTESTAI_DATA || path.join(root, "data");
await mkdir(dataDir, { recursive: true });
const db = new DatabaseSync(path.join(dataDir, "reqtestai.db"));
db.exec(
  "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS analyses (id TEXT PRIMARY KEY, created TEXT NOT NULL, title TEXT NOT NULL, provider TEXT NOT NULL, model TEXT NOT NULL, input TEXT NOT NULL, result TEXT NOT NULL, weights TEXT NOT NULL, review TEXT NOT NULL DEFAULT 'draft', notes TEXT NOT NULL DEFAULT '')",
);
db.exec("CREATE TABLE IF NOT EXISTS test_plans (report_id TEXT PRIMARY KEY REFERENCES analyses(id) ON DELETE CASCADE, data TEXT NOT NULL, updated TEXT NOT NULL)");
if (!db.prepare("PRAGMA table_info(analyses)").all().some(c => c.name === "source_name")) db.exec("ALTER TABLE analyses ADD COLUMN source_name TEXT NOT NULL DEFAULT ''");
db.exec("CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY,name TEXT NOT NULL); INSERT OR IGNORE INTO workspaces VALUES ('default','Workspace chính')");
if (!db.prepare("PRAGMA table_info(analyses)").all().some(c=>c.name==="workspace")) db.exec("ALTER TABLE analyses ADD COLUMN workspace TEXT NOT NULL DEFAULT 'default'");
const inputSchema = z
  .object({
    text: z.string().trim().min(15).max(400000),
    title: z.string().trim().max(120).default("Untitled requirement"),
    workspace: z.string().default("default"),
    automatic: z.boolean().default(false),
    feature: z.enum(["workspace", "plan", "katalon"]).default("workspace"),
    credentials: z.object({ gemini: z.string().optional() }).default({}),
    sourceName: z.string().max(300).default(""),
    provider: z
      .enum(["local", "gemini"])
      .default("local"),
    model: z.string().trim().max(100).default(""),
    apiKey: z.string().max(500).optional(),
    weights: z
      .object(
        Object.fromEntries(
          dimensions.map((k) => [k, z.number().min(0).max(10)]),
        ),
      )
      .default({
        clarity: 1,
        measurability: 1,
        completeness: 1,
        determinism: 1,
      }),
  })
  .refine(
    (x) => dimensions.some((k) => x.weights[k] > 0),
    "Ít nhất một trọng số phải lớn hơn 0.",
  );
const keys = {
  gemini: "GEMINI_API_KEY",
};
function json(res, status, value) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(value));
}
async function readBody(req) {
  let size = 0,
    chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8 * 1024 * 1024) throw new Error("Tệp quá lớn (tối đa 8 MB).");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
// Cheap PDF preflight: use the existing parser first, then invoke Marker only
// when the text layer appears absent or badly extracted. Marker stays optional.
async function markerConvert(data, mode = "fast") {
  const dir = await import("node:fs/promises").then((m) => m.mkdtemp(path.join(os.tmpdir(), "reqtestai-")));
  const file = path.join(dir, "input.pdf");
  try {
    await writeFile(file, data);
    return await new Promise((resolve, reject) => {
      const bin = process.env.MARKER_PYTHON || "python";
      const args = ["-m", "marker.scripts.convert_single", file, "--mode", mode, "--output_format", "markdown", "--stdout"];
      const child = spawn(bin, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
      const out = [], err = []; let bytes = 0;
      child.stdout.on("data", chunk => { bytes += chunk.length; if (bytes <= 12 * 1024 * 1024) out.push(chunk); else child.kill(); });
      child.stderr.on("data", chunk => err.push(chunk));
      const timer = setTimeout(() => child.kill(), 5 * 60 * 1000);
      child.on("error", reject);
      child.on("close", code => { clearTimeout(timer); if (code === 0 && out.length) resolve(Buffer.concat(out).toString("utf8")); else reject(new Error(bytes > 12 * 1024 * 1024 ? "Marker output vượt giới hạn." : "Marker chưa sẵn sàng. Cài marker-pdf vào Python environment để xử lý PDF scan/layout.")); });
    });
  } finally { await rm(dir, { recursive: true, force: true }); }
}
const unpack = (r) => ({
  ...r,
  result: JSON.parse(r.result),
  weights: JSON.parse(r.weights),
});
export const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  const url = new URL(req.url, "http://localhost");
  try {
    if (
      req.method !== "GET" &&
      (req.headers["sec-fetch-site"] === "cross-site" ||
        (req.headers.origin &&
          new URL(req.headers.origin).host !== req.headers.host))
    )
      return json(res, 403, { error: "Yêu cầu khác nguồn bị từ chối." });
    if (url.pathname === "/api/workspaces") {
      if (req.method === "POST") {
        const {name} = z.object({name:z.string().trim().min(1).max(100)}).parse(JSON.parse(await readBody(req)));
        const id=randomUUID();
        db.prepare("INSERT INTO workspaces VALUES (?,?)").run(id,name);
        return json(res,201,{id,name});
      }
      if (req.method === "GET") return json(res,200,db.prepare("SELECT * FROM workspaces ORDER BY rowid").all());
    }
    if (url.pathname === "/api/status")
      return json(res, 200, {
        providers: Object.fromEntries(
          Object.entries(keys).map(([p, k]) => [p, Boolean(process.env[k])]),
        ),
        version: "1.0.1",
      });
    if (url.pathname === "/api/import" && req.method === "POST") {
      const data = await readBody(req);
      const browse = url.searchParams.get("view") === "sections";
      let text;
      if (
        req.headers["content-type"] ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ) {
        text = (await mammoth.extractRawText({ buffer: data })).value;
      } else if (req.headers["content-type"] === "application/pdf") {
        const parser = new PDFParse({ data: new Uint8Array(data) });
        try {
          if (browse) {
            const pages = (await parser.getText()).pages.map(({ num, text }) => ({ page: num, text: text.trim() }));
            return json(res, 200, { pages });
          }
          const info = await parser.getInfo();
          if (info.total > 100)
            throw new Error("PDF vượt 100 trang. Hãy chia nhỏ tài liệu.");
          const extracted = (await parser.getText()).text;
          const clean = extracted.replace(/--\s*\d+ of \d+\s*--/g, "").trim();
          const nonPrintable = clean.replace(/[\p{L}\p{N}\p{P}\p{Z}\p{S}]/gu, "").length;
          const quality = clean.length < 80 || nonPrintable / Math.max(clean.length, 1) > 0.12;
          if (quality) {
            const mode = clean.length < 80 ? "balanced" : "fast";
            try { text = await markerConvert(data, mode); }
            catch (e) { throw new Error(`${e.message} ${clean.length >= 15 ? "Có thể nhập phần text đã trích xuất thủ công." : ""}`); }
            if (text.trim().length < 15) throw new Error("Marker không trích xuất đủ nội dung từ PDF.");
          } else text = clean;
        } finally {
          await parser.destroy();
        }
      } else if (req.headers["content-type"] === "text/plain") {
        text = data.toString("utf8");
      } else return json(res, 415, { error: "Chỉ hỗ trợ PDF, DOCX và TXT." });
      if (browse) return json(res, 200, { pages: [{ page: null, text }] });
      if (text.length > 400000)
        return json(res, 400, {
          error: "Tài liệu vượt 400.000 ký tự. Hãy chia nhỏ theo module để giữ phân tích chính xác.",
        });
      return json(res, 200, { text });
    }
    if (url.pathname === "/api/analyze" && req.method === "POST") {
      const input = inputSchema.parse(
        JSON.parse((await readBody(req)).toString()),
      );
      if (!db.prepare("SELECT id FROM workspaces WHERE id=?").get(input.workspace)) return json(res,404,{error:"Workspace không tồn tại."});
      const team = Object.fromEntries(Object.entries(keys).map(([p,k])=>[p,input.credentials[p] || process.env[k]]));
      const workflow = JSON.stringify({
        version: 4,
        feature: input.feature,
        rulesVersion: team.gemini ? rulesVersion : undefined,
        models: Object.entries(models).filter(([provider]) => team[provider]),
        weights: input.weights,
      });
      if (input.automatic) {
        input.provider = team.gemini ? "gemini" : "local";
        input.model = models[input.provider] || "";
        const cached = db.prepare(
          "SELECT * FROM analyses WHERE workspace=? AND input=? AND source_name=? AND json_extract(result,'$.workflow')=? ORDER BY created DESC LIMIT 1"
        ).get(input.workspace, input.text, input.sourceName, workflow);
        if (cached) return json(res, 200, {...unpack(cached), reused:true});
      }
      const key = input.apiKey || team[input.provider];
      if (input.provider !== "local" && (!key || !input.model))
        return json(res, 400, {
          error: "Cần API key và tên model cho chế độ AI.",
        });
      const start = Date.now();
      const raw = input.automatic ? await runTeam(input,team) :
        input.provider === "local"
          ? localAnalyze(input.text)
          : await aiAnalyze(input.provider, input.model, key, input.text, fetch, instructionsFor(input.feature));
      const result = normalizeResult(raw, input.weights);
      if (input.automatic) {
        result.workflow = workflow;
        if (raw.analyst) {
          input.provider = raw.analyst;
          input.model = models[raw.analyst];
        }
        result.stages = raw.stages;
      }
      result.duration_ms = Date.now() - start;
      result.engine =
        input.provider === "local"
          ? "Rule-based / Draft"
          : "LLM / Review required";
      const id = randomUUID(),
        created = new Date().toISOString();
      db.prepare(
        "INSERT INTO analyses (id,created,title,provider,model,input,result,weights,source_name,workspace) VALUES (?,?,?,?,?,?,?,?,?,?)",
      ).run(
        id,
        created,
        input.title || "Untitled requirement",
        input.provider,
        input.model,
        input.text,
        JSON.stringify(result),
        JSON.stringify(input.weights),
        input.sourceName,input.workspace,
      );
      return json(
        res,
        201,
        unpack(db.prepare("SELECT * FROM analyses WHERE id=?").get(id)),
      );
    }
    if (url.pathname === "/api/history" && req.method === "GET")
      return json(
        res,
        200,
        db
          .prepare(
            "SELECT id,created,title,provider,model,review,result FROM analyses WHERE workspace=? ORDER BY created DESC LIMIT 200",
          )
          .all(url.searchParams.get("workspace") || "default")
          .map((r) => ({
            id: r.id,
            created: r.created,
            title: r.title,
            provider: r.provider,
            model: r.model,
            review: r.review,
            score: JSON.parse(r.result).testability_score,
          })),
      );
    const match = url.pathname.match(/^\/api\/history\/([\w-]+)$/);
    const bundleMatch = url.pathname.match(/^\/api\/katalon\/([\w-]+)$/);
    const planXlsx = url.pathname.match(/^\/api\/test-plan\/([\w-]+)\.xlsx$/);
    if (planXlsx && req.method === "GET") {
      const reportRow = db.prepare("SELECT * FROM analyses WHERE id=?").get(planXlsx[1]);
      if (!reportRow) return json(res,404,{error:"Không tìm thấy báo cáo."});
      const report=unpack(reportRow), saved=db.prepare("SELECT data FROM test_plans WHERE report_id=?").get(planXlsx[1]), plan=saved?JSON.parse(saved.data):buildTestPlan(report);
      const book=new ExcelJS.Workbook(); book.creator="ReqTestAI";
      const add=(name,headers,rows)=>{const s=book.addWorksheet(name);s.addRow(headers);rows.forEach(r=>s.addRow(r));s.getRow(1).font={bold:true,color:{argb:"FFFFFFFF"}};s.getRow(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF1D4ED8"}};s.views=[{state:"frozen",ySplit:1}];s.columns.forEach(c=>c.width=24);};
      add("Test Plan",["Mục","Nội dung"],[["Dự án",plan.metadata.project||report.title],["Phiên bản",plan.metadata.version||"[Chưa điền]"],["Người lập",plan.metadata.author||"[Chưa điền]"],["Người duyệt",plan.metadata.approver||"[Chưa điền]"],["Ngày",plan.metadata.date||"[Chưa điền]"],["Môi trường",plan.environment],["Mục tiêu",plan.objective],["Rủi ro",plan.risk.formula],...plan.strategy.map(x=>["Chiến lược",x]),...plan.entryExit.map(x=>["Tiêu chí",x]),...plan.assumptions.map(x=>["Giả định",x])]);
      add("Traceability",["Yêu cầu","Điểm","Acceptance criteria","Scenario/TC"],plan.traceability.map(x=>[x.requirement,x.score,x.criterion,x.scenario]));
      add("Test Cases",["ID","Yêu cầu","Tiêu đề","Kỹ thuật","Ưu tiên","Loại","Trạng thái","Tiền điều kiện","Dữ liệu","Bước thực hiện","Kết quả mong đợi"],plan.tests.map(x=>[x.id,x.requirement,x.title,x.technique,x.priority,x.type,x.status,x.preconditions||"",x.data||"",(x.steps||[]).join("\n"),x.expected||""]));
      add("Suggested Changes",["Yêu cầu","Đoạn gốc","Đề xuất","Lý do","Cần xác nhận"],(report.result.suggested_changes||[]).map(c=>[c.requirement_id,c.original,c.proposed,c.reason,c.needs_confirmation?"Có":"Không"]));
      add("Schedule",["Hoạt động","Phụ trách","Bắt đầu","Kết thúc","Công sức"],plan.schedule.map(x=>[x.activity,x.owner,x.start,x.end,x.effort]));
      res.writeHead(200,{"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":`attachment; filename="TestPlan-${report.id.slice(0,8)}-${Date.now()}.xlsx"`});return res.end(Buffer.from(await book.xlsx.writeBuffer()));
    }
    const planMatch = url.pathname.match(/^\/api\/test-plan\/([\w-]+)$/);
    if (planMatch) {
      const row = db.prepare("SELECT * FROM analyses WHERE id=?").get(planMatch[1]);
      if (!row) return json(res, 404, { error: "Không tìm thấy báo cáo." });
      if (req.method === "GET") {
        const saved = db.prepare("SELECT data FROM test_plans WHERE report_id=?").get(planMatch[1]);
        return json(res, 200, saved ? JSON.parse(saved.data) : buildTestPlan(unpack(row)));
      }
      if (req.method === "PUT") {
        const payload = z.object({ plan: z.record(z.string(), z.unknown()) }).parse(JSON.parse((await readBody(req)).toString()));
        const now = new Date().toISOString();
        db.prepare("INSERT INTO test_plans(report_id,data,updated) VALUES(?,?,?) ON CONFLICT(report_id) DO UPDATE SET data=excluded.data,updated=excluded.updated").run(planMatch[1], JSON.stringify(payload.plan), now);
        return json(res, 200, { ...payload.plan, updated: now });
      }
    }
    if (bundleMatch && req.method === "GET") {
      const row = db
        .prepare("SELECT * FROM analyses WHERE id=?")
        .get(bundleMatch[1]);
      if (!row) return json(res, 404, { error: "Không tìm thấy báo cáo." });
      const zip = await katalonBundle(unpack(row));
      res.writeHead(200, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="ReqTestAI-Katalon.zip"',
      });
      return res.end(zip);
    }
    if (match) {
      const id = match[1],
        row = db.prepare("SELECT * FROM analyses WHERE id=?").get(id);
      if (!row) return json(res, 404, { error: "Không tìm thấy báo cáo." });
      if (req.method === "GET") return json(res, 200, unpack(row));
      if (req.method === "DELETE") {
        db.prepare("DELETE FROM analyses WHERE id=?").run(id);
        return json(res, 200, { ok: true });
      }
      if (req.method === "PATCH") {
        const v = z
          .object({
            review: z.enum(["draft", "reviewed"]),
            notes: z.string().max(10000),
          })
          .parse(JSON.parse((await readBody(req)).toString()));
        db.prepare("UPDATE analyses SET review=?,notes=? WHERE id=?").run(
          v.review,
          v.notes,
          id,
        );
        return json(
          res,
          200,
          unpack(db.prepare("SELECT * FROM analyses WHERE id=?").get(id)),
        );
      }
    }
    if (req.method === "GET" && !url.pathname.startsWith("/api/")) {
      const files = {
        "/": "index.html",
        "/app.js": "app.js",
        "/style.css": "style.css",
        "/import.css": "import.css",
        "/fonts/PlayfairDisplay.ttf": "fonts/PlayfairDisplay.ttf",
        "/test-plan.js": "test-plan.js",
      };
      const file = files[url.pathname];
      if (file) {
        const fullPath = file === "test-plan.js" ? path.join(root, file) : path.join(root, "public", file);
        res.writeHead(200, {
          "Content-Type": file.endsWith(".ttf") ? "font/ttf" : file.endsWith(".js")
            ? "text/javascript; charset=utf-8"
            : file.endsWith(".css")
              ? "text/css; charset=utf-8"
              : "text/html; charset=utf-8",
        });
        return res.end(await readFile(fullPath));
      }
    }
    json(res, 404, { error: "Không tìm thấy đường dẫn." });
  } catch (e) {
    if (res.headersSent) { res.destroy(); return; }
    const bad = e instanceof z.ZodError || e instanceof SyntaxError;
    json(res, bad ? 400 : 422, {
      error:
        e instanceof z.ZodError
          ? "Dữ liệu không đúng định dạng hoặc nằm ngoài giới hạn."
          : e.message || "Không xử lý được yêu cầu.",
    });
  }
});
server.listen(Number(process.env.PORT ?? 3000), "127.0.0.1", () =>
  console.log(`ReqTestAI ready: http://127.0.0.1:${server.address().port}`),
);
