import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("release sync exports each release, detects drift without writing and never changes a published version", (t) => {
  const temp = mkdtempSync(join(tmpdir(), "midbrain-profiles-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const source = fileURLToPath(new URL("../hosted-plugins/", import.meta.url));
  for (const path of ["instructions", "chatgpt/skills/midbrain-setup", "claude/skills/midbrain-setup"]) {
    cpSync(join(source, path), join(temp, path), { recursive: true });
  }
  const server = join(temp, "src/memory_mcp_hosted");
  mkdirSync(server, { recursive: true });
  writeFileSync(join(server, "server.py"), "");
  const run = (...args) => execFileSync(process.execPath,
    [join(temp, "instructions/sync.mjs"), temp, ...args], { stdio: "pipe" });
  const manifest = join(temp, "instructions/manifest.json");
  const catalogFile = join(server, "profiles.json");
  const published = join(temp, "instructions/published.json");
  const { releases } = JSON.parse(readFileSync(manifest, "utf8"));
  const version = releases.length + 1;
  const text = "Example instructions_version=" + version;
  releases.push({ version, changes: "Local test release. Café ✓", text });
  writeFileSync(manifest, JSON.stringify({ releases }));

  // Export, then check: the catalog, both setup blocks, a page per version and each version's digest.
  run("--write");
  run();
  assert.deepEqual(JSON.parse(readFileSync(catalogFile, "utf8")), releases);
  for (const client of ["chatgpt", "claude"])
    assert.ok(readFileSync(join(temp, client, "skills/midbrain-setup/SKILL.md"), "utf8").includes(text));
  const page = readFileSync(join(temp, "instructions/v" + version + ".md"), "utf8");
  assert.ok(page.includes("Local test release. Café ✓") && page.includes("```text\n" + text + "\n```"));
  const digest = createHash("sha256").update(JSON.stringify([version, releases.at(-1).changes, text])).digest("hex");
  assert.equal(JSON.parse(readFileSync(published, "utf8"))[version], digest);
  const exported = readFileSync(catalogFile, "utf8");

  // Invalid texts and unknown fields are refused before anything is written.
  for (const edit of [
    (r) => { r.text = "instructions_version=1"; }, (r) => { r.text = "instructions_version=2.5"; },
    (r) => { r.text += "\nextra"; }, (r) => { r.text += " instructions_version=2"; }, (r) => { r.kind = "preview"; },
  ]) {
    const altered = structuredClone(releases);
    edit(altered.at(-1));
    writeFileSync(manifest, JSON.stringify({ releases: altered }));
    assert.throws(() => run("--write"), /Invalid profile text|Unexpected fields/);
    assert.equal(readFileSync(catalogFile, "utf8"), exported);
  }

  // Drift in any generated file fails the check and is not repaired without --write.
  writeFileSync(manifest, JSON.stringify({ releases }));
  writeFileSync(catalogFile, "[]");
  assert.throws(() => run(), /Out of sync/);
  assert.equal(readFileSync(catalogFile, "utf8"), "[]");
  run("--write");

  // A published version never changes: editing its notes or text, even with --write, is refused everywhere.
  const digests = readFileSync(published, "utf8");
  for (const edit of [(r) => { r.changes += " Edited."; }, (r) => { r.text = r.text.replace("Example", "Edited"); }]) {
    const edited = structuredClone(releases);
    edit(edited.at(-1));
    writeFileSync(manifest, JSON.stringify({ releases: edited }));
    assert.throws(() => run("--write"), /Published v2 changed \(published\.json\)/);
    // The hosted catalog is checked too: a missing registry entry cannot hide the change.
    writeFileSync(published, "{}");
    assert.throws(() => run("--write"), /Published v2 changed \(the hosted catalog\)/);
    writeFileSync(published, digests);
    assert.equal(readFileSync(catalogFile, "utf8"), exported);
  }
  // Dropping a published version from the manifest is refused as well.
  writeFileSync(manifest, JSON.stringify({ releases: releases.slice(0, -1) }));
  assert.throws(() => run("--write"), /Published versions missing from the manifest: 2/);
  writeFileSync(manifest, JSON.stringify({ releases }));
  run();
  assert.ok(existsSync(join(temp, "instructions/v1.md")));
});
