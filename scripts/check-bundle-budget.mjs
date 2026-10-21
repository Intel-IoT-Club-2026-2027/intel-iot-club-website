import { appendFile } from "node:fs/promises";
import { analyzeBuild, formatReport } from "./lib/bundle-budget.mjs";

async function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== "--build-dir")) throw new Error("Usage: node scripts/check-bundle-budget.mjs [--build-dir directory]");
  const rows = await analyzeBuild(args[1]);
  console.log(formatReport(rows, Boolean(process.stdout.isTTY && !process.env.NO_COLOR)));
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `## JavaScript bundle budget\n\n${formatReport(rows)}\n\nSizes sum individually gzipped initial chunks (Node default gzip compression; 1 kB = 1024 bytes). Shared sizes include chunks loaded by every public page. Page-specific sizes exclude those shared chunks. Total first load includes shared and page-specific chunks once each. Legacy nomodule scripts and deferred chunks are excluded.\n`);
  }
  if (rows.some(row => row.status === "FAIL")) process.exitCode = 1;
}

main().catch(async error => {
  console.error(`Bundle budget check failed: ${error.message}`);
  process.exitCode = 1;
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, "## JavaScript bundle budget\n\nFAIL: build data could not be analyzed. See the step log.\n")
      .catch(summaryError => console.error(`Cannot write summary: ${summaryError.message}`));
  }
});
