import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { PROJECT_ROOT, SITE_FILES } from "./site-files.mjs";

const output = path.join(PROJECT_ROOT, "dist");
async function filesIn(directory, prefix = "") {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = `${prefix}${entry.name}`;
    assert.ok(!entry.isSymbolicLink(), `Unexpected link: ${file}`);
    if (entry.isDirectory()) files.push(...await filesIn(path.join(directory, entry.name), `${file}/`));
    else files.push(file);
  }
  return files.sort();
}

const files = await filesIn(output);
assert.deepEqual(files, [...SITE_FILES, ".nojekyll"].sort(), "Unexpected or missing deployment files");
const contents = new Map();
let bytes = 0;
for (const file of SITE_FILES) {
  const built = await readFile(path.join(output, file));
  assert.ok(built.equals(await readFile(path.join(PROJECT_ROOT, file))), `Build changed bytes: ${file}`);
  contents.set(file, built.toString("utf8"));
  bytes += built.length;
}

// Resolve the actual HTML, CSS, module imports, and module-relative audio URLs.
// The set lookup is case-sensitive even when this check runs on Windows.
function references(file, source) {
  const patterns = file.endsWith(".html") ? [/\b(?:src|href)\s*=\s*["']([^"']+)["']/g]
    : file.endsWith(".css") ? [/url\(\s*["']?([^\s"')]+)["']?\s*\)/g]
    : /\.m?js$/.test(file) ? [
      /\b(?:import|export)\s+(?:[^;"']*?\s+from\s+)?["']([^"']+)["']/g,
      /new\s+URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url\s*\)/g,
    ] : [];
  return patterns.flatMap((pattern) => Array.from(source.matchAll(pattern), (match) => match[1]));
}

const knownFiles = new Set(files);
for (const prefix of ["/ccst9077project/", "/CCST9077Project/"]) {
  const base = new URL(prefix, "https://pages-check.invalid");
  let checked = 0;
  for (const [file, source] of contents) {
    for (const reference of references(file, source)) {
      if (/^(?:https?:|data:|#)/i.test(reference)) continue;
      assert.ok(reference.startsWith("./") || reference.startsWith("../"), `${file}: use a relative URL: ${reference}`);
      const target = new URL(reference, new URL(file, base));
      assert.ok(target.pathname.startsWith(prefix), `${file}: URL escaped project path: ${reference}`);
      const relative = decodeURIComponent(target.pathname.slice(prefix.length));
      assert.ok(knownFiles.has(relative), `${file}: missing file or incorrect case: ${reference}`);
      checked++;
    }
  }
  assert.ok(checked >= 10, "No meaningful asset graph was checked");
  console.log(`PASS ${prefix}: ${checked} relative references resolve with exact filename case.`);
}
console.log(`PASS ${files.length} deployment files, ${(bytes / 1024 / 1024).toFixed(2)} MiB; all copies byte-identical.`);
