const { execFileSync } = require("node:child_process");
const { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const targets = {
  web: "dist/web",
  windows: "windows-exe/www",
  android: "android-apk/www",
  ios: "ios-ipa/www",
};
const target = process.argv[2] ?? "web";
if (!Object.hasOwn(targets, target)) {
  throw new Error("Choose a web build target: web, windows, android, or ios.");
}

const sourcePath = path.join(root, "www", "index.html");
const source = readFileSync(sourcePath, "utf8");
const tailwindBlock = /  <script src="https:\/\/cdn\.tailwindcss\.com\/[^"]+"><\/script>\r?\n  <script>\r?\n    tailwind\.config = (\{[\s\S]+?\r?\n    \});\r?\n  <\/script>/;
const tailwindConfig = source.match(tailwindBlock)?.[1];
if (!tailwindConfig) throw new Error("The Tailwind CDN configuration was not found in www/index.html.");

const html = source
  .replace(/^  <link [^\r\n]+https:\/\/fonts\.(?:googleapis|gstatic)\.com[^\r\n]*\r?\n/gm, "")
  .replace(tailwindBlock, '  <link rel="stylesheet" href="./assets/vazirmatn.css" />\n  <link rel="stylesheet" href="./assets/tailwind.css" />')
  .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/chart\.js@[^"]+/, "./assets/chart.js")
  .replace(/https:\/\/unpkg\.com\/lucide@[^"]+/, "./assets/lucide.js")
  .replaceAll("Vazirmatn", "Vazirmatn Variable");

if (/<(?:script|link|img)\b[^>]*(?:src|href)\s*=\s*["'](?:https?:)?\/\//i.test(html)) {
  throw new Error("The packaged HTML still references an external asset.");
}

const output = path.join(root, targets[target]);
mkdirSync(path.dirname(output), { recursive: true });
const temp = mkdtempSync(path.join(path.dirname(output), ".web-"));

try {
  const bundle = path.join(temp, "www");
  const assets = path.join(bundle, "assets");
  mkdirSync(assets, { recursive: true });
  writeFileSync(path.join(bundle, "index.html"), html);

  const input = path.join(temp, "input.css");
  const config = path.join(temp, "tailwind.cjs");
  writeFileSync(input, "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n");
  writeFileSync(config, "module.exports = { ...(" + tailwindConfig + "), content: [" + JSON.stringify(sourcePath) + "] };\n");
  execFileSync(process.execPath, [
    require.resolve("tailwindcss/lib/cli.js"), "-i", input, "-c", config,
    "-o", path.join(assets, "tailwind.css"), "--minify",
  ], { stdio: "inherit" });

  const modules = path.join(root, "node_modules");
  const font = path.join(modules, "@fontsource-variable", "vazirmatn");
  const fontCss = readFileSync(path.join(font, "index.css"), "utf8");
  const fonts = [...new Set(Array.from(fontCss.matchAll(/url\(\.\/files\/([^)"']+)\)/g), (match) => match[1]))];
  if (!fonts.length) throw new Error("Vazirmatn's stylesheet did not reference any font files.");
  mkdirSync(path.join(assets, "files"));
  for (const file of fonts) {
    copyFileSync(path.join(font, "files", file), path.join(assets, "files", file));
  }
  writeFileSync(path.join(assets, "vazirmatn.css"), fontCss);
  copyFileSync(path.join(modules, "chart.js", "dist", "chart.umd.js"), path.join(assets, "chart.js"));
  copyFileSync(path.join(modules, "lucide", "dist", "umd", "lucide.min.js"), path.join(assets, "lucide.js"));

  const licenses = path.join(assets, "licenses");
  mkdirSync(licenses);
  for (const [name, directory] of [
    ["vazirmatn", font],
    ["chart.js", path.join(modules, "chart.js")],
    ["lucide", path.join(modules, "lucide")],
    ["tailwindcss", path.join(modules, "tailwindcss")],
  ]) {
    const license = readdirSync(directory).find((file) => /^(license|licence|ofl)(\..+)?$/i.test(file));
    if (!license) throw new Error("Missing license for " + name);
    copyFileSync(path.join(directory, license), path.join(licenses, name + ".txt"));
  }

  rmSync(output, { recursive: true, force: true });
  renameSync(bundle, output);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
