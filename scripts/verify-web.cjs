const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const path = require("node:path");
const { extractFile } = require("@electron/asar");

const [source, packaged, asarPrefix] = process.argv.slice(2);
if (!source || !packaged) {
  throw new Error("Usage: node scripts/verify-web.cjs <source directory> <package directory or ASAR> [ASAR prefix]");
}
for (const entry of readdirSync(source, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const relative = path.relative(source, path.join(entry.parentPath ?? entry.path, entry.name));
  const expected = readFileSync(path.join(source, relative));
  const actual = asarPrefix
    ? extractFile(packaged, path.join(asarPrefix, relative))
    : readFileSync(path.join(packaged, relative));
  assert(actual.equals(expected), "Packaged web asset differs: " + relative);
}
console.log("All staged web files match the packaged files.");
