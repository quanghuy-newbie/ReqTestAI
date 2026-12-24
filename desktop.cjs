const { app, BrowserWindow, dialog, shell, ipcMain, safeStorage } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
let backend;
app.setName("ReqTestAI");
const providerEnv = {
  gemini: "GEMINI_API_KEY",
};
let secretFile;

function applySecrets(values = {}, clearMissing = false) {
  for (const [provider, envName] of Object.entries(providerEnv)) {
    if (values[provider]) process.env[envName] = values[provider];
    else if (clearMissing) delete process.env[envName];
  }
}

async function loadSecrets() {
  if (!(await safeStorage.isAsyncEncryptionAvailable()) || !fs.existsSync(secretFile)) return {};
  try {
    const decrypted = await safeStorage.decryptStringAsync(fs.readFileSync(secretFile));
    return JSON.parse(decrypted.result);
  } catch {
    return {};
  }
}

async function saveSecrets(values) {
  if (!(await safeStorage.isAsyncEncryptionAvailable()))
    throw new Error("Windows không cung cấp kho mã hóa cho ứng dụng này.");
  const updates = Object.fromEntries(
    Object.keys(providerEnv)
      .map((provider) => [provider, String(values[provider] || "").trim()])
      .filter(([, value]) => value),
  );
  const clean = { ...(await loadSecrets()), ...updates };
  fs.writeFileSync(secretFile, await safeStorage.encryptStringAsync(JSON.stringify(clean)));
  applySecrets(clean, true);
  return Object.fromEntries(Object.keys(providerEnv).map((p) => [p, Boolean(clean[p])]));
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) {
      if (w.isMinimized()) w.restore();
      w.focus();
    }
  });
  app.whenReady().then(async () => {
    try {
      process.env.REQTESTAI_DATA ||= path.join(app.getPath("userData"), "data");
      secretFile = path.join(app.getPath("userData"), "api-keys.bin");
      process.env.PORT = "0";
      try {
        process.loadEnvFile(
          path.join(path.dirname(app.getPath("exe")), ".env"),
        );
      } catch {}
      applySecrets(await loadSecrets());
      ipcMain.handle("secrets:status", async () => ({
        available: await safeStorage.isAsyncEncryptionAvailable(),
        providers: Object.fromEntries(
          Object.entries(providerEnv).map(([p, envName]) => [p, Boolean(process.env[envName])]),
        ),
      }));
      ipcMain.handle("secrets:save", (_event, values) => saveSecrets(values || {}));
      ipcMain.handle("secrets:clear", () => {
        if (fs.existsSync(secretFile)) fs.unlinkSync(secretFile);
        applySecrets({}, true);
        return true;
      });
      const { server } = await import("./server.js");
      backend = server;
      if (!server.listening)
        await new Promise((resolve, reject) => {
          server.once("listening", resolve);
          server.once("error", reject);
        });
      const origin = `http://127.0.0.1:${server.address().port}`;
      const w = new BrowserWindow({
        width: 1440,
        height: 980,
        minWidth: 960,
        minHeight: 700,
        backgroundColor: "#f5f7f5",
        title: "ReqTestAI",
        autoHideMenuBar: true,
        webPreferences: {
          preload: path.join(__dirname, "preload.cjs"),
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
        },
      });
      w.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith("https://")) shell.openExternal(url);
        return { action: "deny" };
      });
      w.webContents.on("will-navigate", (e, url) => {
        if (new URL(url).origin !== origin) e.preventDefault();
      });
      try {
        await w.loadURL(origin);
      } catch (error) {
        if (!w.isDestroyed()) throw error;
      }
    } catch (e) {
      dialog.showErrorBox("ReqTestAI không khởi động được", e.message);
      app.quit();
    }
  });
  app.on("window-all-closed", () => {
    backend?.close();
    app.quit();
  });
}
