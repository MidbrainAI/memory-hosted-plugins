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
// Digests of every version already exported: a published version never changes, a change is a new version.
const publishedFile = join(here, "published.json");
const published = existsSync(publishedFile) ? JSON.parse(readFileSync(publishedFile, "utf8")) : {};
const previous = join(server, "profile-reviews.json");
const deployed = existsSync(previous) ? JSON.parse(readFileSync(previous, "utf8")) : {};
const reviews = {};
const metadata = releases.map(({ version, changes, profiles, kind = "release" }, index) => {
  if (version !== index + 1 || typeof changes !== "string" || !changes.trim())
    throw Error("Expected consecutive releases starting at 1");
  if (kind !== "release") throw Error("Only official releases belong in the setup bundles");
  if (!profiles || Object.keys(profiles).sort().join() !== "chatgpt,claude")
    throw Error("Expected both client profiles");
  for (const client of ["chatgpt", "claude"]) {
    const text = profiles[client];
    if (typeof text !== "string" || text.trim() !== text || /[\x00-\x1f]|\x60\x60\x60/.test(text)
        || text.length > 1500 || text.match(/instructions_version=/g)?.length !== 1
        || text.match(/instructions_version=\d+(?![\w+-]|\.\d)/)?.[0] !==
          "instructions_version=" + version)
      throw Error("Invalid profile for " + client + " v" + version);
  }
  // Bind both copy blocks to the exact changelog. Only the review page can read the blocks.
  const digest = createHash("sha256").update(JSON.stringify(
    [version, changes, profiles.chatgpt, profiles.claude])).digest("hex");
  for (const [source, known] of [["published.json", published[version]], ["the hosted catalog", deployed[version]?.digest]])
    if (known !== undefined && known !== digest)
      throw Error("Published v" + version + " changed (" + source + "): publish the change as a new version");
  reviews[version] = { profiles, digest };
  return { version, changes };
});
const unknown = Object.keys(published).filter((version) => !reviews[version]);
if (unknown.length) throw Error("Published versions missing from the manifest: " + unknown.join());

function sync(file, output) {
  if (existsSync(file) && readFileSync(file, "utf8") === output) return;
  if (mode !== "--write") throw Error("Out of sync: " + file);
  writeFileSync(file, output);
}

for (const client of ["chatgpt", "claude"]) {
  const path = join(here, "..", client, "skills/midbrain-setup/SKILL.md");
  const source = readFileSync(path, "utf8");
  const block = /(```text\n +)[^\n]+(?=\n +```)/g;
  if (source.match(block)?.length !== 1) throw Error("Expected one profile block for " + client);
  sync(path, source.replace(block, (_, prefix) => prefix + releases.at(-1).profiles[client]));
}
// The notes stay free of copyable text: the paragraphs live only in profile-reviews.json, checked by its digest.
sync(previous, JSON.stringify(reviews, null, 2) + "\n");
sync(join(server, "instruction-releases.json"), JSON.stringify(metadata, null, 2) + "\n");
// Last, once everything else is exported: record each version's digest, so it can never change unnoticed.
const digests = Object.fromEntries(Object.entries(reviews).map(([version, { digest }]) => [version, digest]));
sync(publishedFile, JSON.stringify(digests, null, 2) + "\n");
