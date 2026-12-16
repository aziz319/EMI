const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit, devices } = require("playwright");

const bundle = path.resolve(__dirname, "..", "dist", "web");
const fileURL = pathToFileURL(path.join(bundle, "index.html")).href;
const appOrigin = "http://localhost:4173";

async function check(name, engine, device, useFile) {
  const browser = await engine.launch();
  try {
    // WebKit's offline switch also blocks intercepted loopback navigation.
    // Its test permits only bundled files served at the app origin below.
    const emulateOffline = engine !== webkit;
    const context = await browser.newContext({ ...device, offline: emulateOffline });
    const requests = [];
    const failures = [];
    await context.route(/^https?:\/\//, async (route) => {
      const url = new URL(route.request().url());
      if (!useFile && url.origin === appOrigin) {
        const asset = path.join(bundle, url.pathname === "/" ? "index.html" : url.pathname);
        await route.fulfill({ path: asset });
        return;
      }
      requests.push(url.href);
      await route.abort();
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => failures.push(error.message));
    await page.goto(useFile ? fileURL : appOrigin);
    if (emulateOffline) assert.equal(await page.evaluate(() => navigator.onLine), false);
    assert.equal(await page.locator("#login-view").evaluate((view) => getComputedStyle(view).display), "flex");
    assert.equal(await page.locator("#app-shell").evaluate((view) => getComputedStyle(view).display), "none");
    for (const sample of ["EMI", "سلام"]) {
      const hasFont = await page.evaluate(async (text) => {
        const fonts = await document.fonts.load('600 16px "Vazirmatn Variable"', text);
        return fonts.some((font) => font.status === "loaded");
      }, sample);
      assert(hasFont, "The bundled Vazirmatn font did not load: " + sample);
    }
    await page.locator("#login-form button[type=submit]").click();
    await page.locator("#app-shell").waitFor({ state: "visible" });
    assert(await page.locator("#app-shell svg.lucide").count() > 0, "No icons rendered");
    assert(await page.evaluate(() => Boolean(window.Chart?.getChart("chart-monthly-trend"))), "No dashboard chart rendered");

    if (device.isMobile) await page.locator("#open-sidebar-btn").click();
    await page.locator('[data-nav="employees"]').click();
    await page.locator("#emp-tbody tr").first().waitFor({ state: "visible" });

    if (device.isMobile) await page.locator("#open-sidebar-btn").click();
    await page.locator('[data-nav="reports"]').click();
    await page.locator("#report-tbody tr").first().waitFor({ state: "visible" });
    if (!device.isMobile) {
      const downloaded = page.waitForEvent("download");
      await page.locator("#export-excel-btn").click();
      const download = await downloaded;
      assert.match(download.suggestedFilename(), /\.csv$/);
      const csv = readFileSync(await download.path(), "utf8");
      assert(csv.trim().split("\n").length > 1, "The exported CSV contained no report rows");
    }

    await page.locator("#theme-toggle-btn").click();
    assert(await page.locator("html").evaluate((html) => html.classList.contains("dark")));
    await page.reload();
    assert(await page.locator("html").evaluate((html) => html.classList.contains("dark")), "Theme did not persist offline");
    assert.deepEqual(requests, [], "Unexpected external requests");
    assert.deepEqual(failures, [], "Uncaught page errors");
    console.log(name + ": offline UI, Arabic and Latin fonts, login, icons, chart, employee list, reporting, and theme persistence passed"
      + (device.isMobile ? "" : ", including CSV export"));
  } finally {
    await browser.close();
  }
}

(async () => {
  await check("Desktop Chromium (file URL)", chromium, devices["Desktop Chrome"], true);
  await check("Android profile (Chromium)", chromium, devices["Pixel 7"], false);
  await check("iPhone profile (WebKit)", webkit, devices["iPhone 13"], false);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
