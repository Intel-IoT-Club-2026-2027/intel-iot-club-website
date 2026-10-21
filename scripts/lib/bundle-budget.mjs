import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";

// Follow the task owner's convention: reported kB means 1,024 bytes.
export const BUDGETS = { shared: 200 * 1024, page: 50 * 1024, total: 250 * 1024 };

async function readJson(filename) {
  try {
    const value = JSON.parse(await readFile(filename, "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("expected an object");
    return value;
  } catch (error) {
    throw new Error(`Cannot read ${filename}: ${error.message}`);
  }
}

/** Parse Next-generated script tags, not arbitrary user-authored HTML. */
export function initialScripts(html) {
  const files = new Set();
  for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = match[1];
    if (/\bnomodule\b/i.test(attrs)) continue;
    const src = /\bsrc\s*=\s*(["'])(.*?)\1/i.exec(attrs)?.[2];
    if (!src) continue;
    const url = new URL(src.replaceAll("&amp;", "&"), "http://build.local");
    if (url.origin !== "http://build.local" || !url.pathname.startsWith("/_next/static/")) {
      throw new Error(`Unaccounted initial script: ${src}`);
    }
    const file = decodeURIComponent(url.pathname.slice("/_next/".length));
    if (!file.endsWith(".js") || file.split("/").includes("..")) throw new Error(`Invalid script path: ${src}`);
    files.add(file);
  }
  if (!files.size) throw new Error("No initial JavaScript found in rendered page");
  return [...files].sort();
}

export async function analyzeBuild(buildDir = ".next", budgets = BUDGETS) {
  const root = await realpath(buildDir);
  const manifest = await readJson(path.join(root, "build-manifest.json"));
  if (!Array.isArray(manifest.rootMainFiles) || !manifest.rootMainFiles.length ||
      !manifest.rootMainFiles.every(file => typeof file === "string" && file.startsWith("static/") && file.endsWith(".js"))) {
    throw new Error("Unsupported build manifest: expected non-empty rootMainFiles");
  }
  const appPaths = await readJson(path.join(root, "server/app-paths-manifest.json"));
  const prerender = await readJson(path.join(root, "prerender-manifest.json"));
  if (!prerender.routes || typeof prerender.routes !== "object") throw new Error("Missing prerender routes");
  const pages = new Map();
  for (const entry of Object.keys(appPaths).sort()) {
    if (!entry.endsWith("/page") || entry === "/_not-found/page" || entry === "/_global-error/page") continue;
    const route = entry.slice(0, -"/page".length).split("/")
      .filter(segment => segment && !/^\(.*\)$/.test(segment)).join("/");
    const pathname = `/${route}`;
    if (route.includes("[") || route.includes("@") || !Object.hasOwn(prerender.routes, pathname)) {
      throw new Error(`Unsupported non-prerendered route ${entry}; add explicit accounting before enabling this route`);
    }
    if (pages.has(pathname)) throw new Error(`Ambiguous route: ${pathname}`);
    const filename = path.join(root, "server/app", route ? `${route}.html` : "index.html");
    const htmlPath = await realpath(filename);
    if (!htmlPath.startsWith(`${root}${path.sep}`)) throw new Error(`Page escapes build directory: ${entry}`);
    pages.set(pathname, initialScripts(await readFile(htmlPath, "utf8")));
  }
  if (!pages.size) throw new Error("No public page routes found; refusing to report a zero-byte build");
  const allPages = [...pages.values()];
  const shared = allPages[0].filter(file => allPages.every(files => files.includes(file)));
  for (const file of manifest.rootMainFiles) {
    if (!shared.includes(file)) throw new Error(`Manifest runtime chunk missing from a page: ${file}`);
  }
  const sizes = new Map();
  for (const file of new Set(allPages.flat())) {
    const filename = await realpath(path.join(root, file));
    if (!filename.startsWith(`${root}${path.sep}static${path.sep}`)) throw new Error(`Chunk escapes static directory: ${file}`);
    sizes.set(file, gzipSync(await readFile(filename)).length);
  }
  const row = (route, metric, files, limit) => {
    const bytes = files.reduce((sum, file) => sum + sizes.get(file), 0);
    return { route, metric, files, bytes, limit, status: bytes <= limit ? "PASS" : "FAIL" };
  };
  return [row("Shared initial JS", "Shared", shared, budgets.shared), ...[...pages].flatMap(([route, files]) => [
    row(route, "Page-specific", files.filter(file => !shared.includes(file)), budgets.page),
    row(route, "Total first load", files, budgets.total),
  ])];
}

export function formatReport(rows, color = false) {
  const escape = value => String(value).replaceAll("|", "\\|").replace(/[\r\n]/g, " ");
  return ["| Route | Measurement | Chunk size (gzip kB) | Budget limit (kB) | Status |",
    "| --- | --- | ---: | ---: | --- |",
    ...rows.map(({ route, metric, bytes, limit, status }) => {
      const label = color ? `\u001b[${status === "PASS" ? 32 : 31}m${status}\u001b[0m` : status;
      return `| ${escape(route)} | ${escape(metric)} | ${(bytes / 1024).toFixed(2)} | ${(limit / 1024).toFixed(2)} | ${label} |`;
    })].join("\n");
}
