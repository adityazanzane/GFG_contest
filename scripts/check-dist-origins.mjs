import { readdir, readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

const root = process.cwd();
const dist = resolve(root, "dist");
const localOrigin = "http://payclear.local";

// These URLs are inert framework namespaces/error text or explicit official
// source links. They are not loaded as runtime assets; source links navigate
// only when a user selects them. Any new origin requires a reviewed test update.
const approvedLiteralOrigins = new Set([
  "http://www.w3.org",
  "https://react.dev",
  "https://www.epfindia.gov.in",
  "https://www.incometax.gov.in",
  "https://www.indiabudget.gov.in",
]);

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(path)));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

function assertLocalReference(reference, fromFile) {
  if (/^(?:data:|#)/i.test(reference)) return;
  const url = new URL(reference, localOrigin);
  if (url.origin !== localOrigin) {
    throw new Error(`External resource origin found in ${fromFile}: ${reference}`);
  }
  if (!reference.startsWith("/")) return;

  const target = resolve(dist, decodeURIComponent(url.pathname.slice(1)));
  if (target !== dist && !target.startsWith(`${dist}${sep}`)) {
    throw new Error(`Resource escapes dist/: ${reference}`);
  }
}

const files = await walk(dist);
const htmlPath = resolve(dist, "index.html");
if (!(await stat(htmlPath)).isFile()) throw new Error("dist/index.html is missing");
const html = await readFile(htmlPath, "utf8");

for (const [tag] of html.matchAll(/<(?:script|link|img|source)\b[^>]*>/gi)) {
  for (const [, reference] of tag.matchAll(/\b(?:src|href|srcset)\s*=\s*["']([^"']+)["']/gi)) {
    for (const candidate of reference.split(",")) {
      assertLocalReference(candidate.trim().split(/\s+/)[0], "dist/index.html");
    }
  }
}

const literalOrigins = new Set();
for (const file of files) {
  const extension = extname(file).toLowerCase();
  if (![".html", ".js", ".css"].includes(extension)) continue;
  const content = await readFile(file, "utf8");

  if (extension === ".css") {
    for (const [, reference] of content.matchAll(/(?:url\(\s*|@import\s+)["']?([^)'"\s;]+)["']?\s*\)?/gi)) {
      assertLocalReference(reference, file.slice(root.length + 1));
    }
  }

  for (const [literal] of content.matchAll(/https?:\/\/[^\s"'`<>]+/g)) {
    try {
      literalOrigins.add(new URL(literal).origin);
    } catch {
      throw new Error(`Malformed URL literal in ${file.slice(root.length + 1)}: ${literal}`);
    }
  }
}

const unapproved = [...literalOrigins].filter((origin) => !approvedLiteralOrigins.has(origin));
if (unapproved.length > 0) {
  throw new Error(`Unapproved external URL origin(s) in dist: ${unapproved.join(", ")}`);
}

// Check application source separately. React's compiled bundle includes a
// generic resource-preload helper, while PayClear itself must not call network
// or browser-storage APIs.
const sourceFiles = (await walk(resolve(root, "src"))).filter((file) => /\.[jt]sx?$/.test(file));
const forbiddenApi = /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage)\b|document\.cookie/;
for (const file of sourceFiles) {
  const content = await readFile(file, "utf8");
  if (forbiddenApi.test(content)) {
    throw new Error(`Network or browser-storage API found in ${file.slice(root.length + 1)}`);
  }
}

console.log("dist/index.html resource references are local.");
console.log("CSS resource references are local.");
console.log("No unapproved external URL origins in dist.");
console.log("Application source has no network or browser-storage API calls.");
console.log(`Reviewed inert/link URL origins: ${[...literalOrigins].sort().join(", ") || "none"}`);
