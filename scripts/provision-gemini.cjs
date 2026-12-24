const { app, safeStorage } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

app.setName("ReqTestAI");

let input = process.env.REQTESTAI_PROVISION_GEMINI || "";
const verifyOnly = process.argv.includes("--verify");
async function provision() {
  await app.whenReady();
  const target = path.join(app.getPath("userData"), "api-keys.bin");
  if (verifyOnly) {
    if (!fs.existsSync(target)) throw new Error("Chưa có Gemini key đã lưu.");
    const decrypted = await safeStorage.decryptStringAsync(fs.readFileSync(target));
    const stored = JSON.parse(decrypted.result);
    if (!stored.gemini) throw new Error("Kho khóa chưa có Gemini key.");
    console.log("Đã xác minh Gemini key được mã hóa trong kho ReqTestAI.");
    return app.quit();
  }
  const key = input.trim();
  if (!key) throw new Error("Gemini key trống.");
  if (!(await safeStorage.isAsyncEncryptionAvailable()))
    throw new Error("Kho mã hóa Windows chưa sẵn sàng.");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(
    target,
    await safeStorage.encryptStringAsync(JSON.stringify({ gemini: key })),
  );
  console.log("Gemini key đã được mã hóa và lưu cho ReqTestAI.");
  app.quit();
}
const finish = () => provision().catch((error) => {
  console.error(error.message);
  app.exit(1);
});
if (input || verifyOnly) finish();
else {
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => (input += chunk));
  process.stdin.on("end", finish);
}
