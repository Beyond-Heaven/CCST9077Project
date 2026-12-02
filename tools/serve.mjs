import { readFile, realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { parseArgs } from "node:util";
import { PROJECT_ROOT } from "./site-files.mjs";

const { values } = parseArgs({ options: {
  production: { type: "boolean", default: false },
  qa: { type: "boolean", default: false },
  base: { type: "string" },
  port: { type: "string" },
} });
const base = values.base ?? (values.production ? "/ccst9077project/" : "/");
const port = Number(values.port ?? (values.production ? "4174" : "4173"));
if (!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(base)) throw new Error("--base must be a slash-delimited path, e.g. /ccst9077project/");
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid --port");
const root = await realpath(path.join(PROJECT_ROOT, values.production ? "dist" : ".")).catch(() => {
  throw new Error("Site directory is missing. Run node tools/build.mjs before previewing production.");
});
const qaRoot = await realpath(path.join(PROJECT_ROOT, "tests"));
const qaFiles = new Set(["browser-audio.html", "browser-audio.mjs", "browser-layout.html"]);
const mime = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml", ".wav": "audio/wav", ".png": "image/png",
  ".json": "application/json; charset=utf-8", ".md": "text/plain; charset=utf-8",
};
function inside(directory, file) {
  const relative = path.relative(directory, file);
  return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

const server = createServer(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  const fail = (status, message) => {
    response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(message);
  };
  try {
    if (!["GET", "HEAD"].includes(request.method)) return fail(405, "Method not allowed");
    const url = new URL(request.url, "http://127.0.0.1");
    const pathname = decodeURIComponent(url.pathname);
    if (pathname.includes("\\") || pathname.includes("\0") || pathname.split("/").includes("..")) return fail(400, "Invalid path");
    if (base !== "/" && (pathname === "/" || pathname === base.slice(0, -1))) {
      response.writeHead(302, { Location: `${base}${url.search}` });
      return response.end();
    }
    let directory = root;
    let relative;
    if (values.qa && pathname.startsWith("/__checks/")) {
      directory = qaRoot;
      relative = pathname.slice("/__checks/".length);
      if (!qaFiles.has(relative)) return fail(404, "Not found");
    } else {
      if (!pathname.startsWith(base)) return fail(404, "Not found");
      relative = pathname.slice(base.length) || "index.html";
      if (relative.split("/").some((part) => part.startsWith(".") && part !== ".nojekyll")) return fail(404, "Not found");
    }
    const candidate = path.resolve(directory, relative);
    if (!inside(directory, candidate)) return fail(404, "Not found");
    const resolved = await realpath(candidate);
    if (!inside(directory, resolved) || !(await stat(resolved)).isFile()) return fail(404, "Not found");
    const body = await readFile(resolved);
    response.writeHead(200, {
      "Content-Type": mime[path.extname(resolved).toLowerCase()] ?? "application/octet-stream",
      "Content-Length": body.length,
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    if (error instanceof URIError) return fail(400, "Invalid path");
    if (["ENOENT", "ENOTDIR"].includes(error.code)) return fail(404, "Not found");
    console.error(error);
    fail(500, "Local server error");
  }
});
server.listen(port, "127.0.0.1", () => {
  const origin = `http://127.0.0.1:${port}`;
  console.log(`${values.production ? "Production preview" : "Local development"}: ${origin}${base}`);
  if (values.qa) {
    for (const fixture of ["browser-audio.html", "browser-layout.html"]) {
      console.log(`Browser check: ${origin}/__checks/${fixture}?app=${encodeURIComponent(base)}`);
    }
  }
});
