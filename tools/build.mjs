import { copyFile, lstat, mkdir, realpath, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { PROJECT_ROOT, SITE_FILES } from "./site-files.mjs";

const root = await realpath(PROJECT_ROOT);
const output = path.resolve(root, "dist");
// Only replace this checkout's direct dist directory; never follow a junction.
if (path.dirname(output) !== root) throw new Error("Invalid build output path.");
const existing = await lstat(output).catch((error) => {
  if (error.code !== "ENOENT") throw error;
});
if (existing && (!existing.isDirectory() || existing.isSymbolicLink() || await realpath(output) !== output)) {
  throw new Error("dist must be a regular directory inside this checkout.");
}
await rm(output, { recursive: true, force: true });
await mkdir(output);
for (const file of SITE_FILES) {
  const target = path.join(output, file);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(path.join(root, file), target);
}
await writeFile(path.join(output, ".nojekyll"), "");
console.log(`Built ${SITE_FILES.length + 1} static files in dist/ (audio and source bytes unchanged).`);
