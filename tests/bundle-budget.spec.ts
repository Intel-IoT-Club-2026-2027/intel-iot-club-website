import { test, expect } from "@playwright/test";
import { mkdtemp, mkdir, writeFile, rm, readFile, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { BUDGETS, analyzeBuild, initialScripts, formatReport } from "../scripts/lib/bundle-budget.mjs";

let directory: string;
const common = "static/chunks/common.js";
const extra = "static/chunks/extra.js";
const script = path.resolve("scripts/check-bundle-budget.mjs");
const tag = (file: string) => `<script src="/_next/${file}" async></script>`;

async function json(file: string, value: unknown) {
  await writeFile(path.join(directory, file), JSON.stringify(value));
}

test.beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "bundle-budget-"));
  await mkdir(path.join(directory, "static/chunks"), { recursive: true });
  await mkdir(path.join(directory, "server/app"), { recursive: true });
  await json("build-manifest.json", { rootMainFiles: [common] });
  await json("server/app-paths-manifest.json", { "/page": "app/page.js", "/about/page": "app/about/page.js" });
  await json("prerender-manifest.json", { routes: { "/": {}, "/about": {} } });
  await writeFile(path.join(directory, common), "const shared = 'shared';");
  await writeFile(path.join(directory, extra), "console.log('route');");
  await writeFile(path.join(directory, "server/app/index.html"), tag(common) + tag(extra) + tag(extra));
  await writeFile(path.join(directory, "server/app/about.html"), tag(common));
});
test.afterEach(async () => { await rm(directory, { recursive: true, force: true }); });

test("deduplicates chunks and charges shared chunks only once", async () => {
  const rows = await analyzeBuild(directory);
  const sharedBytes = gzipSync("const shared = 'shared';").length;
  const pageBytes = gzipSync("console.log('route');").length;
  expect(rows.find(row => row.route === "/" && row.metric === "Page-specific")?.bytes).toBe(pageBytes);
  expect(rows.find(row => row.route === "/about")?.bytes).toBe(0);
  expect(rows[0].files).toEqual([common]);
  expect(rows[0].bytes).toBe(sharedBytes);
  expect(rows.find(row => row.route === "/" && row.metric === "Total first load")?.bytes).toBe(sharedBytes + pageBytes);
  expect(rows.find(row => row.route === "/about" && row.metric === "Total first load")?.bytes).toBe(sharedBytes);
});

test("exact limits pass; one byte over fails", async () => {
  const baseline = await analyzeBuild(directory);
  const shared = baseline[0].bytes;
  const page = baseline.find(row => row.route === "/")!.bytes;
  const total = shared + page;
  expect((await analyzeBuild(directory, { shared, page, total })).every(row => row.status === "PASS")).toBe(true);
  for (const [key, metric] of [["shared", "Shared"], ["page", "Page-specific"], ["total", "Total first load"]] as const) {
    const limits = { shared, page, total };
    limits[key] -= 1;
    const failed = (await analyzeBuild(directory, limits)).filter(row => row.status === "FAIL");
    expect(failed).toHaveLength(1);
    expect(failed[0].metric).toBe(metric);
  }
});

test("budgets and report use 1024-byte units for all three measurements", () => {
  expect(BUDGETS).toEqual({ shared: 204800, page: 51200, total: 256000 });
  const report = formatReport([{ route: "/", metric: "Total first load", bytes: 1024, limit: BUDGETS.total, status: "PASS" }]);
  expect(report).toContain("| / | Total first load | 1.00 | 250.00 | PASS |");
});

test("measures individually gzipped payloads rather than raw disk bytes", async () => {
  const content = "const repeated = 'compressible';\n".repeat(20_000);
  expect(Buffer.byteLength(content)).toBeGreaterThan(BUDGETS.total);
  await writeFile(path.join(directory, extra), content);
  const rows = await analyzeBuild(directory);
  expect(rows.find(row => row.route === "/" && row.metric === "Page-specific")?.bytes).toBe(gzipSync(content).length);
  expect(rows.every(row => row.status === "PASS")).toBe(true);
});

