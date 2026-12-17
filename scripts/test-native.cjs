const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { mkdtempSync, readFileSync, readdirSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
const { _electron, chromium } = require("playwright");

const [platform, executable] = process.argv.slice(2);
const desktop = platform === "windows";
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" }).trim();

async function waitForAndroidPage() {
  const pid = adb("shell", "pidof", "-s", "af.emi.payroll");
  assert(pid, "Android app did not start");
  adb("forward", "tcp:9222", "localabstract:webview_devtools_remote_" + pid);
  return chromium.connectOverCDP("http://127.0.0.1:9222", { noDefaults: true });
}

async function click(page, selector) {
  const button = page.locator(selector);
  await button.waitFor({ state: "visible" });
  if (desktop) await button.click();
  else await button.evaluate((element) => element.click());
}

async function checkDownload(page, selector, pattern, validate, exportDir) {
  if (desktop) {
    await click(page, selector);
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const file = readdirSync(exportDir).find((name) => pattern.test(name));
      if (file) {
        validate(readFileSync(path.join(exportDir, file), "utf8"));
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    assert.fail("Windows did not save a file matching " + pattern);
  } else {
    await click(page, selector);
    for (let attempt = 0; attempt < 15; attempt += 1) {
      let files = [];
      try {
        files = adb("shell", "run-as", "af.emi.payroll", "ls", "-1", "cache/emi-exports").split("\n");
      } catch (error) {
        if (!String(error.stderr).includes("No such file or directory")) throw error;
      }
      const file = files.find((name) => pattern.test(name));
      const chooser = adb("shell", "dumpsys", "activity", "activities")
        .split("\n").some((line) => /(?:topResumedActivity|mResumedActivity).*ChooserActivity/.test(line));
      if (file && chooser) {
        validate(adb("shell", "run-as", "af.emi.payroll", "cat", "cache/emi-exports/" + file));
        adb("shell", "input", "keyevent", "4");
        await new Promise((resolve) => setTimeout(resolve, 900));
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    assert.fail("Android did not open the share sheet with a file matching " + pattern);
  }
}

async function checkApp(page, exportDir) {
  page.setDefaultTimeout(12000);
  if (desktop) {
    await page.context().setOffline(true);
    await page.reload();
    assert.equal(await page.evaluate(() => navigator.onLine), false);
  } else {
    assert.equal(adb("shell", "settings", "get", "global", "airplane_mode_on"), "1");
  }

  await click(page, "#login-form button[type=submit]");
  await page.locator("#app-shell").waitFor({ state: "visible" });
  assert(await page.evaluate(() => {
    const chart = window.Chart?.getChart("chart-monthly-trend");
    return chart?.canvas.width > 0 && chart?.data.datasets.length > 0;
  }), "Dashboard chart did not render");
  console.log(platform + ": offline launch, sign-in and dashboard chart passed");

  async function navigate(view) {
    if (await page.locator("#open-sidebar-btn").isVisible()) {
      await click(page, "#open-sidebar-btn");
    }
    await click(page, '[data-nav="' + view + '"]');
  }
  const failures = [];
  await navigate("reports");
  await page.locator("#report-tbody tr").first().waitFor({ state: "visible" });
  console.log(platform + ": offline report rendered");
  try {
    await checkDownload(page, "#export-excel-btn", /\.csv$/, (csv) => {
      assert(csv.trim().split("\n").length > 1, "CSV contains no report rows");
    }, exportDir);
    console.log(platform + ": offline CSV export passed");
  } catch (error) {
    failures.push(error);
  }

  await navigate("audit");
  try {
    await checkDownload(page, "#export-json-backup-btn", /^emi_payroll_backup_.*\.json$/, (json) => {
      const backup = JSON.parse(json);
      assert(backup.employees.length > 0 && backup.payroll.length > 0, "JSON backup contains no records");
    }, exportDir);
    console.log(platform + ": offline JSON export passed");
  } catch (error) {
    failures.push(error);
  }
  if (failures.length) throw new AggregateError(failures, platform + " offline exports failed");
}

(async () => {
  if (desktop) {
    const app = await _electron.launch({ executablePath: executable });
    const exportDir = mkdtempSync(path.join(tmpdir(), "emi-native-"));
    try {
      await app.evaluate(({ dialog }, directory) => {
        dialog.showSaveDialog = async (_window, options) => ({
          canceled: false,
          filePath: directory + "\\" + options.defaultPath.split(/[\\/]/).pop(),
        });
      }, exportDir);
      await checkApp(await app.firstWindow(), exportDir);
    } finally {
      await app.close();
      rmSync(exportDir, { recursive: true, force: true });
    }
  } else if (platform === "android") {
    const browser = await waitForAndroidPage();
    try {
      const pages = browser.contexts()[0].pages();
      const page = pages.find((item) => item.url().startsWith("https://localhost")) ?? pages[0];
      assert(page, "Android WebView did not expose a page");
      await checkApp(page);
    } finally {
      await browser.close();
    }
  } else {
    throw new Error("Specify windows or android.");
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
