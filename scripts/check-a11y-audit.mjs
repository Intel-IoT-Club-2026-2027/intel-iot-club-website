#!/usr/bin/env node
import { appendFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const escape = value => String(value).replaceAll("|", "\\|").replaceAll("\n", " ");

// Also used as a Playwright reporter so the CLI and pnpm test:a11y agree.
export default class AccessibilityReporter {
  rows = new Map();
  started = 0;
  ended = 0;
  errors = [];

  onError(error) {
    this.errors.push(error.message ?? String(error));
  }

  onBegin(_config, suite) {
    if (process.argv.includes("--list")) return;
    for (const test of suite.allTests()) {
      if (test.location.file.endsWith("a11y-audit.spec.ts")) {
        this.rows.set(test.id, { route: test.title, status: "NOT RUN", violations: [], errors: [] });
      }
    }
  }

  onTestBegin(test) {
    if (this.rows.has(test.id) && !this.started) this.started = Date.now();
  }

  onTestEnd(test, result) {
    const row = this.rows.get(test.id);
    if (!row) return;
    this.ended = Date.now();
    const report = result.attachments.find(item => item.name === "a11y-audit");
    if (report?.body) Object.assign(row, JSON.parse(report.body.toString()));
    row.status = result.status === "passed" && report && !row.violations.length ? "PASS" : "FAIL";
    row.errors = result.errors.map(error => error.message ?? String(error));
  }

  async onEnd(result) {
    if (!this.rows.size && !this.errors.length) return;
    const elapsed = this.started ? ((this.ended || Date.now()) - this.started) / 1000 : 0;
    const lines = ["## Accessibility audit", "", "| Route | Violations (Crit/Ser/Mod/Minor) | Status |", "| :--- | :--- | :--- |"];
    for (const row of this.rows.values()) {
      const counts = ["critical", "serious", "moderate", "minor"].map(impact => row.violations.filter(v => v.impact === impact).length);
      lines.push(`| ${escape(row.route)} | ${counts.join(" / ")} | ${row.status} |`);
    }
    lines.push("", `Audit duration: ${elapsed.toFixed(1)}s (limit: under 120s).`, "");
    for (const row of this.rows.values()) {
      for (const violation of row.violations) {
        lines.push(`- ${row.route}: ${violation.id} (${violation.impact ?? "unknown"}) — ${violation.helpUrl}`);
        for (const node of violation.nodes) lines.push(`  - ${escape(node.target.join(", "))}: ${escape(node.failureSummary ?? violation.description)}`);
      }
      if (row.status !== "PASS" && !row.violations.length) lines.push(...row.errors.map(error => `- ${escape(row.route)}: ${escape(error)}`));
    }
    lines.push(...this.errors.map(error => `- Audit error: ${escape(error)}`));
    const failed = this.errors.length > 0 || elapsed >= 120 || [...this.rows.values()].some(row => row.status !== "PASS");
    if (elapsed >= 120) lines.push("FAIL: the audit exceeded its 120-second budget.");
    const markdown = lines.join("\n") + "\n";
    console.log(markdown);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown);
    if (failed || result.status !== "passed") return { status: "failed" };
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== "--base-url")) {
    console.error("Usage: node scripts/check-a11y-audit.mjs [--base-url http://127.0.0.1:3000]");
    process.exitCode = 1;
  } else {
    const require = createRequire(import.meta.url);
    const child = spawn(process.execPath, [require.resolve("@playwright/test/cli"), "test", "tests/a11y-audit.spec.ts"], {
      cwd: root,
      stdio: "inherit",
      env: { ...process.env, ...(args[1] ? { A11Y_BASE_URL: args[1] } : {}) },
    });
    child.on("error", error => { console.error(error); process.exitCode = 1; });
    child.on("exit", code => { process.exitCode = code === 0 ? 0 : 1; });
  }
}