test("reads quoted script attributes, ignores nomodule and inline scripts", () => {
  expect(initialScripts(`<script>void 0</script><script nomodule src="/_next/static/legacy.js"></script><script defer src='/_next/${common}?v=1'></script>`)).toEqual([common]);
  expect(() => initialScripts("<html></html>")).toThrow("No initial");
  expect(() => initialScripts('<script src="https://external.test/a.js"></script>')).toThrow("Unaccounted");
});

test("fails on malformed or missing manifest data", async () => {
  await writeFile(path.join(directory, "build-manifest.json"), "{");
  await expect(analyzeBuild(directory)).rejects.toThrow("Cannot read");
  await json("build-manifest.json", {});
  await expect(analyzeBuild(directory)).rejects.toThrow("Unsupported build manifest");
  await rm(path.join(directory, "build-manifest.json"));
  await expect(analyzeBuild(directory)).rejects.toThrow("Cannot read");
});

test("fails on missing chunks and runtime/HTML mismatches", async () => {
  await rm(path.join(directory, extra));
  await expect(analyzeBuild(directory)).rejects.toThrow();
  await writeFile(path.join(directory, "server/app/about.html"), tag("static/chunks/unexpected.js"));
  await expect(analyzeBuild(directory)).rejects.toThrow("Manifest runtime chunk missing");
});

test("rejects empty and unsupported dynamic route sets", async () => {
  await json("server/app-paths-manifest.json", {});
  await expect(analyzeBuild(directory)).rejects.toThrow("No public page routes");
  await json("server/app-paths-manifest.json", { "/blog/[slug]/page": "app/blog/[slug]/page.js" });
  await expect(analyzeBuild(directory)).rejects.toThrow("Unsupported non-prerendered route");
});

test("rejects chunks symlinked outside static output", async () => {
  await rm(path.join(directory, extra));
  try {
    await symlink(path.join(directory, "build-manifest.json"), path.join(directory, extra));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "EPERM" || code === "EACCES" || code === "ENOTSUP") {
      test.skip(true, "symlink creation is restricted in this environment");
    }
    throw error;
  }
  await expect(analyzeBuild(directory)).rejects.toThrow("Chunk escapes");
});

test("CLI prints and appends a plain Markdown summary, returning success", async () => {
  const summary = path.join(directory, "summary.md");
  await writeFile(summary, "Existing summary\n");
  const result = spawnSync(process.execPath, [script, "--build-dir", directory], {
    env: { ...process.env, GITHUB_STEP_SUMMARY: summary }, encoding: "utf8",
  });
  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain("PASS");
  const markdown = await readFile(summary, "utf8");
  expect(markdown).toContain("Existing summary");
  expect(markdown).toContain("| Shared initial JS |");
  expect(markdown).toContain("Page-specific");
  expect(markdown).toContain("Total first load");
  expect(markdown).toContain("1 kB = 1024 bytes");
  expect(markdown).not.toContain("\u001b");
  expect(formatReport(await analyzeBuild(directory), true)).toContain("\u001b[32mPASS");
});

test("CLI exits 1 and writes the failure table when a budget is exceeded", async () => {
  const { randomBytes } = await import("node:crypto");
  await writeFile(path.join(directory, extra), randomBytes(60_000));
  const summary = path.join(directory, "summary.md");
  const result = spawnSync(process.execPath, [script, "--build-dir", directory], {
    env: { ...process.env, GITHUB_STEP_SUMMARY: summary }, encoding: "utf8",
  });
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("FAIL");
  expect(await readFile(summary, "utf8")).toContain("FAIL");
});

test("CLI fails explicitly for an absent build", () => {
  const result = spawnSync(process.execPath, [script, "--build-dir", path.join(directory, "missing")], { encoding: "utf8" });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("Bundle budget check failed");
});
