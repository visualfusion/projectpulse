const DEMO_ROOT_PATH = "/Users/demo/Projects";
const DEMO_DEFAULT_PINNED = ["velvet-ui", "atlas-api", "pulse-cli"];

const demoPinnedSet = new Set(DEMO_DEFAULT_PINNED);

function nowSec() {
  return Math.floor(Date.now() / 1000);
}

function minutesAgo(minutes) {
  return nowSec() - Math.round(minutes * 60);
}

function hoursAgo(hours) {
  return nowSec() - Math.round(hours * 3600);
}

function daysAgo(days) {
  return nowSec() - Math.round(days * 86_400);
}

function svgDataUri(svg) {
  const buf = Buffer.from(svg, "utf8");
  return {
    dataUri: `data:image/svg+xml;base64,${buf.toString("base64")}`,
    bytes: buf.length,
    tooLarge: false,
  };
}

const HERO_BADGE_BEFORE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <rect width="320" height="180" rx="24" fill="#17253d"/>
  <path d="M40 94 L112 94 L132 48 L158 134 L182 82 L202 94 L280 94" fill="none" stroke="#16a34a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const HERO_BADGE_AFTER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b2224"/>
      <stop offset="100%" stop-color="#042f2e"/>
    </linearGradient>
  </defs>
  <rect width="320" height="180" rx="24" fill="url(#bg)"/>
  <path d="M40 94 L112 94 L132 44 L158 138 L182 80 L202 94 L268 94" fill="none" stroke="#2dd4bf" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="272" cy="94" r="9" fill="#2dd4bf"/>
