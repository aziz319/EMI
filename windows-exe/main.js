const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const { writeFile } = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const entry = path.join(__dirname, "www", "index.html");

ipcMain.handle("emi:save-export", async (event, filename, data) => {
  if (!event.senderFrame || event.senderFrame.parent || event.senderFrame.url !== pathToFileURL(entry).href) {
    throw new Error("Export request must come from the EMI window.");
  }
  if (typeof filename !== "string" || !/^[a-z0-9_-]+\.(csv|json)$/i.test(filename) || typeof data !== "string") {
    throw new Error("Invalid export file.");
  }
  const window = BrowserWindow.fromWebContents(event.sender);
  const { canceled, filePath } = await dialog.showSaveDialog(window, {
    defaultPath: path.join(app.getPath("downloads"), filename),
    filters: [{ name: "EMI export", extensions: [path.extname(filename).slice(1)] }],
  });
  if (canceled || !filePath) return false;
  await writeFile(filePath, data, "utf8");
  return true;
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: "EMI – Employee Management & Salary Distribution System",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile(entry);
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
