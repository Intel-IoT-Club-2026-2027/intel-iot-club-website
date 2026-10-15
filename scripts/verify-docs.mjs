#!/usr/bin/env node
/**
 * Deterministic markdown, local-link, and spelling checks for repo docs.
 * Network requests are skipped so CI stays fast and repeatable.
 */

import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "out",
  "dist",
  ".vercel",
  "playwright-report",
  "test-results",
]);

const TYPOS = {
  acessibility: "accessibility",
  accesibility: "accessibility",
  continous: "continuous",
  definately: "definitely",
  independant: "independent",
  neccessary: "necessary",
  occured: "occurred",
  recieve: "receive",
  refererence: "reference",
  seperate: "separate",
  succed: "succeed",
  sucess: "success",
  teh: "the",
  typesscript: "typescript",
};

const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const INLINE_CODE_RE = /`([^`]+)`/g;
const HEADING_RE = /^(#{1,6})\s+(.+)$/;
const REPO_PATH_RE =
  /^(?:\.\.?\/|\.github\/|src\/|content\/|public\/|scripts\/)|[./][\w.-]+\.(?:md|mdx|yml|yaml|json|css|ts|tsx|js|mjs|cjs)$/;

const errors = [];

function addError(file, line, message) {
  const rel = path.relative(ROOT, file);
  errors.push(`${rel}:${line} ${message}`);
}

function githubSlug(heading) {
  return heading
    .toLowerCase()
    .trim()
    .replace(/[`*_~]/g, "")
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

async function walkMarkdown(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      files.push(...(await walkMarkdown(full)));
      continue;
    }
    if (entry.name.endsWith(".md")) files.push(full);
  }

  return files;
}

function stripFences(source) {
  const lines = source.split(/\r?\n/);
  const kept = [];
  let inFence = false;
  let fenceLine = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^```/.test(line)) {
      if (!inFence) {
        inFence = true;
        fenceLine = i + 1;
      } else {
        inFence = false;
      }
      kept.push("");
      continue;
    }
    kept.push(inFence ? "" : line);
  }

  if (inFence) {
    return { text: kept.join("\n"), unclosedFenceLine: fenceLine };
  }

  return { text: kept.join("\n"), unclosedFenceLine: null };
}

function collectHeadings(source) {
  const slugs = new Set();
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(HEADING_RE);
    if (match) slugs.add(githubSlug(match[2]));
  }
  return slugs;
}

async function pathExists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

function lineNumberAt(source, index) {
  return source.slice(0, index).split(/\r?\n/).length;
}

async function checkFile(file) {
  const source = await readFile(file, "utf8");
  const headings = collectHeadings(source);
  const { text, unclosedFenceLine } = stripFences(source);

  if (unclosedFenceLine) {
    addError(file, unclosedFenceLine, "unclosed fenced code block");
  }

  for (const match of text.matchAll(LINK_RE)) {
    const href = match[2].trim();
    const line = lineNumberAt(text, match.index ?? 0);

    if (/^(https?:|mailto:|tel:)/i.test(href)) continue;

    const [pathname, hash] = href.split("#");

    if (pathname) {
      const resolved = path.resolve(path.dirname(file), pathname);
      if (!(await pathExists(resolved))) {
        addError(file, line, `broken local link: ${href}`);
      }
    } else if (hash && !headings.has(hash.toLowerCase())) {
      addError(file, line, `missing heading for anchor: #${hash}`);
    }
  }

  for (const match of text.matchAll(INLINE_CODE_RE)) {
    const value = match[1].trim();
    const line = lineNumberAt(text, match.index ?? 0);

    if (!REPO_PATH_RE.test(value)) continue;
    if (value.includes(" ") || value.startsWith("node_modules/")) continue;

    const resolved = path.resolve(ROOT, value.replace(/^\.\//, ""));
    const fromFile = path.resolve(path.dirname(file), value);
    if (!(await pathExists(resolved)) && !(await pathExists(fromFile))) {
      addError(file, line, `missing file referenced in backticks: ${value}`);
    }
  }

  const withoutInlineCode = text.replace(INLINE_CODE_RE, " ");
  const words = withoutInlineCode.match(/[A-Za-z']+/g) ?? [];
  const seen = new Set();

  for (const word of words) {
    const key = word.toLowerCase();
    const correction = TYPOS[key];
    if (!correction || seen.has(key)) continue;
    seen.add(key);
    addError(file, 1, `possible typo "${word}" (did you mean "${correction}"?)`);
  }
}

const files = (await walkMarkdown(ROOT)).sort();

if (files.length === 0) {
  console.error("No markdown files found.");
  process.exit(1);
}

for (const file of files) {
  await checkFile(file);
}

if (errors.length > 0) {
  console.error(`Docs verification failed (${errors.length}):\n`);
  for (const error of errors) console.error(`  ${error}`);
  process.exit(1);
}

console.log(`Docs verification passed (${files.length} markdown files).`);