</svg>`;

const VELVET_FILES = [
  {
    group: "staged",
    code: "M",
    path: "Sources/VelvetUI/GlassCard.swift",
    origPath: null,
    displayPath: "Sources/VelvetUI/GlassCard.swift",
    isDirectory: false,
    isImage: false,
    fileUri: null,
    additions: 14,
    deletions: 5,
    binary: false,
    diff: [
      "@@ -18,12 +18,21 @@ public struct GlassCard<Content: View>: View {",
      "     private let cornerRadius: CGFloat",
      "+    private let elevation: CardElevation",
      " ",
      "     public var body: some View {",
      "         content",
      "-            .padding(16)",
      "-            .background(Color.surface)",
      "-            .clipShape(RoundedRectangle(cornerRadius: cornerRadius))",
      "+            .padding(elevation.padding)",
      "+            .background(elevation.fill, in: RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))",
      "+            .overlay {",
      "+                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)",
      "+                    .strokeBorder(elevation.border, lineWidth: 1)",
      "+            }",
      "     }",
      " }",
    ].join("\n"),
    diffTruncated: false,
    totalDiffLines: 17,
  },
  {
    group: "staged",
    code: "M",
    path: "Sources/VelvetUI/PulsePalette.swift",
    origPath: null,
    displayPath: "Sources/VelvetUI/PulsePalette.swift",
    isDirectory: false,
    isImage: false,
    fileUri: null,
    additions: 6,
    deletions: 4,
    binary: false,
    diff: [
      "@@ -4,10 +4,12 @@ public enum PulsePalette {",
      "-    public static let clean = Color(hex: 0x16A34A)",
      "-    public static let cleanDark = Color(hex: 0x22C55E)",
      "+    public static let clean = Color(hex: 0x0D9488)",
      "+    public static let cleanDark = Color(hex: 0x2DD4BF)",
      "+    public static let dirty = Color(hex: 0xF5B014)",
      "+    public static let sync = Color(hex: 0x0379B8)",
      " }",
    ].join("\n"),
    diffTruncated: false,
    totalDiffLines: 7,
  },
  {
    group: "unstaged",
    code: "M",
    path: "Sources/VelvetUI/ToolbarHeader.swift",
    origPath: null,
    displayPath: "Sources/VelvetUI/ToolbarHeader.swift",
    isDirectory: false,
    isImage: false,
    fileUri: null,
    additions: 9,
    deletions: 3,
    binary: false,
    diff: [
      "@@ -42,8 +42,14 @@ struct ToolbarHeader: View {",
      "         HStack(spacing: 8) {",
      "-            Text(title).font(.headline)",
      "+            Text(title)",
      "+                .font(.headline)",
      "+                .lineLimit(1)",
      "             Spacer()",
      "+            refreshButton",
      "         }",
      "     }",
    ].join("\n"),
    diffTruncated: false,
    totalDiffLines: 10,
  },
  {
    group: "unstaged",
    code: "M",
    path: "Assets/hero-badge.svg",
    origPath: null,
    displayPath: "Assets/hero-badge.svg",
    isDirectory: false,
    isImage: true,
    fileUri: null,
    additions: 0,
    deletions: 0,
    binary: false,
    diff: "",
    diffTruncated: false,
    totalDiffLines: 0,
  },
  {
    group: "untracked",
    code: "?",
    path: "Tests/GlassCardTests.swift",
    origPath: null,
    displayPath: "Tests/GlassCardTests.swift",
    isDirectory: false,
    isImage: false,
    fileUri: null,
    additions: 22,
    deletions: 0,
    binary: false,
    diff: [
      "@@ -0,0 +1,22 @@",
      "+import Testing",
      "+@testable import VelvetUI",
      "+",
      "+@Suite(\"Glass Card Tests\")",
      "+struct GlassCardTests {",
      "+    @Test(\"Adaptive elevation preserves continuous corner radius\")",
      "+    func elevationTokens() {",
      "+        #expect(CardElevation.raised.padding == 16)",
      "+        #expect(CardElevation.compact.padding == 12)",
      "+    }",
      "+}",
    ].join("\n"),
    diffTruncated: false,
    totalDiffLines: 12,
  },
];

const DEMO_REPOS = [
  {
    id: "pulse-cli",
    name: "pulse-cli",
    rootLabel: "Projects",
    branch: "fix/hook-streaming",
    branches: ["fix/hook-streaming", "main", "develop"],
    dirtyCount: 1,
    stagedCount: 0,
    unstagedCount: 1,
    untrackedCount: 0,
    conflictCount: 1,
    ahead: 1,
    behind: 0,
    stashCount: 0,
    gitState: "rebase",
    lastTag: { name: "v1.2.0", commitsSince: 2 },
    remoteUrl: "https://github.com/example/pulse-cli",
    hasPushGate: true,
    ageFn: () => hoursAgo(5),
    lastCommitSubject: "fix: preserve ANSI stripping across chunk boundaries",
    stashes: [],
    files: [
      {
        group: "conflict",
        code: "UU",
        path: "src/stream/ansiFilter.ts",
        origPath: null,
        displayPath: "src/stream/ansiFilter.ts",
        isDirectory: false,
        isImage: false,
        fileUri: null,
        additions: 7,
        deletions: 3,
        binary: false,
        diff: [
          "@@ -12,8 +12,12 @@ export function stripAnsiChunk(chunk: string): string {",
          "+<<<<<<< HEAD",
          "   return carry + chunk.replace(ANSI_PATTERN, \"\");",
          "+=======",
          "+  return flushCarry(chunk).replace(ANSI_PATTERN, \"\");",
          "+>>>>>>> fix/hook-streaming",
          " }",
        ].join("\n"),
        diffTruncated: false,
        totalDiffLines: 7,
      },
    ],
    commits: [
      { hash: "b41e9a2c7011", subject: "fix: preserve ANSI stripping across chunk boundaries", tsFn: () => hoursAgo(5), author: "Alex Meyer" },
      { hash: "7d3c2f8e9104", subject: "feat: emit structured progress lines for pre-push", tsFn: () => daysAgo(1), author: "Maya Sato" },
    ],
  },
  {
    id: "velvet-ui",
    name: "velvet-ui",
    rootLabel: "Projects",
    branch: "feat/liquid-glass-cards",
    branches: ["feat/liquid-glass-cards", "main", "develop", "release/2.4"],
    dirtyCount: 5,
    stagedCount: 2,
    unstagedCount: 2,
    untrackedCount: 1,
    conflictCount: 0,
    ahead: 2,
    behind: 0,
    stashCount: 2,
    gitState: null,
    lastTag: { name: "v2.3.0", commitsSince: 4 },
    remoteUrl: "https://github.com/example/velvet-ui",
    hasPushGate: true,
    ageFn: () => minutesAgo(18),
    lastCommitSubject: "feat: add adaptive glass card elevation tokens",
    stashes: [
      { ref: "stash@{0}", message: "On feat/liquid-glass-cards: Alternative sidebar spacing", tsFn: () => hoursAgo(3) },
      { ref: "stash@{1}", message: "WIP on feat/liquid-glass-cards: e4f91a2 Blurred modal header", tsFn: () => daysAgo(1) },
    ],
    files: VELVET_FILES,
    commits: [
      { hash: "e4f91a2c8b03", subject: "feat: add adaptive glass card elevation tokens", tsFn: () => minutesAgo(18), author: "Alex Meyer" },
      { hash: "91c4d7e8a210", subject: "refactor: unify toolbar button heights", tsFn: () => hoursAgo(2), author: "Alex Meyer" },
      { hash: "6a82b5f1d409", subject: "fix: keep teal contrast above AA in light mode", tsFn: () => hoursAgo(5), author: "Maya Sato" },
      { hash: "3d70c9a4e122", subject: "docs: add liquid glass component previews", tsFn: () => daysAgo(1), author: "Alex Meyer" },
    ],
  },
  {
    id: "atlas-api",
    name: "atlas-api",
    rootLabel: "Projects",
    branch: "main",
    branches: ["main", "develop"],
    dirtyCount: 0,
    stagedCount: 0,
    unstagedCount: 0,
    untrackedCount: 0,
    conflictCount: 0,
    ahead: 3,
    behind: 1,
    stashCount: 0,
    gitState: null,
    lastTag: { name: "v4.0.1", commitsSince: 3 },
    remoteUrl: "https://github.com/example/atlas-api",
    hasPushGate: false,
    ageFn: () => hoursAgo(2),
    lastCommitSubject: "perf: cache workspace snapshot queries in SQLite",
    stashes: [],
    files: [],
    commits: [
      { hash: "c02a8f31d990", subject: "perf: cache workspace snapshot queries in SQLite", tsFn: () => hoursAgo(2), author: "Alex Meyer" },
      { hash: "5f11b7e4c802", subject: "feat: expose health check latency percentiles", tsFn: () => hoursAgo(6), author: "Maya Sato" },
    ],
  },
  {
    id: "forma-web",
    name: "forma-web",
    rootLabel: "Projects",
    branch: "feat/pricing-grid",
    branches: ["feat/pricing-grid", "main"],
    dirtyCount: 3,
    stagedCount: 1,
    unstagedCount: 2,
    untrackedCount: 0,
    conflictCount: 0,
    ahead: 1,
    behind: 0,
    stashCount: 1,
    gitState: null,
    lastTag: { name: "v1.8.0", commitsSince: 5 },
    remoteUrl: "https://github.com/example/forma-web",
    hasPushGate: false,
    ageFn: () => hoursAgo(9),
    lastCommitSubject: "feat: refine annual billing toggle spacing",
    stashes: [
      { ref: "stash@{0}", message: "On feat/pricing-grid: Compact mobile tier cards", tsFn: () => hoursAgo(12) },
    ],
    files: [
      {
        group: "staged",
        code: "M",
        path: "src/components/PricingGrid.tsx",
        origPath: null,
        displayPath: "src/components/PricingGrid.tsx",
        isDirectory: false,
        isImage: false,
        fileUri: null,
        additions: 11,
        deletions: 4,
        binary: false,
        diff: [
          "@@ -24,6 +24,13 @@ export function PricingGrid() {",
          "-    <div className=\"grid gap-4 md:grid-cols-3\">",
          "+    <div className=\"grid gap-6 md:grid-cols-3 items-stretch\">",
          "       {plans.map((plan) => (",
          "         <PlanCard key={plan.id} plan={plan} />",
          "       ))}",
        ].join("\n"),
        diffTruncated: false,
        totalDiffLines: 6,
      },
      {
        group: "unstaged",
        code: "M",
        path: "src/styles/pricing.css",
        origPath: null,
        displayPath: "src/styles/pricing.css",
        isDirectory: false,
        isImage: false,
        fileUri: null,
        additions: 5,
        deletions: 2,
        binary: false,
        diff: "@@ -8,4 +8,7 @@\n .tier-price {\n-  font-size: 2rem;\n+  font-size: 2.25rem;\n+  font-variant-numeric: tabular-nums;\n }",
        diffTruncated: false,
        totalDiffLines: 5,
      },
      {
        group: "unstaged",
        code: "M",
        path: "src/data/plans.ts",
        origPath: null,
        displayPath: "src/data/plans.ts",
        isDirectory: false,
        isImage: false,
        fileUri: null,
        additions: 2,
        deletions: 2,
        binary: false,
        diff: "@@ -14,4 +14,4 @@ export const plans = [\n-  badge: \"Best Value\",\n+  badge: \"Popular\",\n ];",
        diffTruncated: false,
        totalDiffLines: 4,
      },
    ],
    commits: [
      { hash: "a71b4d90e312", subject: "feat: refine annual billing toggle spacing", tsFn: () => hoursAgo(9), author: "Maya Sato" },
    ],
  },
  {
    id: "nordic-docs",
    name: "nordic-docs",
    rootLabel: "Projects",
    branch: "docs/quickstart",
    branches: ["docs/quickstart", "main"],
    dirtyCount: 1,
    stagedCount: 0,
    unstagedCount: 1,
    untrackedCount: 0,
    conflictCount: 0,
    ahead: 0,
    behind: 2,
    stashCount: 0,
    gitState: null,
    lastTag: null,
    remoteUrl: "https://github.com/example/nordic-docs",
    hasPushGate: false,
    ageFn: () => hoursAgo(7),
    lastCommitSubject: "docs: clarify Homebrew tap installation flow",
    stashes: [],
    files: [
      {
        group: "unstaged",
        code: "M",
        path: "docs/getting-started.md",
        origPath: null,
        displayPath: "docs/getting-started.md",
        isDirectory: false,
        isImage: false,
        fileUri: null,
        additions: 4,
        deletions: 1,
        binary: false,
        diff: "@@ -10,3 +10,6 @@\n ## Install\n-Download the archive and drag it to Applications.\n+```bash\n+brew install --cask example/tap/nordic\n+```",
        diffTruncated: false,
        totalDiffLines: 6,
      },
    ],
    commits: [
      { hash: "d89f2c11a440", subject: "docs: clarify Homebrew tap installation flow", tsFn: () => hoursAgo(7), author: "Alex Meyer" },
    ],
  },
  {
    id: "swift-markdown-kit",
    name: "swift-markdown-kit",
    rootLabel: "Projects",
    branch: "main",
    branches: ["main", "develop"],
    dirtyCount: 0,
    stagedCount: 0,
    unstagedCount: 0,
    untrackedCount: 0,
    conflictCount: 0,
    ahead: 0,
    behind: 0,
    stashCount: 0,
    gitState: null,
    lastTag: { name: "v3.1.0", commitsSince: 0 },
    remoteUrl: "https://github.com/example/swift-markdown-kit",
    hasPushGate: false,
    ageFn: () => daysAgo(1),
    lastCommitSubject: "chore: release v3.1.0",
    stashes: [],
    files: [],
    commits: [
      { hash: "a81c00112233", subject: "chore: release v3.1.0", tsFn: () => daysAgo(1), author: "Alex Meyer" },
    ],
  },
  {
    id: "orbit-icons",
    name: "orbit-icons",
    rootLabel: "Projects",
    branch: "main",
    branches: ["main"],
    dirtyCount: 0,
    stagedCount: 0,
    unstagedCount: 0,
    untrackedCount: 0,
    conflictCount: 0,
    ahead: 0,
    behind: 0,
    stashCount: 0,
    gitState: null,
    lastTag: { name: "v1.4.0", commitsSince: 0 },
    remoteUrl: "https://github.com/example/orbit-icons",
    hasPushGate: false,
    ageFn: () => daysAgo(2),
    lastCommitSubject: "feat: add monochrome toolbar glyphs",
    stashes: [],
    files: [],
    commits: [
      { hash: "a81c44556677", subject: "feat: add monochrome toolbar glyphs", tsFn: () => daysAgo(2), author: "Maya Sato" },
    ],
  },
  {
    id: "dotfiles",
    name: "dotfiles",
    rootLabel: "Projects",
    branch: "main",
    branches: ["main"],
    dirtyCount: 0,
    stagedCount: 0,
    unstagedCount: 0,
    untrackedCount: 0,
    conflictCount: 0,
    ahead: 0,
    behind: 0,
    stashCount: 0,
    gitState: null,
    lastTag: null,
    remoteUrl: "https://github.com/example/dotfiles",
    hasPushGate: false,
    ageFn: () => daysAgo(4),
    lastCommitSubject: "chore: update zsh prompt theme",
    stashes: [],
    files: [],
    commits: [
      { hash: "a81c889900aa", subject: "chore: update zsh prompt theme", tsFn: () => daysAgo(4), author: "Alex Meyer" },
    ],
  },
];

function findDemoRepo(repoId) {
  return DEMO_REPOS.find((r) => r.id === repoId) || null;
}

function serializeSummary(repo) {
  return {
    id: repo.id,
    name: repo.name,
    rootLabel: repo.rootLabel,
    branch: repo.branch,
    dirtyCount: repo.dirtyCount,
    stagedCount: repo.stagedCount,
    unstagedCount: repo.unstagedCount,
    untrackedCount: repo.untrackedCount,
    conflictCount: repo.conflictCount,
    ahead: repo.ahead,
    behind: repo.behind,
    stashCount: repo.stashCount,
    gitState: repo.gitState,
    lastCommitTimestamp: repo.ageFn(),
    lastCommitSubject: repo.lastCommitSubject,
    pinned: demoPinnedSet.has(repo.id),
  };
}

export function getDemoPrefs(prefs) {
  return {
    ...prefs,
    pinned: [...demoPinnedSet],
  };
}

export function getDemoSnapshot() {
  return {
    repos: DEMO_REPOS.map(serializeSummary),
    activeDirs: [DEMO_ROOT_PATH],
    usingAutoDirs: false,
  };
}

export function getDemoRepoSummary(repoId) {
  const repo = findDemoRepo(repoId);
  return repo ? serializeSummary(repo) : null;
}

export function toggleDemoPin(repoId) {
  const repo = findDemoRepo(repoId);
  if (!repo) {
    throw new Error(`Invalid repository: ${repoId}`);
  }
  const nowPinned = !demoPinnedSet.has(repo.id);
  if (nowPinned) demoPinnedSet.add(repo.id);
  else demoPinnedSet.delete(repo.id);
  return {
    repo,
    nowPinned,
    pinned: [...demoPinnedSet],
  };
}

export function getDemoRepoDetails(repoId) {
  const repo = findDemoRepo(repoId);
  if (!repo) {
    throw new Error(`Invalid repository: ${repoId}`);
  }
  return {
    id: repo.id,
    name: repo.name,
    repoPath: `${DEMO_ROOT_PATH}/${repo.name}`,
    branch: repo.branch,
    branches: repo.branches,
    ahead: repo.ahead,
    behind: repo.behind,
    gitState: repo.gitState,
    lastTag: repo.lastTag,
    stashes: repo.stashes.map((s) => ({
      ref: s.ref,
      message: s.message,
      timestamp: s.tsFn(),
    })),
    remoteUrl: repo.remoteUrl,
    hasPushGate: repo.hasPushGate,
    files: repo.files,
    commits: repo.commits.map((c) => ({
      hash: c.hash,
      subject: c.subject,
      timestamp: c.tsFn(),
      author: c.author,
    })),
  };
}

export function getDemoCommitDiff(repoId, rawHash) {
  const repo = findDemoRepo(repoId);
  if (!repo) {
    throw new Error(`Invalid repository: ${repoId}`);
  }
  const commit = repo.commits.find((c) => c.hash.startsWith(String(rawHash || "").trim())) || repo.commits[0];
  const sampleFile = repo.files[0] || {
    path: "README.md",
    origPath: null,
    isImage: false,
    additions: 4,
    deletions: 1,
    binary: false,
    diff: "@@ -1,3 +1,6 @@\n-# Example\n+# Example Project\n+\n+Demo repository preview.",
    diffTruncated: false,
    totalDiffLines: 5,
  };
  const files = [
    {
      path: sampleFile.path,
      origPath: sampleFile.origPath || null,
      isImage: Boolean(sampleFile.isImage),
      additions: sampleFile.additions,
      deletions: sampleFile.deletions,
      binary: Boolean(sampleFile.binary),
      diff: sampleFile.diff,
      diffTruncated: Boolean(sampleFile.diffTruncated),
      totalDiffLines: sampleFile.totalDiffLines,
    },
  ];
  return {
    repo: repo.id,
    hash: commit.hash,
    shortHash: commit.hash.slice(0, 7),
    subject: commit.subject,
    body: "Sample commit details generated for ProjectPulse demo mode.",
    author: commit.author,
    timestamp: commit.tsFn(),
    totalAdditions: sampleFile.additions,
    totalDeletions: sampleFile.deletions,
    totalFiles: files.length,
    filesTruncated: false,
    files,
  };
}

export function getDemoImageDiff(args) {
  const repo = findDemoRepo(args?.repo);
  if (!repo) {
    throw new Error(`Invalid repository: ${args?.repo}`);
  }
  const filePath = typeof args?.path === "string" && args.path ? args.path : "Assets/hero-badge.svg";
  return {
    repo: repo.id,
    path: filePath,
    mime: "image/svg+xml",
    isSvg: true,
    before: svgDataUri(HERO_BADGE_BEFORE_SVG),
    after: svgDataUri(HERO_BADGE_AFTER_SVG),
  };
}

export function getDemoFileContent(args) {
  const repo = findDemoRepo(args?.repo);
  if (!repo) {
    throw new Error(`Invalid repository: ${args?.repo}`);
  }
  const filePath = typeof args?.path === "string" ? args.path : "";
  if (filePath.endsWith(".svg")) {
    const img = svgDataUri(HERO_BADGE_AFTER_SVG);
    return {
      repo: repo.id,
      path: filePath,
      kind: "image",
      mime: "image/svg+xml",
      dataUri: img.dataUri,
      bytes: img.bytes,
      tooLarge: false,
    };
  }
  const file = repo.files.find((f) => f.path === filePath);
  const content = file?.diff
    ? file.diff
        .split("\n")
        .filter((line) => !line.startsWith("@@") && !line.startsWith("-"))
        .map((line) => (line.startsWith("+") ? line.slice(1) : line))
        .join("\n")
    : `// Demo preview for ${filePath || repo.name}\nexport const demo = true;\n`;
  const lines = content.split("\n");
  return {
    repo: repo.id,
    path: filePath,
    kind: "text",
    content,
    bytes: Buffer.byteLength(content, "utf8"),
    totalLines: lines.length,
    shownLines: lines.length,
    truncated: false,
    tooLarge: false,
    diff: file?.diff || "",
    diffTruncated: false,
    totalDiffLines: file?.totalDiffLines || 0,
  };
}
