import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("release sync exports public metadata only and detects drift without writing", (t) => {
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
  const metadata = join(server, "instruction-releases.json");
  const manifest = join(temp, "instructions/manifest.json");
  const { releases } = JSON.parse(readFileSync(manifest, "utf8"));
  const version = releases.length + 1;
  const profiles = { chatgpt: "Example instructions_version=" + version, claude: "Other instructions_version=" + version };
  releases.push({ version, changes: "Local test release. Café ✓", profiles });
  writeFileSync(manifest, JSON.stringify({ releases }));
  run("--write");
  run();
  assert.deepEqual(JSON.parse(readFileSync(metadata, "utf8")),
    releases.map(({ version, changes }) => ({ version, changes })));
  for (const [client, profile] of Object.entries(profiles)) {
    assert.ok(readFileSync(join(temp, client, "skills/midbrain-setup/SKILL.md"), "utf8").includes(profile));
  }
  const reviewFile = join(server, "profile-reviews.json");
  const reviews = JSON.parse(readFileSync(reviewFile, "utf8"));
  const digest = createHash("sha256").update(JSON.stringify(
    [version, releases.at(-1).changes, profiles.chatgpt, profiles.claude])).digest("hex");
  assert.deepEqual(reviews[version], { profiles, digest });
  assert.ok(!readFileSync(metadata, "utf8").includes("instructions_version"));
  for (const bad of ["instructions_version=1", "instructions_version=2.5",
    profiles.chatgpt + "\nextra", profiles.chatgpt + " instructions_version=2"]) {
    const altered = structuredClone(releases);
    altered.at(-1).profiles.chatgpt = bad;
    writeFileSync(manifest, JSON.stringify({ releases: altered }));
    assert.throws(() => run("--write"), /Invalid profile/);
    assert.deepEqual(JSON.parse(readFileSync(reviewFile, "utf8")), reviews);
  }
  writeFileSync(manifest, JSON.stringify({ releases }));
  const demo = structuredClone(releases);
  demo.at(-1).kind = "preview";
  writeFileSync(manifest, JSON.stringify({ releases: demo }));
  assert.throws(() => run("--write"), /Only official releases/);
  assert.deepEqual(JSON.parse(readFileSync(reviewFile, "utf8")), reviews);
  writeFileSync(manifest, JSON.stringify({ releases }));
  writeFileSync(reviewFile, "{}");
  assert.throws(() => run(), /Out of sync/);
  run("--write");
  writeFileSync(metadata, "[]");
  assert.throws(() => run(), /Out of sync/);
  assert.equal(readFileSync(metadata, "utf8"), "[]");
  run("--write");
  // A published version never changes: editing its notes or text, even with --write, is refused everywhere.
  const published = join(temp, "instructions/published.json");
  const digests = readFileSync(published, "utf8");
  assert.deepEqual(Object.keys(JSON.parse(digests)), releases.map(({ version }) => String(version)));
  const exported = readFileSync(reviewFile, "utf8");
  for (const edit of [(r) => { r.changes += " Edited."; }, (r) => { r.profiles.claude += " Edited."; }]) {
    const edited = structuredClone(releases);
    edit(edited[0]);
    writeFileSync(manifest, JSON.stringify({ releases: edited }));
    assert.throws(() => run("--write"), /Published v1 changed \(published\.json\)/);
    // The hosted catalog is checked too: a missing registry entry cannot hide the change.
    writeFileSync(published, "{}");
    assert.throws(() => run("--write"), /Published v1 changed \(the hosted catalog\)/);
    writeFileSync(published, digests);
    assert.equal(readFileSync(reviewFile, "utf8"), exported);
  }
  // Dropping a published version from the manifest is refused as well.
  writeFileSync(manifest, JSON.stringify({ releases: releases.slice(0, -1) }));
  assert.throws(() => run("--write"), /Published versions missing from the manifest: 2/);
  writeFileSync(manifest, JSON.stringify({ releases }));
  run();
});
