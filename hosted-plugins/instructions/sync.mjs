// Run from either checkout with the hosted MCP directory as the sole positional argument.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [checkout, mode] = process.argv.slice(2);
if (!checkout || (mode && mode !== "--write")) throw Error("Usage: node sync.mjs HOSTED_MCP [--write]");
const server = join(checkout, "src/memory_mcp_hosted");
if (!existsSync(join(server, "server.py"))) throw Error("Expected the hosted MCP checkout");

const here = fileURLToPath(new URL(".", import.meta.url));
const { releases } = JSON.parse(readFileSync(join(here, "manifest.json"), "utf8"));
if (!Array.isArray(releases) || !releases.length) throw Error("Missing releases");
// A published version never changes: a change is a new version. published.json holds each exported version's digest,
// and the hosted catalog holds what was exported; both are checked.
const publishedFile = join(here, "published.json");
const published = existsSync(publishedFile) ? JSON.parse(readFileSync(publishedFile, "utf8")) : {};
const catalogFile = join(server, "profiles.json");
const deployed = existsSync(catalogFile) ? JSON.parse(readFileSync(catalogFile, "utf8")) : [];
const digests = {};
const catalog = releases.map(({ version, changes, text, ...rest }, index) => {
  if (version !== index + 1 || typeof changes !== "string" || !changes.trim())
    throw Error("Expected consecutive releases starting at 1");
  if (Object.keys(rest).length) throw Error("Unexpected fields in v" + version + ": " + Object.keys(rest).join());
  if (typeof text !== "string" || text.trim() !== text || /[\x00-\x1f]|\x60\x60\x60/.test(text)
      || text.length > 1500 || text.match(/instructions_version=/g)?.length !== 1
      || text.match(/instructions_version=\d+(?![\w+-]|\.\d)/)?.[0] !== "instructions_version=" + version)
    throw Error("Invalid profile text for v" + version);
  const digest = createHash("sha256").update(JSON.stringify([version, changes, text])).digest("hex");
  const exported = deployed.find((entry) => entry.version === version);
  for (const [source, changed] of [
    ["published.json", published[version] !== undefined && published[version] !== digest],
    ["the hosted catalog", exported !== undefined && (exported.changes !== changes || exported.text !== text)],
  ])
    if (changed) throw Error("Published v" + version + " changed (" + source + "): publish the change as a new version");
  digests[version] = digest;
  return { version, changes, text };
});
const unknown = Object.keys(published).filter((version) => !digests[version]);
if (unknown.length) throw Error("Published versions missing from the manifest: " + unknown.join());

function sync(file, output) {
  if (existsSync(file) && readFileSync(file, "utf8") === output) return;
  if (mode !== "--write") throw Error("Out of sync: " + file);
  writeFileSync(file, output);
}

const latest = catalog.at(-1);
for (const client of ["chatgpt", "claude"]) {
  const path = join(here, "..", client, "skills/midbrain-setup/SKILL.md");
  const source = readFileSync(path, "utf8");
  const block = /(```text\n +)[^\n]+(?=\n +```)/g;
  if (source.match(block)?.length !== 1) throw Error("Expected one profile block for " + client);
  sync(path, source.replace(block, (_, prefix) => prefix + latest.text));
}
// One page per version: the notice links the latest one as a fallback for a reply that leaves the paragraph out.
for (const { version, changes, text } of catalog)
  sync(join(here, "v" + version + ".md"),
    `# MidBrain chat profile v${version}\n\n${changes}\n\n` +
    "Paste this paragraph into your ChatGPT custom instructions or your Claude instructions, replacing only an " +
    "earlier MidBrain paragraph.\n\n```text\n" + text + "\n```\n");
sync(catalogFile, JSON.stringify(catalog, null, 2) + "\n");
// Last, once everything else is exported: record each version's digest, so it can never change unnoticed.
sync(publishedFile, JSON.stringify(digests, null, 2) + "\n");
