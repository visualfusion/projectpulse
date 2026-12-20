import assert from "node:assert/strict";
import test from "node:test";
import {
  getDemoCommitDiff,
  getDemoFileContent,
  getDemoImageDiff,
  getDemoRepoDetails,
  getDemoSnapshot,
  toggleDemoPin,
} from "../src/demoData.mjs";

test("demo snapshot returns curated fictional repositories under /Users/demo/Projects", () => {
  const snapshot = getDemoSnapshot();
  assert.deepEqual(snapshot.activeDirs, ["/Users/demo/Projects"]);
  assert.equal(snapshot.usingAutoDirs, false);
  assert.equal(snapshot.repos.length, 8);
  assert.ok(snapshot.repos.some((r) => r.id === "velvet-ui" && r.pinned && r.dirtyCount === 5));
  assert.ok(snapshot.repos.some((r) => r.id === "pulse-cli" && r.gitState === "rebase" && r.conflictCount === 1));
  assert.ok(snapshot.repos.some((r) => r.id === "atlas-api" && r.ahead === 3 && r.behind === 1));
});

test("demo repo details, commit diff, image diff, and file content work for velvet-ui", () => {
  const details = getDemoRepoDetails("velvet-ui");
  assert.equal(details.repoPath, "/Users/demo/Projects/velvet-ui");
  assert.equal(details.hasPushGate, true);
  assert.equal(details.files.length, 5);
  assert.equal(details.stashes.length, 2);

  const commitDiff = getDemoCommitDiff("velvet-ui", "e4f91a2");
  assert.equal(commitDiff.repo, "velvet-ui");
  assert.equal(commitDiff.shortHash, "e4f91a2");
  assert.ok(commitDiff.files.length > 0);

  const imageDiff = getDemoImageDiff({ repo: "velvet-ui", path: "Assets/hero-badge.svg" });
  assert.equal(imageDiff.isSvg, true);
  assert.ok(imageDiff.before.dataUri.startsWith("data:image/svg+xml;base64,"));
  assert.ok(imageDiff.after.dataUri.startsWith("data:image/svg+xml;base64,"));

  const fileContent = getDemoFileContent({ repo: "velvet-ui", path: "Sources/VelvetUI/GlassCard.swift" });
  assert.equal(fileContent.kind, "text");
  assert.ok(fileContent.content.includes("elevation.padding"));

  const svgContent = getDemoFileContent({ repo: "velvet-ui", path: "Assets/hero-badge.svg" });
  assert.equal(svgContent.kind, "image");
  assert.ok(svgContent.dataUri.startsWith("data:image/svg+xml;base64,"));
});

test("toggleDemoPin updates in-memory pinned set cleanly", () => {
  const first = toggleDemoPin("forma-web");
  assert.equal(first.nowPinned, true);
  assert.ok(first.pinned.includes("forma-web"));

  const second = toggleDemoPin("forma-web");
  assert.equal(second.nowPinned, false);
  assert.ok(!second.pinned.includes("forma-web"));
});
