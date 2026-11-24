import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import AccessibilityReporter from "../scripts/check-a11y-audit.mjs";

const routeTest = { id: "home", title: "/", location: { file: "/tests/a11y-audit.spec.ts" } };
function reporter() {
  const instance = new AccessibilityReporter();
  instance.onBegin({}, { allTests: () => [routeTest] });
  instance.onTestBegin(routeTest);
  return instance;
}
function result(violations = []) {
  return { status: "passed", errors: [], attachments: [{ name: "a11y-audit", body: Buffer.from(JSON.stringify({ route: "/", violations })) }] };
}

test("passing audit writes the Markdown summary", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "a11y-summary-"));
  const previous = process.env.GITHUB_STEP_SUMMARY;
  try {
    process.env.GITHUB_STEP_SUMMARY = path.join(dir, "summary.md");
    const instance = reporter();
    instance.onTestEnd(routeTest, result());
    assert.equal(await instance.onEnd({ status: "passed" }), undefined);
    assert.match(await readFile(process.env.GITHUB_STEP_SUMMARY, "utf8"), /\| \/ \| 0 \/ 0 \/ 0 \/ 0 \| PASS \|/);
  } finally {
    if (previous === undefined) delete process.env.GITHUB_STEP_SUMMARY;
    else process.env.GITHUB_STEP_SUMMARY = previous;
    await rm(dir, { recursive: true });
  }
});

test("moderate violations fail even when the runner reports success", async () => {
  const instance = reporter();
  instance.onTestEnd(routeTest, result([{ id: "heading-order", impact: "moderate", helpUrl: "https://example.com/rule", nodes: [{ target: ["h3"], failureSummary: "Skipped heading" }] }]));
  assert.deepEqual(await instance.onEnd({ status: "passed" }), { status: "failed" });
});

test("missing results, skipped routes, runtime errors, and time-budget overruns fail closed", async () => {
  const missing = reporter();
  missing.onTestEnd(routeTest, { status: "passed", attachments: [], errors: [] });
  assert.deepEqual(await missing.onEnd({ status: "passed" }), { status: "failed" });
  assert.deepEqual(await reporter().onEnd({ status: "passed" }), { status: "failed" });
  const slow = reporter();
  slow.onTestEnd(routeTest, result());
  slow.started = slow.ended - 120_000;
  assert.deepEqual(await slow.onEnd({ status: "passed" }), { status: "failed" });
  const error = new AccessibilityReporter();
  error.onError({ message: "Server failed" });
  assert.deepEqual(await error.onEnd({ status: "failed" }), { status: "failed" });
});
