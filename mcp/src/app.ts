import {
  App,
  McpUiOpenLinkResultSchema,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";
import {
  type Lang,
  type LocaleSetting,
  type Strings,
  formatRelativeTime,
  formatUpdatedLabel,
  resolveLang,
  translations,
} from "./i18n";

type GitState = "rebase" | "merge" | "cherry-pick" | "revert" | null;
type FileGroup = "conflict" | "staged" | "unstaged" | "untracked";
type FilterMode = "all" | "active" | "unpushed" | "pinned";

interface Prefs {
  pinned: string[];
  cleanCollapsed: boolean;
  autoRefresh: boolean;
  locale: LocaleSetting;
  projectDirs: string[];
}

interface RepoInfo {
  id: string;
  name: string;
  rootLabel?: string;
  branch: string;
  dirtyCount: number;
  stagedCount: number;
  unstagedCount: number;
  untrackedCount: number;
  conflictCount: number;
  ahead: number;
  behind: number;
  stashCount: number;
  gitState: GitState;
  lastCommitTimestamp: number | null;
  lastCommitSubject: string | null;
  pinned: boolean;
}

interface FileChange {
  group: FileGroup;
  code: string;
  path: string;
  origPath?: string | null;
  displayPath: string;
  isDirectory: boolean;
  isImage?: boolean;
  fileUri: string | null;
  additions: number;
  deletions: number;
  binary: boolean;
  diff?: string;
  diffTruncated?: boolean;
  totalDiffLines?: number;
}

interface ImageSide {
  dataUri: string | null;
  bytes: number;
  tooLarge: boolean;
}

interface ImageDiffData {
  repo: string;
  path: string;
  mime: string;
  isSvg: boolean;
  before: ImageSide | null;
  after: ImageSide | null;
}

interface FileContentData {
  repo: string;
  path: string;
  kind: "text" | "image" | "binary";
  content?: string;
  mime?: string;
  dataUri?: string | null;
  bytes: number;
  totalLines?: number;
  shownLines?: number;
  truncated?: boolean;
  tooLarge?: boolean;
  diff?: string;
  diffTruncated?: boolean;
  totalDiffLines?: number;
}

interface FileViewerState {
  repoId: string;
  repoName: string;
  path: string;
  fileUri: string | null;
  group: FileGroup | null;
  origPath: string | null;
  isImage: boolean;
  mode: "file" | "diff";
  loading: boolean;
  error: string | null;
  data: FileContentData | null;
  savedWindowScroll: number;
  savedDetailScroll: number;
}

interface CommitInfo {
  hash: string;
  subject: string;
  timestamp: number | null;
  author: string;
}

interface CommitDiffFile {
  path: string;
  origPath?: string | null;
  isImage?: boolean;
  additions: number;
  deletions: number;
  binary: boolean;
  diff?: string;
  diffTruncated?: boolean;
  totalDiffLines?: number;
}

interface CommitDiff {
  repo: string;
  hash: string;
  shortHash: string;
  subject: string;
  body: string;
  author: string;
  timestamp: number | null;
  totalAdditions: number;
  totalDeletions: number;
  totalFiles: number;
  filesTruncated: boolean;
  files: CommitDiffFile[];
}

interface StashInfo {
  ref: string;
  message: string;
  timestamp: number | null;
}

interface TagInfo {
  name: string;
  commitsSince: number;
}

interface RepoDetails {
  id: string;
  name: string;
  repoPath: string;
  branch: string;
  branches?: string[];
  ahead: number;
  behind: number;
  gitState: GitState;
  lastTag: TagInfo | null;
  stashes: StashInfo[];
  remoteUrl: string | null;
  hasPushGate: boolean;
  files: FileChange[];
  commits: CommitInfo[];
}

interface PushJob {
  repo: string;
  repoName?: string;
  status: "running" | "success" | "failed";
  startedAt: string;
  finishedAt: string | null;
  exitCode: number | null;
  lines: string[];
  lastLine: string;
  hasPushGate: boolean;
  errorCode?: string | null;
}

interface Payload {
  repos?: RepoInfo[];
  prefs?: Prefs;
  activeDirs?: string[];
  usingAutoDirs?: boolean;
  pushJobs?: Record<string, PushJob>;
  updatedAt?: string;
}

interface StatusFlash {
  repo: string;
  text: string;
  kind: "ok" | "err";
}

const app = new App({ name: "ProjectPulse", version: "1.3.0" }, {});

const rootEl = document.getElementById("app") as HTMLDivElement;
const tooltipEl = document.getElementById("tooltip") as HTMLDivElement;
const wideQuery = window.matchMedia("(min-width: 720px)");

const AUTO_REFRESH_INTERVAL_MS = 8_000;

let repos: RepoInfo[] = [];
let prefs: Prefs = {
  pinned: [],
  cleanCollapsed: false,
  autoRefresh: true,
  locale: "auto",
  projectDirs: [],
};
let activeDirs: string[] = [];
let usingAutoDirs = true;
let hostLocale = "";
let currentLang: Lang = resolveLang("auto");
let filter: FilterMode = "all";
let selectedRepo: string | null = null;
let settingsOpen = false;
let settingsFeedback: { text: string; kind: "ok" | "err" } | null = null;
let settingsFeedbackTimer: number | null = null;
const expanded = new Set<string>();
const openDiffs = new Set<string>();
const openCommits = new Set<string>();
const openCommitFiles = new Set<string>();
const commitDiffCache = new Map<string, CommitDiff>();
const loadingCommits = new Set<string>();
const imageDiffCache = new Map<string, ImageDiffData>();
const loadingImageDiffs = new Set<string>();
const imageDiffErrors = new Map<string, string>();
let imageCompareMode: "side" | "swipe" = "side";
const imageSwipePos = new Map<string, number>();
const svgViewMode = new Map<string, "preview" | "code">();
const imageDims = new Map<string, { w: number; h: number }>();
let fileViewer: FileViewerState | null = null;
let fileViewerWrap = false;
let fileViewerCopied = false;
let fileViewerCopyTimer: number | null = null;
const detailsCache = new Map<string, RepoDetails>();
const loadingRepos = new Set<string>();
const fetchingRepos = new Set<string>();
const pushJobs = new Map<string, PushJob>();
const openPushLogs = new Set<string>();
let pushConfirmRepo: string | null = null;
let pushConfirmTimer: number | null = null;
let pushPollTimer: number | null = null;
let lastPushSig = "";
let isRefreshing = false;
let isManualRefreshing = false;
let isFetchingAll = false;
let searchOpen = false;
let searchQuery = "";
let branchMenuRepo: string | null = null;
let branchInputDraft = "";
let discardConfirmKey: string | null = null;
let discardConfirmTimer: number | null = null;
let dropStashConfirmKey: string | null = null;
let dropStashConfirmTimer: number | null = null;
const pullingRepos = new Set<string>();
const committingRepos = new Set<string>();
const commitDrafts = new Map<string, string>();
let lastUpdatedAt: number | null = null;
let lastReposSignature = "";
let statusFlash: StatusFlash | null = null;
let flashTimer: number | null = null;

const recentlyChangedRepos = new Map<string, number>();
const prevRepoMap = new Map<string, string>();
let justOpenedKey: string | null = null;
let justPinnedRepo: string | null = null;
let animateListFilter = true;
let prevHealthCounts: [number, number, number, number] | null = null;

function markRepoChanged(repoId: string) {
  recentlyChangedRepos.set(repoId, Date.now() + 1300);
}

function isRepoJustChanged(repoId: string): boolean {
  const until = recentlyChangedRepos.get(repoId);
  if (!until) return false;
  if (Date.now() > until) {
    recentlyChangedRepos.delete(repoId);
    return false;
  }
  return true;
}

function triggerHeartbeat() {
  const el = rootEl.querySelector<SVGElement>(".brand-pulse");
  if (!el || !prefs.autoRefresh) return;
  el.classList.remove("is-beating");
  void el.getBoundingClientRect();
  el.classList.add("is-beating");
}

let canMessage = false;
let canContext = false;
let canOpenLinks = false;

function t(): Strings {
  return translations[currentLang];
}

function syncLang() {
  currentLang = resolveLang(prefs.locale, hostLocale);
  document.documentElement.lang = currentLang;
}

const SVG = {
  refresh: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9L13.5 5.5"/><path d="M13.5 2.5v3h-3"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  search: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L13.8 13.8"/></svg>`,
  plus: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>`,
  minus: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3.2 8h9.6"/></svg>`,
  undo: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6.5H9.5a3.5 3.5 0 1 1 0 7H6"/><path d="M6 4L3.5 6.5 6 9"/></svg>`,
  pin: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.7 2.3l4 4-1.5 1.5-1.1-.4-2.8 2.8.4 1.8-1.2 1.2-2.6-2.6-2.7 2.7-.5-.5 2.7-2.7L1.8 7.5 3 6.3l1.8.4 2.8-2.8-.4-1.1 2.5-.5z"/></svg>`,
  pinFilled: `<svg viewBox="0 0 16 16" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.7 2.3l4 4-1.5 1.5-1.1-.4-2.8 2.8.4 1.8-1.2 1.2-2.6-2.6-2.7 2.7-.5-.5 2.7-2.7L1.8 7.5 3 6.3l1.8.4 2.8-2.8-.4-1.1 2.5-.5z"/></svg>`,
  openFile: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2.5H4.5A1.5 1.5 0 0 0 3 4v8a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 13 12V6.5"/><path d="M9 2.5l4 4"/><path d="M7.5 9.5l3.5-3.5"/></svg>`,
  external: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5h4v4"/><path d="M13.5 2.5L7.5 8.5"/><path d="M11.5 9.5V12a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 12V6A1.5 1.5 0 0 1 4 4.5h2.5"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.2L5.2 8 10 12.8"/><path d="M5.5 8h7.5"/></svg>`,
  wrap: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h11"/><path d="M2.5 8h8.5a2 2 0 1 1 0 4H8.5"/><path d="M10 10.5L8.2 12l1.8 1.5"/><path d="M2.5 12h3.5"/></svg>`,
  copy: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M3 10.5H2.8A1.3 1.3 0 0 1 1.5 9.2V2.8A1.3 1.3 0 0 1 2.8 1.5h6.4a1.3 1.3 0 0 1 1.3 1.3V3"/></svg>`,
  download: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v7.5"/><path d="M5 7l3 3 3-3"/><path d="M2.5 12.5h11"/></svg>`,
  upload: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 10V2.5"/><path d="M5 5.5l3-3 3 3"/><path d="M2.5 12.5h11"/></svg>`,
  close: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6"/><path d="M11.8 4.2l-7.6 7.6"/></svg>`,
  context: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 4.5l-4.7 4.7a1.5 1.5 0 0 0 2.1 2.1l4.9-4.9a3 3 0 0 0-4.2-4.2L3.5 7.3a4.5 4.5 0 0 0 6.4 6.4l3.6-3.6"/></svg>`,
  spark: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2l1.2 3.8L13 7l-3.8 1.2L8 12l-1.2-3.8L3 7l3.8-1.2L8 2z"/></svg>`,
  tag: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.4 2.5H3.5a1 1 0 0 0-1 1v4.9a1 1 0 0 0 .3.7l5.5 5.5a1 1 0 0 0 1.4 0l4.9-4.9a1 1 0 0 0 0-1.4L9.1 2.8a1 1 0 0 0-.7-.3z"/><circle cx="5.7" cy="5.7" r="0.8" fill="currentColor" stroke="none"/></svg>`,
  stash: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5h11v8a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-8z"/><path d="M2.5 4.5l1.5-2h8l1.5 2"/><path d="M6.2 8h3.6"/></svg>`,
  chevronRight: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5l4.5 4.5L6 12.5"/></svg>`,
  chevronDown: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6"/></svg>`,
  pulseTrack: `<path class="bp-track" d="M1 8h4l1.8-5 2.4 9.5 2-6L13 8h8"/>`,
  pulseBeam: `<path class="bp-beam" d="M1 8h4l1.8-5 2.4 9.5 2-6L13 8h8"/>`,
  checkDraw: `<svg class="push-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4l3 3.1 6.6-6.8"/></svg>`,
};

function applyTheme(ctx: ReturnType<App["getHostContext"]>) {
  if (!ctx) return;
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.locale) {
    hostLocale = ctx.locale;
    syncLang();
  }
}

function updateCapabilities() {
  const caps = app.getHostCapabilities();
  canMessage = Boolean(caps?.message);
  canContext = Boolean(caps?.updateModelContext);
  canOpenLinks = caps?.openLinks !== undefined;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isRepoActive(r: RepoInfo): boolean {
  return (
    r.dirtyCount > 0 ||
    r.ahead > 0 ||
    r.behind > 0 ||
    r.conflictCount > 0 ||
    r.gitState !== null
  );
}

function isRepoUnpushed(r: RepoInfo): boolean {
  return r.ahead > 0 || r.behind > 0;
}

function isDefaultBranch(branch: string): boolean {
  return branch === "main" || branch === "master";
}

function sortActive(a: RepoInfo, b: RepoInfo): number {
  const aUrgent = a.conflictCount > 0 || a.gitState !== null ? 1 : 0;
  const bUrgent = b.conflictCount > 0 || b.gitState !== null ? 1 : 0;
  if (aUrgent !== bUrgent) return bUrgent - aUrgent;

  const aDirty = a.dirtyCount > 0 ? 1 : 0;
  const bDirty = b.dirtyCount > 0 ? 1 : 0;
  if (aDirty !== bDirty) return bDirty - aDirty;

  const aSync = a.ahead + a.behind > 0 ? 1 : 0;
  const bSync = b.ahead + b.behind > 0 ? 1 : 0;
  if (aSync !== bSync) return bSync - aSync;

  return a.name.localeCompare(b.name);
}

function sortPinned(a: RepoInfo, b: RepoInfo): number {
  const aAct = isRepoActive(a) ? 1 : 0;
  const bAct = isRepoActive(b) ? 1 : 0;
  if (aAct !== bAct) return bAct - aAct;
  return sortActive(a, b);
}

function getFilteredRepos(): RepoInfo[] {
  let base = repos;
  if (filter === "active") base = repos.filter(isRepoActive);
  else if (filter === "unpushed") base = repos.filter(isRepoUnpushed);
  else if (filter === "pinned") base = repos.filter((r) => r.pinned);
  const q = searchQuery.trim().toLowerCase();
  if (!q) return base;
  return base.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.branch.toLowerCase().includes(q) ||
      (r.rootLabel || "").toLowerCase().includes(q)
  );
}

function getOrderedVisibleRepos(): RepoInfo[] {
  const filtered = getFilteredRepos();
  const pinned = filtered.filter((r) => r.pinned).sort(sortPinned);
  const active = filtered.filter((r) => !r.pinned && isRepoActive(r)).sort(sortActive);
  const clean = filtered
    .filter((r) => !r.pinned && !isRepoActive(r))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...pinned, ...active, ...clean];
}

function setFlash(repoId: string, text: string, kind: "ok" | "err" = "ok") {
  statusFlash = { repo: repoId, text, kind };
  if (flashTimer !== null) window.clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => {
    statusFlash = null;
    flashTimer = null;
    render();
  }, 2600);
  render();
}

function setSettingsFeedback(text: string, kind: "ok" | "err" = "ok") {
  settingsFeedback = { text, kind };
  if (settingsFeedbackTimer !== null) window.clearTimeout(settingsFeedbackTimer);
  settingsFeedbackTimer = window.setTimeout(() => {
    settingsFeedback = null;
    settingsFeedbackTimer = null;
    render();
  }, 3500);
  render();
}

function splitPath(displayPath: string): { dir: string; base: string } {
  if (displayPath.includes(" → ")) {
    return { dir: "", base: displayPath };
  }
  const idx = displayPath.lastIndexOf("/");
  if (idx === -1) return { dir: "", base: displayPath };
  return { dir: displayPath.slice(0, idx + 1), base: displayPath.slice(idx + 1) };
}

function fileCodeClass(code: string): string {
  const c = code.trim();
  if (c.length === 2 && c !== "??") return "fc-conflict";
  if (c === "A" || c === "??") return "fc-add";
  if (c === "D") return "fc-del";
  if (c === "R" || c === "C") return "fc-ren";
  return "fc-mod";
}

function formatDiffHtml(diff: string): string {
  if (!diff.trim()) return "";
  return diff
    .split("\n")
    .map((line) => {
      const escaped = escapeHtml(line) || " ";
      if (line.startsWith("@@")) return `<div class="d-line d-hunk">${escaped}</div>`;
      if (line.startsWith("+")) return `<div class="d-line d-add">${escaped}</div>`;
      if (line.startsWith("-")) return `<div class="d-line d-del">${escaped}</div>`;
      if (line.startsWith("\\ No newline")) return `<div class="d-line d-sep">${escaped}</div>`;
      return `<div class="d-line d-ctx">${escaped}</div>`;
    })
    .join("");
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatSizeDelta(beforeBytes: number, afterBytes: number): string {
  if (beforeBytes <= 0) return "";
  const pct = Math.round(((afterBytes - beforeBytes) / beforeBytes) * 100);
  if (pct === 0) return "0%";
  return pct > 0 ? `+${pct}%` : `−${Math.abs(pct)}%`;
}

function formatDimText(key: string): string {
  const d = imageDims.get(key);
  return d ? `${d.w}×${d.h}` : "";
}

function invalidateWorkingImageDiffs(repoId: string, details: RepoDetails) {
  const prefix = `wt|${repoId}|`;
  for (const k of [...imageDiffCache.keys()]) {
    if (k.startsWith(prefix)) imageDiffCache.delete(k);
  }
  for (const k of [...imageDiffErrors.keys()]) {
    if (k.startsWith(prefix)) imageDiffErrors.delete(k);
  }
  for (const k of [...imageDims.keys()]) {
    if (k.startsWith(prefix)) imageDims.delete(k);
  }
  for (const file of details.files) {
    if (!file.isImage) continue;
    const diffKey = `${repoId}|${file.group}|${file.path}`;
    if (openDiffs.has(diffKey)) {
      const cacheKey = `wt|${diffKey}`;
      void loadImageDiff(cacheKey, {
        repo: repoId,
        path: file.path,
        origPath: file.origPath || undefined,
        group: file.group,
      });
    }
  }
}

const MAX_IMAGE_CACHE_ENTRIES = 16;

function setImageDiffCache(key: string, data: ImageDiffData) {
  if (imageDiffCache.has(key)) imageDiffCache.delete(key);
  imageDiffCache.set(key, data);
  while (imageDiffCache.size > MAX_IMAGE_CACHE_ENTRIES) {
    const oldest = imageDiffCache.keys().next().value;
    if (oldest === undefined) break;
    imageDiffCache.delete(oldest);
    imageDims.delete(`${oldest}:before`);
    imageDims.delete(`${oldest}:after`);
  }
}

async function loadImageDiff(
  cacheKey: string,
  params: { repo: string; path: string; origPath?: string; group?: FileGroup; hash?: string }
) {
  if (loadingImageDiffs.has(cacheKey)) return;
  loadingImageDiffs.add(cacheKey);
  imageDiffErrors.delete(cacheKey);
  render();
  try {
    const res = await app.callServerTool({
      name: "image_diff",
      arguments: params,
    });
    const payload = res.structuredContent as { imageDiff?: ImageDiffData } | undefined;
    if (payload?.imageDiff) {
      setImageDiffCache(cacheKey, payload.imageDiff);
    } else {
      imageDiffErrors.set(cacheKey, t().imageDiffFailed);
    }
  } catch {
    imageDiffErrors.set(cacheKey, t().imageDiffFailed);
  } finally {
    loadingImageDiffs.delete(cacheKey);
    render();
  }
}

function renderImageCard(
  label: string,
  sideClass: "is-before" | "is-after",
  side: ImageSide | null,
  dimKey: string
): string {
  const s = t();
  if (!side) return "";
  const dims = formatDimText(dimKey);
  const metaParts: string[] = [];
  if (dims) metaParts.push(`<span data-dim-out="${escapeHtml(dimKey)}">${escapeHtml(dims)}</span>`);
  else metaParts.push(`<span data-dim-out="${escapeHtml(dimKey)}"></span>`);
  metaParts.push(`<span>${escapeHtml(formatBytes(side.bytes))}</span>`);
  const body = side.tooLarge
    ? `<div class="img-too-large">${escapeHtml(s.imageTooLarge("2 MB"))} (${escapeHtml(formatBytes(side.bytes))})</div>`
    : side.dataUri
      ? `<div class="img-stage"><img class="img-preview" data-dim-key="${escapeHtml(dimKey)}" src="${escapeHtml(side.dataUri)}" alt="${escapeHtml(label)}" /></div>`
      : "";
  return `
    <div class="img-card ${sideClass}">
      <div class="img-card-head">
        <span class="img-card-label">${escapeHtml(label)}</span>
        <span class="img-card-meta">${metaParts.join("")}</span>
      </div>
      ${body}
    </div>
  `;
}

function renderImageDiffBox(
  cacheKey: string,
  textDiffHtml: string,
  hasTextDiff: boolean,
  animClass: string
): string {
  const s = t();
  const data = imageDiffCache.get(cacheKey);
  const isLoading = loadingImageDiffs.has(cacheKey);
  const err = imageDiffErrors.get(cacheKey);

  if (isLoading && !data) {
    return `<div class="img-diff-box ${animClass}"><div class="muted pad-sm">${escapeHtml(s.loadingImageDiff)}</div></div>`;
  }
  if (!data) {
    if (err) {
      return `<div class="img-diff-box ${animClass}"><div class="muted pad-sm">${escapeHtml(err)}</div>${hasTextDiff ? textDiffHtml : ""}</div>`;
    }
    return hasTextDiff ? textDiffHtml : "";
  }

  const hasBothImages = Boolean(data.before?.dataUri && data.after?.dataUri);
  const isSvgWithCode = data.isSvg && hasTextDiff;
  const svgMode = isSvgWithCode ? svgViewMode.get(cacheKey) || "preview" : "preview";
  const effectiveMode: "side" | "swipe" = hasBothImages ? imageCompareMode : "side";

  const metaItems: string[] = [];
  if (data.before && data.after) {
    const delta = formatSizeDelta(data.before.bytes, data.after.bytes);
    const deltaClass = data.after.bytes > data.before.bytes ? "stat-del" : data.after.bytes < data.before.bytes ? "stat-add" : "ps-muted";
    metaItems.push(
      `<span>${escapeHtml(formatBytes(data.before.bytes))} → ${escapeHtml(formatBytes(data.after.bytes))}</span>${
        delta ? ` <span class="${deltaClass}">(${escapeHtml(delta)})</span>` : ""
      }`
    );
  } else if (data.after) {
    metaItems.push(`<span>${escapeHtml(formatBytes(data.after.bytes))}</span>`);
  } else if (data.before) {
    metaItems.push(`<span>${escapeHtml(formatBytes(data.before.bytes))}</span>`);
  }

  const controls: string[] = [];
  if (hasBothImages && svgMode === "preview") {
    controls.push(`
      <div class="img-seg" role="group">
        <button class="img-seg-btn ${effectiveMode === "side" ? "is-active" : ""}" type="button" data-action="set-img-mode" data-mode="side">${escapeHtml(s.imageModeSide)}</button>
        <button class="img-seg-btn ${effectiveMode === "swipe" ? "is-active" : ""}" type="button" data-action="set-img-mode" data-mode="swipe">${escapeHtml(s.imageModeSwipe)}</button>
      </div>
    `);
  }
  if (isSvgWithCode) {
    controls.push(`
      <div class="img-seg" role="group">
        <button class="img-seg-btn ${svgMode === "preview" ? "is-active" : ""}" type="button" data-action="set-svg-mode" data-img-key="${escapeHtml(cacheKey)}" data-svg-mode="preview">${escapeHtml(s.imageModePreview)}</button>
        <button class="img-seg-btn ${svgMode === "code" ? "is-active" : ""}" type="button" data-action="set-svg-mode" data-img-key="${escapeHtml(cacheKey)}" data-svg-mode="code">${escapeHtml(s.imageModeCode)}</button>
      </div>
    `);
  }

  const barHtml = `
    <div class="img-diff-bar">
      <div class="img-diff-meta">${metaItems.join("")}</div>
      <div class="img-diff-controls">${controls.join("")}</div>
    </div>
  `;

  if (svgMode === "code" && hasTextDiff) {
    return `<div class="img-diff-box ${animClass}">${barHtml}</div>${textDiffHtml}`;
  }

  let bodyHtml = "";
  if (effectiveMode === "swipe" && hasBothImages && data.before?.dataUri && data.after?.dataUri) {
    const pos = imageSwipePos.get(cacheKey) ?? 50;
    const beforeDim = formatDimText(`${cacheKey}:before`);
    const afterDim = formatDimText(`${cacheKey}:after`);
    bodyHtml = `
      <div class="img-swipe-wrap">
        <div class="img-swipe-stage" style="--pos: ${pos}%">
          <img class="img-swipe-after" data-dim-key="${escapeHtml(cacheKey)}:after" src="${escapeHtml(data.after.dataUri)}" alt="${escapeHtml(s.imageAfter)}" />
          <img class="img-swipe-before" data-dim-key="${escapeHtml(cacheKey)}:before" src="${escapeHtml(data.before.dataUri)}" alt="${escapeHtml(s.imageBefore)}" />
          <div class="img-swipe-divider"><span class="img-swipe-handle">↔</span></div>
          <span class="img-swipe-tag img-swipe-tag-before">${escapeHtml(s.imageBefore)}<span data-dim-out="${escapeHtml(cacheKey)}:before">${beforeDim ? ` ${escapeHtml(beforeDim)}` : ""}</span></span>
          <span class="img-swipe-tag img-swipe-tag-after">${escapeHtml(s.imageAfter)}<span data-dim-out="${escapeHtml(cacheKey)}:after">${afterDim ? ` ${escapeHtml(afterDim)}` : ""}</span></span>
          <input class="img-swipe-range" type="range" min="0" max="100" value="${pos}" data-swipe-key="${escapeHtml(cacheKey)}" aria-label="${escapeHtml(s.imageSliderAria)}" />
        </div>
      </div>
    `;
  } else {
    const hasOneSide = Boolean(data.before) !== Boolean(data.after);
    const beforeLabel = !data.after ? s.imageDeleted : s.imageBefore;
    const afterLabel = !data.before ? s.imageAdded : s.imageAfter;
    bodyHtml = `
      <div class="img-side-grid ${hasOneSide ? "is-single" : ""}">
        ${renderImageCard(beforeLabel, "is-before", data.before, `${cacheKey}:before`)}
        ${renderImageCard(afterLabel, "is-after", data.after, `${cacheKey}:after`)}
      </div>
    `;
  }

  return `<div class="img-diff-box ${animClass}">${barHtml}${bodyHtml}</div>`;
}

function renderFileRow(repoId: string, file: FileChange): string {
  const s = t();
  const diffKey = `${repoId}|${file.group}|${file.path}`;
  const imgKey = `wt|${diffKey}`;
  const hasDiff = Boolean(file.diff && file.diff.trim());
  const canExpand = hasDiff || Boolean(file.isImage);
  const isOpen = openDiffs.has(diffKey);
  const { dir, base } = splitPath(file.displayPath);

  const statsHtml =
    file.isImage && (file.binary || file.group === "untracked")
      ? `<span class="stat-img">${escapeHtml(s.imageShort)}</span>`
      : file.binary
        ? `<span class="stat-bin">${escapeHtml(s.binaryShort)}</span>`
        : file.group === "untracked"
          ? `<span class="stat-new">${escapeHtml(s.newShort)}</span>`
          : `${file.additions > 0 ? `<span class="stat-add">+${file.additions}</span>` : ""}${
              file.deletions > 0 ? `<span class="stat-del">−${file.deletions}</span>` : ""
            }`;

  const openBtn = file.fileUri
    ? `<button class="icon-btn file-open-btn" type="button" data-tip="${escapeHtml(s.openFileTip)}" aria-label="${escapeHtml(s.openFileTip)}" data-action="open-file" data-repo="${escapeHtml(repoId)}" data-path="${escapeHtml(file.path)}" data-group="${escapeHtml(file.group)}" data-orig-path="${escapeHtml(file.origPath || "")}" data-is-image="${file.isImage ? "1" : "0"}" data-uri="${escapeHtml(file.fileUri)}">${SVG.openFile}</button>`
    : "";

  const fileActions: string[] = [];
  if (file.group === "staged") {
    fileActions.push(
      `<button class="icon-btn file-act-btn" type="button" data-tip="${escapeHtml(s.unstageBtnTip)}" aria-label="${escapeHtml(s.unstageBtnTip)}" data-action="unstage-file" data-repo="${escapeHtml(repoId)}" data-path="${escapeHtml(file.path)}">${SVG.minus}</button>`
    );
  } else if (file.group === "unstaged") {
    const discKey = `${repoId}|${file.path}`;
    const isConfirm = discardConfirmKey === discKey;
    fileActions.push(
      `<button class="icon-btn file-act-btn ${isConfirm ? "file-act-danger" : ""}" type="button" data-tip="${escapeHtml(
        isConfirm ? s.discardConfirmTip : s.discardTip
      )}" aria-label="${escapeHtml(isConfirm ? s.discardConfirmTip : s.discardTip)}" data-action="discard-file" data-repo="${escapeHtml(repoId)}" data-path="${escapeHtml(file.path)}">${SVG.undo}</button>`
    );
    fileActions.push(
      `<button class="icon-btn file-act-btn" type="button" data-tip="${escapeHtml(s.stageBtnTip)}" aria-label="${escapeHtml(s.stageBtnTip)}" data-action="stage-file" data-repo="${escapeHtml(repoId)}" data-path="${escapeHtml(file.path)}">${SVG.plus}</button>`
    );
  } else if (file.group === "untracked") {
    fileActions.push(
      `<button class="icon-btn file-act-btn" type="button" data-tip="${escapeHtml(s.stageBtnTip)}" aria-label="${escapeHtml(s.stageBtnTip)}" data-action="stage-file" data-repo="${escapeHtml(repoId)}" data-path="${escapeHtml(file.path)}">${SVG.plus}</button>`
    );
  }

  const animClass = justOpenedKey === `diff:${diffKey}` ? "anim-reveal" : "";
  const textDiffHtml = hasDiff
    ? `<div class="diff-box ${file.isImage ? "" : animClass}">${formatDiffHtml(file.diff || "")}${
        file.diffTruncated
          ? `<div class="d-line d-sep">${escapeHtml(s.hiddenLines((file.totalDiffLines || 0) - 80))}</div>`
          : ""
      }</div>`
    : "";
  const diffHtml = isOpen
    ? file.isImage
      ? renderImageDiffBox(imgKey, textDiffHtml, hasDiff, animClass)
      : textDiffHtml
    : "";

  return `
    <div class="file-item ${isOpen ? "is-open" : ""}">
      <div class="file-row ${canExpand ? "is-clickable" : ""}" ${
        canExpand
          ? `data-action="toggle-diff" data-diff-key="${escapeHtml(diffKey)}" data-repo="${escapeHtml(repoId)}" data-group="${escapeHtml(file.group)}" data-path="${escapeHtml(file.path)}" data-orig-path="${escapeHtml(file.origPath || "")}" data-is-image="${file.isImage ? "1" : "0"}" role="button" tabindex="0"`
          : ""
      }>
        <span class="file-caret">${canExpand ? (isOpen ? SVG.chevronDown : SVG.chevronRight) : ""}</span>
        <code class="f-code ${fileCodeClass(file.code)}">${escapeHtml(file.code)}</code>
        <span class="f-path" title="${escapeHtml(file.displayPath)}">${
          dir ? `<span class="f-dir">${escapeHtml(dir)}</span>` : ""
        }<span class="f-base">${escapeHtml(base)}</span></span>
        <span class="f-stats">${statsHtml}</span>
        <span class="file-actions">${fileActions.join("")}${openBtn}</span>
      </div>
      ${diffHtml}
    </div>
  `;
}

function renderFileGroup(
  repoId: string,
  title: string,
  files: FileChange[],
  accentClass = "",
  headerAction = ""
): string {
  if (files.length === 0) return "";
  return `
    <div class="detail-section">
      <div class="section-head-row">
        <div class="section-head ${accentClass}">
          <span>${escapeHtml(title)}</span>
          <span class="section-count">${files.length}</span>
        </div>
        ${headerAction}
      </div>
      <div class="file-list">
        ${files.map((f) => renderFileRow(repoId, f)).join("")}
      </div>
    </div>
  `;
}

function renderCommitItem(repoId: string, c: CommitInfo): string {
  const s = t();
  const key = `${repoId}|${c.hash}`;
  const isOpen = openCommits.has(key);
  const isLoading = loadingCommits.has(key);
  const cd = commitDiffCache.get(key);

  let bodyHtml = "";
  if (isOpen) {
    if (isLoading && !cd) {
      bodyHtml = `<div class="commit-detail"><div class="muted pad-sm">${escapeHtml(s.loadingCommitDiff)}</div></div>`;
    } else if (!cd) {
      bodyHtml = `<div class="commit-detail"><div class="muted pad-sm">${escapeHtml(s.commitDiffFailed)}</div></div>`;
    } else {
      const filesHtml =
        cd.files.length === 0
          ? `<div class="muted pad-sm">${escapeHtml(s.commitNoChanges)}</div>`
          : `<div class="commit-files">${cd.files
              .map((f) => {
                const fKey = `${repoId}|${c.hash}|${f.path}`;
                const imgKey = `commit|${fKey}`;
                const hasDiff = Boolean(f.diff && f.diff.trim());
                const canExpand = hasDiff || Boolean(f.isImage);
                const fOpen = openCommitFiles.has(fKey);
                const { dir, base } = splitPath(f.path);
                const stats =
                  f.isImage && f.binary
                    ? `<span class="stat-img">${escapeHtml(s.imageShort)}</span>`
                    : f.binary
                      ? `<span class="stat-bin">${escapeHtml(s.binaryShort)}</span>`
                      : `${f.additions > 0 ? `<span class="stat-add">+${f.additions}</span>` : ""}${
                          f.deletions > 0 ? `<span class="stat-del">−${f.deletions}</span>` : ""
                        }`;
                const animClass = justOpenedKey === `cfile:${fKey}` ? "anim-reveal" : "";
                const textDiffHtml = hasDiff
                  ? `<div class="diff-box ${f.isImage ? "" : animClass}">${formatDiffHtml(f.diff || "")}${
                      f.diffTruncated
                        ? `<div class="d-line d-sep">${escapeHtml(s.hiddenLines((f.totalDiffLines || 0) - 80))}</div>`
                        : ""
                    }</div>`
                  : "";
                const expandedHtml = fOpen
                  ? f.isImage
                    ? renderImageDiffBox(imgKey, textDiffHtml, hasDiff, animClass)
                    : textDiffHtml
                  : "";
                return `
                  <div class="file-item ${fOpen ? "is-open" : ""}">
                    <div class="file-row ${canExpand ? "is-clickable" : ""}" ${
                      canExpand
                        ? `data-action="toggle-commit-file" data-cfile-key="${escapeHtml(fKey)}" data-repo="${escapeHtml(repoId)}" data-hash="${escapeHtml(c.hash)}" data-path="${escapeHtml(f.path)}" data-orig-path="${escapeHtml(f.origPath || "")}" data-is-image="${f.isImage ? "1" : "0"}" role="button" tabindex="0"`
                        : ""
                    }>
                      <span class="file-caret">${canExpand ? (fOpen ? SVG.chevronDown : SVG.chevronRight) : ""}</span>
                      <span class="f-path" title="${escapeHtml(f.path)}">${
                        dir ? `<span class="f-dir">${escapeHtml(dir)}</span>` : ""
                      }<span class="f-base">${escapeHtml(base)}</span></span>
                      <span class="f-stats">${stats}</span>
                    </div>
                    ${expandedHtml}
                  </div>
                `;
              })
              .join("")}${
              cd.filesTruncated
                ? `<div class="muted pad-sm">${escapeHtml(s.hiddenFiles(cd.totalFiles - cd.files.length))}</div>`
                : ""
            }</div>`;

      bodyHtml = `
        <div class="commit-detail ${justOpenedKey === `commit:${key}` ? "anim-reveal" : ""}">
          <div class="commit-detail-head">
            <div class="commit-detail-subject">${escapeHtml(cd.subject)}</div>
            <div class="commit-detail-meta">
              <span>${escapeHtml(cd.author || s.unknownAuthor)}</span>
              <span>·</span>
              <span>${escapeHtml(s.fileCount(cd.totalFiles))}</span>
              ${cd.totalAdditions > 0 ? `<span class="stat-add">+${cd.totalAdditions}</span>` : ""}
              ${cd.totalDeletions > 0 ? `<span class="stat-del">−${cd.totalDeletions}</span>` : ""}
            </div>
            ${cd.body ? `<pre class="commit-body">${escapeHtml(cd.body)}</pre>` : ""}
          </div>
          ${filesHtml}
        </div>
      `;
    }
  }

  return `
    <div class="commit-item ${isOpen ? "is-open" : ""}">
      <div class="commit-row is-clickable" data-action="toggle-commit" data-repo="${escapeHtml(repoId)}" data-hash="${escapeHtml(c.hash)}" data-tip="${escapeHtml(
        isOpen ? s.commitHideTip : s.commitShowTip
      )}" aria-label="${escapeHtml(isOpen ? s.commitHideTip : s.commitShowTip)}" role="button" tabindex="0">
        <span class="file-caret">${isOpen ? SVG.chevronDown : SVG.chevronRight}</span>
        <code class="commit-hash">${escapeHtml(c.hash)}</code>
        <span class="commit-subject" title="${escapeHtml(c.subject)}">${escapeHtml(c.subject)}</span>
        <span class="time-muted">${escapeHtml(formatRelativeTime(c.timestamp, currentLang))}</span>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function renderPushBanner(repoId: string): string {
  const s = t();
  const job = pushJobs.get(repoId);
  if (!job) return "";
  const isLogOpen = openPushLogs.has(repoId);
  const statusClass =
    job.status === "running"
      ? "is-running"
      : job.status === "success"
        ? "is-success"
        : "is-failed";
  const title =
    job.status === "running"
      ? s.pushTitleRunning(job.hasPushGate)
      : job.status === "success"
        ? s.pushTitleSuccess
        : s.pushTitleFailed(job.exitCode);

  const previewLine =
    job.errorCode
      ? s.errorByCode(job.errorCode, job.lastLine)
      : job.lastLine || (job.status === "running" ? s.pushStarting(job.hasPushGate) : "");

  const logBtn =
    job.lines.length > 0
      ? `<button class="push-mini-btn" type="button" data-action="toggle-push-log" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(
          isLogOpen ? s.logHideTip : s.logShowTip
        )}" aria-label="${escapeHtml(isLogOpen ? s.logHideTip : s.logShowTip)}">${escapeHtml(isLogOpen ? s.logHide : s.logShow)}</button>`
      : "";
  const chatBtn =
    job.status === "failed" && canMessage
      ? `<button class="push-mini-btn is-accent" type="button" data-action="prompt-push-error" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.sendErrorToChatTip)}" aria-label="${escapeHtml(s.sendErrorToChatTip)}">${escapeHtml(s.sendErrorToChat)}</button>`
      : "";
  const dismissBtn =
    job.status !== "running"
      ? `<button class="icon-btn push-dismiss-btn" type="button" data-action="dismiss-push" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.dismissTip)}" aria-label="${escapeHtml(s.dismissTip)}">${SVG.close}</button>`
      : "";

  const logHtml =
    isLogOpen && job.lines.length > 0
      ? `<pre class="push-log ${justOpenedKey === `pushlog:${repoId}` ? "anim-reveal" : ""}">${escapeHtml(job.lines.join("\n"))}</pre>`
      : "";

  const indicatorHtml =
    job.status === "success"
      ? SVG.checkDraw
      : `<span class="push-status-dot" aria-hidden="true"></span>`;

  return `
    <div class="push-banner ${statusClass}">
      <div class="push-banner-head">
        ${indicatorHtml}
        <div class="push-banner-text">
          <div class="push-banner-title">${escapeHtml(title)}</div>
          ${previewLine ? `<div class="push-last-line" title="${escapeHtml(previewLine)}">${escapeHtml(previewLine)}</div>` : ""}
        </div>
        <div class="push-banner-actions">
          ${logBtn}
          ${chatBtn}
          ${dismissBtn}
        </div>
      </div>
      ${logHtml}
    </div>
  `;
}

function renderBranchMenu(repoId: string, d: RepoDetails): string {
  if (branchMenuRepo !== repoId) return "";
  const s = t();
  const branches = Array.isArray(d.branches) && d.branches.length > 0 ? d.branches : [d.branch];
  return `
    <div class="branch-menu ${justOpenedKey === `branch:${repoId}` ? "anim-reveal" : ""}">
      <div class="branch-menu-title">${escapeHtml(s.localBranchesLabel)}</div>
      <div class="branch-list">
        ${branches
          .map(
            (b) =>
              `<button class="branch-item ${b === d.branch ? "is-current" : ""}" type="button" data-action="switch-branch" data-repo="${escapeHtml(repoId)}" data-branch="${escapeHtml(b)}"><code>${escapeHtml(b)}</code>${b === d.branch ? `<span class="branch-check">✓</span>` : ""}</button>`
          )
          .join("")}
      </div>
      <div class="branch-create">
        <input class="branch-input" type="text" data-focus-id="branch:${escapeHtml(repoId)}" data-branch-repo="${escapeHtml(repoId)}" placeholder="${escapeHtml(s.newBranchPlaceholder)}" value="${escapeHtml(branchInputDraft)}" />
        <button class="push-mini-btn is-info" type="button" data-action="create-branch" data-repo="${escapeHtml(repoId)}">${escapeHtml(s.createBranchBtn)}</button>
      </div>
    </div>
  `;
}

function renderDetailsContent(repoId: string, mode: "inline" | "pane"): string {
  const s = t();
  if (loadingRepos.has(repoId) && !detailsCache.has(repoId)) {
    return `<div class="details details-${mode}"><div class="muted pad-sm">${escapeHtml(s.loadingDetails)}</div></div>`;
  }
  const d = detailsCache.get(repoId);
  if (!d) {
    return `<div class="details details-${mode}"><div class="muted pad-sm">${escapeHtml(s.noDetails)}</div></div>`;
  }

  const repoSummary = repos.find((r) => r.id === repoId);
  const isFetching = fetchingRepos.has(repoId);
  const flash = statusFlash && statusFlash.repo === repoId ? statusFlash : null;

  const metaBadges: string[] = [];
  if (d.gitState) {
    metaBadges.push(`<span class="chip chip-danger">${escapeHtml(s.gitStateLabel(d.gitState))}</span>`);
  }
  if (d.ahead > 0) {
    metaBadges.push(`<span class="chip chip-info">${escapeHtml(s.aheadChip(d.ahead))}</span>`);
  }
  if (d.behind > 0) {
    metaBadges.push(`<span class="chip chip-warn">${escapeHtml(s.behindChip(d.behind))}</span>`);
  }
  if (d.lastTag) {
    const tagText =
      d.lastTag.commitsSince > 0 ? `${d.lastTag.name} +${d.lastTag.commitsSince}` : d.lastTag.name;
    metaBadges.push(`<span class="chip chip-neutral">${SVG.tag}<span>${escapeHtml(tagText)}</span></span>`);
  }
  if (d.stashes.length > 0) {
    metaBadges.push(
      `<span class="chip chip-neutral">${SVG.stash}<span>${escapeHtml(s.stashCount(d.stashes.length))}</span></span>`
    );
  }

  const actionBtns: string[] = [];
  const isPulling = pullingRepos.has(repoId);
  if (d.behind > 0 && !d.gitState) {
    actionBtns.push(
      `<button class="act-btn act-btn-pull" type="button" data-action="pull-repo" data-repo="${escapeHtml(repoId)}" ${
        isPulling ? "disabled" : ""
      } data-tip="${escapeHtml(
        d.files.some((f) => f.group !== "untracked") ? s.pullDirtyTip : s.pullTip
      )}" aria-label="${escapeHtml(s.pullBtn(d.behind))}">${SVG.download}<span>${escapeHtml(
        isPulling ? s.pullingBtn : s.pullBtn(d.behind)
      )}</span></button>`
    );
  }
  const pushJob = pushJobs.get(repoId);
  const canShowPush =
    (d.ahead > 0 && d.behind === 0 && !d.gitState) || pushJob?.status === "running";
  if (canShowPush) {
    if (pushJob?.status === "running") {
      actionBtns.push(
        `<button class="act-btn act-btn-push is-busy" type="button" disabled data-tip="${escapeHtml(
          s.pushRunningTip(pushJob.hasPushGate)
        )}" aria-label="${escapeHtml(s.pushRunningBtn)}">${SVG.upload}<span>${escapeHtml(s.pushRunningBtn)}</span></button>`
      );
    } else if (pushConfirmRepo === repoId) {
      actionBtns.push(
        `<button class="act-btn act-btn-confirm" type="button" data-action="push-repo" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.pushConfirmTip)}" aria-label="${escapeHtml(s.pushConfirmBtn(d.ahead))}">${SVG.upload}<span>${escapeHtml(s.pushConfirmBtn(d.ahead))}</span></button>`
      );
    } else {
      const gateTip = d.hasPushGate ? s.pushGateTip : s.pushTip;
      actionBtns.push(
        `<button class="act-btn act-btn-push" type="button" data-action="push-repo" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(gateTip)}" aria-label="${escapeHtml(s.pushBtn(d.ahead))}">${SVG.upload}<span>${escapeHtml(s.pushBtn(d.ahead))}</span></button>`
      );
    }
  }
  actionBtns.push(
    `<button class="act-btn ${isFetching ? "is-busy" : ""}" type="button" data-action="fetch-repo" data-repo="${escapeHtml(repoId)}" ${
      isFetching ? "disabled" : ""
    } data-tip="${escapeHtml(s.fetchTip)}" aria-label="${escapeHtml(s.fetchBtn)}">${SVG.download}<span>${escapeHtml(
      isFetching ? s.fetchBusy : s.fetchBtn
    )}</span></button>`
  );
  if (d.files.length > 0 && !d.gitState) {
    actionBtns.push(
      `<button class="act-btn" type="button" data-action="stash-push" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.stashTip)}" aria-label="${escapeHtml(s.stashBtn)}">${SVG.stash}<span>${escapeHtml(s.stashBtn)}</span></button>`
    );
  }
  if (d.remoteUrl && canOpenLinks) {
    actionBtns.push(
      `<button class="act-btn" type="button" data-action="open-remote" data-url="${escapeHtml(d.remoteUrl)}" data-tip="${escapeHtml(s.githubTip)}" aria-label="${escapeHtml(s.githubBtn)}">${SVG.external}<span>${escapeHtml(s.githubBtn)}</span></button>`
    );
  }
  if (canContext) {
    actionBtns.push(
      `<button class="act-btn" type="button" data-action="attach-context" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.contextTip)}" aria-label="${escapeHtml(s.contextBtn)}">${SVG.context}<span>${escapeHtml(s.contextBtn)}</span></button>`
    );
  }
  if (canMessage && d.files.length > 0) {
    actionBtns.push(
      `<button class="act-btn" type="button" data-action="prompt-review" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.reviewTip)}" aria-label="${escapeHtml(s.reviewBtn)}">${SVG.spark}<span>${escapeHtml(s.reviewBtn)}</span></button>`
    );
    actionBtns.push(
      `<button class="act-btn" type="button" data-action="prompt-commit" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.commitTip)}" aria-label="${escapeHtml(s.commitBtn)}">${SVG.spark}<span>${escapeHtml(s.commitBtn)}</span></button>`
    );
  }

  const branchChipBtn = `<button class="branch branch-btn ${isDefaultBranch(d.branch) ? "" : "branch-feature"}" type="button" data-action="toggle-branch-menu" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.branchSwitchTip)}" aria-label="${escapeHtml(s.branchSwitchTip)}">${escapeHtml(d.branch)} ▾</button>`;

  const headerHtml =
    mode === "pane"
      ? `<div class="pane-head">
          <div class="pane-title-row">
            <h2 class="pane-title">${escapeHtml(d.name)}</h2>
            ${branchChipBtn}
            <button class="icon-btn pin-btn ${repoSummary?.pinned ? "is-pinned" : ""} ${justPinnedRepo === repoId ? "is-just-pinned" : ""}" type="button" data-action="toggle-pin" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(
              repoSummary?.pinned ? s.unpinTip : s.pinTip
            )}" aria-label="${escapeHtml(repoSummary?.pinned ? s.unpinTip : s.pinTip)}">${
              repoSummary?.pinned ? SVG.pinFilled : SVG.pin
            }</button>
          </div>
          ${renderBranchMenu(repoId, d)}
          ${metaBadges.length ? `<div class="chip-row">${metaBadges.join("")}</div>` : ""}
        </div>`
      : `<div class="inline-branch-head">
          <div class="chip-row">${branchChipBtn}${metaBadges.join("")}</div>
          ${renderBranchMenu(repoId, d)}
        </div>`;

  const conflicts = d.files.filter((f) => f.group === "conflict");
  const staged = d.files.filter((f) => f.group === "staged");
  const unstaged = d.files.filter((f) => f.group === "unstaged");
  const untracked = d.files.filter((f) => f.group === "untracked");

  const unstageAllAction =
    staged.length > 0 && !d.gitState
      ? `<button class="section-action" type="button" data-action="unstage-all" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.unstageAllTip)}">${escapeHtml(s.unstageAllBtn)}</button>`
      : "";
  const stageAllAction =
    unstaged.length + untracked.length > 0 && !d.gitState
      ? `<button class="section-action" type="button" data-action="stage-all" data-repo="${escapeHtml(repoId)}" data-tip="${escapeHtml(s.stageAllTip)}">${escapeHtml(s.stageAllBtn)}</button>`
      : "";

  const isCommitting = committingRepos.has(repoId);
  const draft = commitDrafts.get(repoId) || "";
  const canCommitNow = staged.length > 0 && draft.trim().length > 0 && !isCommitting;
  const commitBoxHtml =
    d.files.length > 0 && !d.gitState
      ? `<div class="commit-bar">
          <input class="commit-input" type="text" data-focus-id="commit:${escapeHtml(repoId)}" data-commit-repo="${escapeHtml(repoId)}" placeholder="${escapeHtml(s.commitPlaceholder)}" value="${escapeHtml(draft)}" ${
            isCommitting ? "disabled" : ""
          } />
          <button class="act-btn ${staged.length > 0 ? "act-btn-push" : ""}" type="button" data-action="commit-repo" data-repo="${escapeHtml(repoId)}" ${
            canCommitNow ? "" : "disabled"
          } data-tip="${escapeHtml(staged.length > 0 ? s.commitActionTip : s.commitNeedStagedTip)}">${escapeHtml(
            isCommitting ? s.committingBtn : s.commitActionBtn(staged.length)
          )}</button>
        </div>`
      : "";

  const filesSection =
    d.files.length > 0
      ? [
          renderFileGroup(repoId, s.conflictsGroup, conflicts, "section-danger"),
          renderFileGroup(repoId, s.stagedGroup, staged, "section-ok", unstageAllAction),
          renderFileGroup(repoId, s.modifiedGroup, unstaged, "", unstaged.length > 0 ? stageAllAction : ""),
          renderFileGroup(repoId, s.untrackedGroup, untracked, "", unstaged.length === 0 ? stageAllAction : ""),
        ].join("")
      : `<div class="clean-note">${escapeHtml(s.noUncommitted)}</div>`;

  const stashesSection =
    d.stashes.length > 0
      ? `<div class="detail-section">
          <div class="section-head">
            <span>${escapeHtml(s.stashesGroup)}</span>
            <span class="section-count">${d.stashes.length}</span>
          </div>
          <div class="simple-list">
            ${d.stashes
              .map((st) => {
                const dropKey = `${repoId}|${st.ref}`;
                const isDropConfirm = dropStashConfirmKey === dropKey;
                return `
              <div class="stash-row">
                <code class="commit-hash">${escapeHtml(st.ref)}</code>
                <span class="stash-msg" title="${escapeHtml(st.message)}">${escapeHtml(st.message)}</span>
                <span class="time-muted">${escapeHtml(formatRelativeTime(st.timestamp, currentLang))}</span>
                <span class="stash-actions">
                  <button class="push-mini-btn" type="button" data-action="stash-pop" data-repo="${escapeHtml(repoId)}" data-ref="${escapeHtml(st.ref)}" data-tip="${escapeHtml(s.stashPopTip)}">${escapeHtml(s.stashPopBtn)}</button>
                  <button class="icon-btn file-act-btn ${isDropConfirm ? "file-act-danger" : ""}" type="button" data-action="stash-drop" data-repo="${escapeHtml(repoId)}" data-ref="${escapeHtml(st.ref)}" data-tip="${escapeHtml(isDropConfirm ? s.stashDropConfirmTip : s.stashDropTip)}" aria-label="${escapeHtml(isDropConfirm ? s.stashDropConfirmTip : s.stashDropTip)}">${SVG.close}</button>
                </span>
              </div>`;
              })
              .join("")}
          </div>
        </div>`
      : "";

  const commitsSection =
    d.commits.length > 0
      ? `<div class="detail-section">
          <div class="section-head">
            <span>${escapeHtml(s.recentCommits)}</span>
          </div>
          <div class="commit-list">
            ${d.commits.map((c) => renderCommitItem(repoId, c)).join("")}
          </div>
        </div>`
      : "";

  return `
    <div class="details details-${mode} ${mode === "inline" && justOpenedKey === `repo:${repoId}` ? "anim-reveal" : ""}">
      ${headerHtml}
      <div class="action-bar">
        <div class="action-buttons">${actionBtns.join("")}</div>
        ${
          flash
            ? `<span class="flash ${flash.kind === "err" ? "flash-err" : "flash-ok"}">${escapeHtml(flash.text)}</span>`
            : ""
        }
      </div>
      ${renderPushBanner(repoId)}
      ${commitBoxHtml}
      ${filesSection}
      ${stashesSection}
      ${commitsSection}
    </div>
  `;
}

function renderRepoRow(repo: RepoInfo, variant: "active" | "clean", staggerIndex = 0): string {
  const s = t();
  const isWide = wideQuery.matches;
  const isExpanded = !isWide && expanded.has(repo.id);
  const isSelected = isWide && selectedRepo === repo.id;
  const isChanged = isRepoJustChanged(repo.id);
  const relTime = formatRelativeTime(repo.lastCommitTimestamp, currentLang);

  const signals: string[] = [];
  const rowPushJob = pushJobs.get(repo.id);
  if (rowPushJob?.status === "running") {
    signals.push(`<span class="sig sig-push-run">${escapeHtml(s.pushBadgeRunning)}</span>`);
  } else if (rowPushJob?.status === "failed") {
    signals.push(`<span class="sig sig-push-err">${escapeHtml(s.pushBadgeFailed)}</span>`);
  }
  if (repo.gitState) {
    signals.push(`<span class="sig sig-danger">${escapeHtml(s.gitStateLabel(repo.gitState))}</span>`);
  }
  if (repo.conflictCount > 0) {
    signals.push(`<span class="sig sig-danger">${repo.conflictCount} ${escapeHtml(s.conflictShort)}</span>`);
  }
  if (repo.dirtyCount > 0 && repo.conflictCount === 0) {
    signals.push(`<span class="sig sig-dirty">${repo.dirtyCount}</span>`);
  }
  if (repo.ahead > 0) {
    signals.push(`<span class="sig sig-ahead">↑${repo.ahead}</span>`);
  }
  if (repo.behind > 0) {
    signals.push(`<span class="sig sig-behind">↓${repo.behind}</span>`);
  }
  if (repo.stashCount > 0) {
    signals.push(
      `<span class="sig sig-stash" data-tip="${escapeHtml(s.stashCount(repo.stashCount))}">${SVG.stash}${repo.stashCount}</span>`
    );
  }

  const dotClass =
    repo.conflictCount > 0 || repo.gitState
      ? "dot-danger"
      : repo.dirtyCount > 0
        ? "dot-dirty"
        : repo.ahead > 0 || repo.behind > 0
          ? "dot-sync"
          : "dot-clean";

  return `
    <div class="repo-entry ${isExpanded ? "is-open" : ""} ${isSelected ? "is-selected" : ""} ${
      isChanged ? "is-just-changed" : ""
    } ${animateListFilter ? "anim-stagger" : ""}"${
      animateListFilter ? ` style="--stagger-i:${staggerIndex}"` : ""
    }>
      <div class="repo-row repo-${variant}" data-action="select-repo" data-repo="${escapeHtml(repo.id)}" role="button" tabindex="0">
        <div class="repo-lead">
          <span class="dot ${dotClass}" aria-hidden="true"></span>
          <button class="icon-btn pin-btn ${repo.pinned ? "is-pinned" : ""} ${justPinnedRepo === repo.id ? "is-just-pinned" : ""}" type="button" data-action="toggle-pin" data-repo="${escapeHtml(repo.id)}" data-tip="${escapeHtml(
            repo.pinned ? s.unpinTip : s.pinTip
          )}" aria-label="${escapeHtml(repo.pinned ? s.unpinTip : s.pinTip)}">${
            repo.pinned ? SVG.pinFilled : SVG.pin
          }</button>
        </div>
        <div class="repo-main">
          <div class="repo-line1">
            <span class="repo-name">${escapeHtml(repo.name)}</span>
            <code class="branch ${isDefaultBranch(repo.branch) ? "" : "branch-feature"}">${escapeHtml(repo.branch)}</code>
          </div>
          <div class="repo-line2">${relTime ? escapeHtml(relTime) : "&nbsp;"}</div>
        </div>
        <div class="repo-right">
          ${signals.join("")}
        </div>
      </div>
      ${isExpanded ? `<div class="narrow-only">${renderDetailsContent(repo.id, "inline")}</div>` : ""}
    </div>
  `;
}

function renderGroup(
  title: string,
  items: RepoInfo[],
  variant: "active" | "clean",
  collapsible = false,
  collapsed = false,
  staggerOffset = 0
): string {
  const s = t();
  if (items.length === 0) return "";
  const header = collapsible
    ? `<button class="group-head is-clickable" type="button" data-action="toggle-clean" data-tip="${escapeHtml(
        collapsed ? s.cleanShowTip : s.cleanHideTip
      )}" aria-label="${escapeHtml(collapsed ? s.cleanShowTip : s.cleanHideTip)}">
        <span class="group-caret">${collapsed ? SVG.chevronRight : SVG.chevronDown}</span>
        <span>${escapeHtml(title)}</span>
        <span class="group-count">${items.length}</span>
      </button>`
    : `<div class="group-head">
        <span>${escapeHtml(title)}</span>
        <span class="group-count">${items.length}</span>
      </div>`;

  return `
    <section class="group">
      ${header}
      ${
        collapsed
          ? ""
          : `<div class="group-list">${items
              .map((r, i) => renderRepoRow(r, isRepoActive(r) ? "active" : variant, staggerOffset + i))
              .join("")}</div>`
      }
    </section>
  `;
}

function renderPulseSummary(): string {
  const s = t();
  if (repos.length === 0 && !lastUpdatedAt) {
    return `<div class="pulse-line ps-muted">${escapeHtml(s.loading)}</div>`;
  }

  const runningJobs = [...pushJobs.values()].filter((j) => j.status === "running");
  if (runningJobs.length > 0) {
    const anyGate = runningJobs.some((j) => j.hasPushGate);
    const names = runningJobs.map((j) => j.repoName || j.repo).join(", ");
    const tip = runningJobs
      .map((j) => `${j.repoName || j.repo}: ${j.lastLine || s.pushStarting(j.hasPushGate)}`)
      .join(" | ");
    return `<div class="pulse-line pulse-running" data-tip="${escapeHtml(tip)}"><span class="pulse-dot" aria-hidden="true"></span><span>${escapeHtml(
      s.pulsePushRunning(anyGate, names)
    )}</span></div>`;
  }

  let totalFiles = 0;
  let totalConflicts = 0;
  let totalAhead = 0;
  let totalBehind = 0;
  let totalStashes = 0;
  const stateRepos: string[] = [];
  const featureBranches: string[] = [];

  for (const r of repos) {
    totalFiles += r.dirtyCount;
    totalConflicts += r.conflictCount;
    totalAhead += r.ahead;
    totalBehind += r.behind;
    totalStashes += r.stashCount;
    if (r.gitState) stateRepos.push(`${r.name} (${s.gitStateLabel(r.gitState)})`);
    if (r.branch && r.branch !== "unknown" && !isDefaultBranch(r.branch)) {
      featureBranches.push(`${r.name} (${r.branch})`);
    }
  }

  const hasIssues =
    totalConflicts > 0 ||
    stateRepos.length > 0 ||
    totalFiles > 0 ||
    totalAhead > 0 ||
    totalBehind > 0;

  if (!hasIssues && featureBranches.length === 0 && totalStashes === 0) {
    return `<div class="pulse-line ps-ok">${escapeHtml(s.allCleanSynced)}</div>`;
  }

  const parts: string[] = [];
  if (!hasIssues) parts.push(`<span class="ps-ok">${escapeHtml(s.cleanShort)}</span>`);
  if (totalConflicts > 0) {
    parts.push(`<span class="ps-err">${escapeHtml(s.conflictCount(totalConflicts))}</span>`);
  }
  if (stateRepos.length > 0) {
    parts.push(
      `<span class="ps-err" data-tip="${escapeHtml(s.stateTip(stateRepos.join(", ")))}">${escapeHtml(s.stateCount(stateRepos.length))}</span>`
    );
  }
  if (totalFiles > 0) {
    parts.push(`<span class="ps-warn">${escapeHtml(s.fileCount(totalFiles))}</span>`);
  }
  if (totalAhead > 0) parts.push(`<span class="ps-info">↑${totalAhead}</span>`);
  if (totalBehind > 0) parts.push(`<span class="ps-warn">↓${totalBehind}</span>`);
  if (featureBranches.length > 0) {
    parts.push(
      `<span class="ps-branch" data-tip="${escapeHtml(s.featureBranchesTip(featureBranches.join(", ")))}">${escapeHtml(s.branchCount(featureBranches.length))}</span>`
    );
  }
  if (totalStashes > 0) {
    parts.push(`<span class="ps-muted">${escapeHtml(s.stashCount(totalStashes))}</span>`);
  }

  return `<div class="pulse-line">${parts.join(`<span class="ps-sep">·</span>`)}</div>`;
}

function computeHealthCounts(): [number, number, number, number] {
  let danger = 0;
  let dirty = 0;
  let sync = 0;
  let clean = 0;
  for (const r of repos) {
    if (r.conflictCount > 0 || r.gitState !== null) danger++;
    else if (r.dirtyCount > 0) dirty++;
    else if (r.ahead > 0 || r.behind > 0) sync++;
    else clean++;
  }
  return [danger, dirty, sync, clean];
}

function renderHealthBar(): string {
  const s = t();
  const nextCounts = computeHealthCounts();
  const [danger, dirty, sync, clean] = nextCounts;
  const startCounts = prevHealthCounts ?? nextCounts;
  const [sDanger, sDirty, sSync, sClean] = startCounts;

  const tipParts: string[] = [];
  if (danger > 0) tipParts.push(s.healthDanger(danger));
  if (dirty > 0) tipParts.push(s.healthDirty(dirty));
  if (sync > 0) tipParts.push(s.healthSync(sync));
  if (clean > 0) tipParts.push(s.healthClean(clean));
  const tip = tipParts.join(" · ");

  return `<div class="health-bar"${
    tip ? ` data-tip="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}"` : ""
  }><span class="hb-seg hb-danger" data-target-flex="${danger}" style="flex:${sDanger} 0 0"></span><span class="hb-seg hb-dirty" data-target-flex="${dirty}" style="flex:${sDirty} 0 0"></span><span class="hb-seg hb-sync" data-target-flex="${sync}" style="flex:${sSync} 0 0"></span><span class="hb-seg hb-clean" data-target-flex="${clean}" style="flex:${sClean} 0 0"></span></div>`;
}

function renderSettingsPanel(): string {
  if (!settingsOpen) return "";
  const s = t();
  const localeOpts: Array<{ value: LocaleSetting; label: string }> = [
    { value: "auto", label: s.langAuto },
    { value: "en", label: "EN" },
    { value: "de", label: "DE" },
    { value: "ja", label: "JA" },
  ];
  const currentValue = prefs.projectDirs.join("\n");
  const placeholder = activeDirs.length > 0 ? activeDirs.join("\n") : s.foldersPlaceholder;
  return `
    <div class="settings-panel ${justOpenedKey === "settings" ? "anim-reveal" : ""}">
      <div class="settings-row">
        <span class="settings-label">${escapeHtml(s.languageLabel)}</span>
        <div class="lang-pills">
          ${localeOpts
            .map(
              (opt) =>
                `<button class="pill pill-sm ${prefs.locale === opt.value ? "is-active" : ""}" type="button" data-action="set-locale" data-locale="${opt.value}">${escapeHtml(opt.label)}</button>`
            )
            .join("")}
        </div>
      </div>
      <div class="settings-row">
        <span class="settings-label">${escapeHtml(s.liveRefreshLabel)}</span>
        <button class="live-btn ${prefs.autoRefresh ? "is-on" : "is-off"}" type="button" data-action="toggle-auto-refresh" data-tip="${escapeHtml(getLiveTip())}" aria-label="${escapeHtml(prefs.autoRefresh ? s.liveAriaPause : s.liveAriaEnable)}">
          <span class="live-dot" aria-hidden="true"></span>
          <span>${escapeHtml(prefs.autoRefresh ? s.live : s.pause)}</span>
        </button>
      </div>
      <div class="settings-col">
        <label class="settings-label" for="dirs-input">${escapeHtml(s.foldersLabel)}</label>
        <textarea id="dirs-input" class="dirs-input" rows="2" placeholder="${escapeHtml(placeholder)}">${escapeHtml(currentValue)}</textarea>
        <div class="settings-hint">${escapeHtml(usingAutoDirs ? s.foldersHintAuto : s.foldersHintCustom)}</div>
      </div>
      <div class="settings-actions">
        <div class="settings-btns">
          <button class="act-btn act-btn-push" type="button" data-action="save-dirs">${escapeHtml(s.saveBtn)}</button>
          <button class="act-btn" type="button" data-action="reset-dirs">${escapeHtml(s.autoBtn)}</button>
        </div>
        ${
          settingsFeedback
            ? `<span class="flash ${settingsFeedback.kind === "err" ? "flash-err" : "flash-ok"}">${escapeHtml(settingsFeedback.text)}</span>`
            : ""
        }
      </div>
    </div>
  `;
}

function getLiveTip(): string {
  const s = t();
  const updated = formatUpdatedLabel(lastUpdatedAt, currentLang);
  return prefs.autoRefresh ? s.liveTipOn(updated) : s.liveTipOff(updated);
}

function getRefreshTip(): string {
  return t().refreshTip(formatUpdatedLabel(lastUpdatedAt, currentLang));
}

function updateTimestampLabel() {
  const liveBtn = rootEl.querySelector<HTMLElement>(".live-btn");
  if (liveBtn) liveBtn.dataset.tip = getLiveTip();
  const refreshBtn = rootEl.querySelector<HTMLElement>(".refresh-btn");
  if (refreshBtn) refreshBtn.dataset.tip = getRefreshTip();
}

function renderListContent(): string {
  const s = t();
  const filtered = getFilteredRepos();
  if (filtered.length === 0) {
    if (repos.length === 0) {
      return `<div class="empty"><div>${escapeHtml(s.emptyNoRepos)}</div><button class="act-btn empty-btn" type="button" data-action="open-settings">${escapeHtml(s.emptyNoReposAction)}</button></div>`;
    }
    if (searchQuery.trim()) {
      return `<div class="empty">${escapeHtml(s.emptyNoMatches)}</div>`;
    }
    return `<div class="empty">${escapeHtml(
      filter === "active"
        ? s.emptyAllClean
        : filter === "pinned"
          ? s.emptyNoPinned
          : s.emptyNoUnpushed
    )}</div>`;
  }
  const pinned = filtered.filter((r) => r.pinned).sort(sortPinned);
  const active = filtered.filter((r) => !r.pinned && isRepoActive(r)).sort(sortActive);
  const clean = filtered
    .filter((r) => !r.pinned && !isRepoActive(r))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [
    renderGroup(s.groupPinned, pinned, "clean", false, false, 0),
    renderGroup(s.groupActive, active, "active", false, false, pinned.length),
    renderGroup(
      s.groupClean,
      clean,
      "clean",
      true,
      prefs.cleanCollapsed && filter === "all" && !searchQuery.trim(),
      pinned.length + active.length
    ),
  ].join("");
}

function renderFileViewer(): string {
  if (!fileViewer) return "";
  const s = t();
  const fv = fileViewer;
  const { dir, base } = splitPath(fv.path);
  const data = fv.data;
  const metaParts: string[] = [];
  if (data) {
    if (data.kind === "text" && data.totalLines && !data.tooLarge) {
      metaParts.push(s.fileLinesCount(data.totalLines));
    }
    if (data.kind === "image") {
      const dims = formatDimText(`fv:${fv.repoId}|${fv.path}`);
      if (dims) metaParts.push(dims);
    }
    metaParts.push(formatBytes(data.bytes));
  }

  const hasTextDiff = Boolean(data?.diff && data.diff.trim());
  const hasImageDiff = fv.isImage && fv.group !== null && fv.group !== "untracked";
  const canToggleDiff = hasTextDiff || hasImageDiff;
  const activeMode: "file" | "diff" = canToggleDiff ? fv.mode : "file";

  const actions: string[] = [];
  if (canToggleDiff) {
    actions.push(`
      <div class="img-seg" role="group">
        <button class="img-seg-btn ${activeMode === "file" ? "is-active" : ""}" type="button" data-action="set-fv-mode" data-fv-mode="file">${escapeHtml(s.fileViewWhole)}</button>
        <button class="img-seg-btn ${activeMode === "diff" ? "is-active" : ""}" type="button" data-action="set-fv-mode" data-fv-mode="diff">${escapeHtml(s.fileViewDiff)}</button>
      </div>
    `);
  }
  if ((activeMode === "file" && data?.kind === "text" && !data.tooLarge) || (activeMode === "diff" && hasTextDiff && !hasImageDiff)) {
    actions.push(
      `<button class="icon-btn ${fileViewerWrap ? "is-active-icon" : ""}" type="button" data-action="toggle-file-wrap" data-tip="${escapeHtml(s.wrapToggleTip)}" aria-label="${escapeHtml(s.wrapToggleTip)}">${SVG.wrap}</button>`
    );
  }
  if (data?.kind === "text" && !data.tooLarge) {
    actions.push(
      `<button class="icon-btn ${fileViewerCopied ? "is-active-icon" : ""}" type="button" data-action="copy-file-content" data-tip="${escapeHtml(fileViewerCopied ? s.copiedShort : s.copyContentTip)}" aria-label="${escapeHtml(fileViewerCopied ? s.copiedShort : s.copyContentTip)}">${SVG.copy}</button>`
    );
  }
  if (fv.fileUri) {
    actions.push(
      `<button class="icon-btn" type="button" data-action="open-file-external" data-repo="${escapeHtml(fv.repoId)}" data-uri="${escapeHtml(fv.fileUri)}" data-tip="${escapeHtml(s.openExternalTabTip)}" aria-label="${escapeHtml(s.openExternalTabTip)}">${SVG.external}</button>`
    );
  }

  let bodyHtml = "";
  if (fv.loading) {
    bodyHtml = `<div class="fv-notice">${escapeHtml(s.loadingFile)}</div>`;
  } else if (fv.error) {
    bodyHtml = `<div class="fv-notice">${escapeHtml(fv.error)}</div>`;
  } else if (activeMode === "diff" && hasImageDiff) {
    const imgKey = `wt|${fv.repoId}|${fv.group}|${fv.path}`;
    const textDiffHtml = hasTextDiff
      ? `<div class="fv-diff-box ${fileViewerWrap ? "is-wrapped" : ""}">${formatDiffHtml(data?.diff || "")}${
          data?.diffTruncated
            ? `<div class="fv-truncated">${escapeHtml(s.fileTruncatedNote(2000, data.totalDiffLines || 2000))}</div>`
            : ""
        }</div>`
      : "";
    bodyHtml = `<div class="fv-img-diff">${renderImageDiffBox(imgKey, textDiffHtml, hasTextDiff, "")}</div>`;
  } else if (activeMode === "diff" && hasTextDiff) {
    bodyHtml = `<div class="fv-diff-box ${fileViewerWrap ? "is-wrapped" : ""}">${formatDiffHtml(data?.diff || "")}${
      data?.diffTruncated
        ? `<div class="fv-truncated">${escapeHtml(s.fileTruncatedNote(2000, data.totalDiffLines || 2000))}</div>`
        : ""
    }</div>`;
  } else if (!data) {
    bodyHtml = `<div class="fv-notice">${escapeHtml(s.fileLoadFailed)}</div>`;
  } else if (data.kind === "image") {
    bodyHtml = data.tooLarge
      ? `<div class="fv-notice">${escapeHtml(s.imageTooLarge("2 MB"))} (${escapeHtml(formatBytes(data.bytes))})</div>`
      : data.dataUri
        ? `<div class="fv-img-wrap"><div class="img-stage"><img class="fv-img" data-dim-key="fv:${escapeHtml(fv.repoId)}|${escapeHtml(fv.path)}" src="${escapeHtml(data.dataUri)}" alt="${escapeHtml(base)}" /></div></div>`
        : `<div class="fv-notice">${escapeHtml(s.fileLoadFailed)}</div>`;
  } else if (data.kind === "binary") {
    bodyHtml = `
      <div class="fv-notice">
        <div>${escapeHtml(s.fileBinaryNote)} (${escapeHtml(formatBytes(data.bytes))})</div>
        ${
          fv.fileUri
            ? `<button class="act-btn" type="button" data-action="open-file-external" data-repo="${escapeHtml(fv.repoId)}" data-uri="${escapeHtml(fv.fileUri)}">${SVG.external}<span>${escapeHtml(s.openExternalTabTip)}</span></button>`
            : ""
        }
      </div>
    `;
  } else if (data.tooLarge) {
    bodyHtml = `
      <div class="fv-notice">
        <div>${escapeHtml(s.fileTooLargeNote("512 KB"))} (${escapeHtml(formatBytes(data.bytes))})</div>
        ${
          fv.fileUri
            ? `<button class="act-btn" type="button" data-action="open-file-external" data-repo="${escapeHtml(fv.repoId)}" data-uri="${escapeHtml(fv.fileUri)}">${SVG.external}<span>${escapeHtml(s.openExternalTabTip)}</span></button>`
            : ""
        }
      </div>
    `;
  } else {
    const lines = (data.content || "").split("\n");
    const linesHtml = lines
      .map(
        (line, i) =>
          `<div class="fv-line"><span class="fv-ln">${i + 1}</span><span class="fv-txt">${escapeHtml(line) || " "}</span></div>`
      )
      .join("");
    const truncHtml = data.truncated
      ? `<div class="fv-truncated">${escapeHtml(s.fileTruncatedNote(data.shownLines || lines.length, data.totalLines || lines.length))}</div>`
      : "";
    bodyHtml = `<div class="fv-code ${fileViewerWrap ? "is-wrapped" : ""}">${linesHtml}</div>${truncHtml}`;
  }

  return `
    <section class="file-viewer ${justOpenedKey === "fv" ? "anim-reveal" : ""}">
      <header class="fv-head">
        <div class="fv-top-row">
          <button class="fv-back-btn" type="button" data-action="close-file-viewer" data-tip="${escapeHtml(s.backTip)}" aria-label="${escapeHtml(s.backTip)}">${SVG.arrowLeft}<span>${escapeHtml(s.backBtn)}</span></button>
          <div class="fv-actions">${actions.join("")}</div>
        </div>
        <div class="fv-path-row">
          <span class="fv-path" title="${escapeHtml(fv.path)}">
            <span class="fv-repo">${escapeHtml(fv.repoName)}</span>
            <span class="ps-sep">/</span>
            ${dir ? `<span class="f-dir">${escapeHtml(dir)}</span>` : ""}<span class="f-base">${escapeHtml(base)}</span>
          </span>
          <span class="fv-meta" data-dim-out="fv:${escapeHtml(fv.repoId)}|${escapeHtml(fv.path)}">${escapeHtml(metaParts.join(" · "))}</span>
        </div>
      </header>
      <div class="fv-body">
        ${bodyHtml}
      </div>
    </section>
  `;
}

function render() {
  hideTooltip();
  const fvBodyScroll = rootEl.querySelector<HTMLElement>(".fv-body")?.scrollTop ?? 0;
  if (fileViewer && !wideQuery.matches) {
    rootEl.innerHTML = `<div class="shell is-viewing-file">${renderFileViewer()}</div>`;
    const nextFvBody = rootEl.querySelector<HTMLElement>(".fv-body");
    if (nextFvBody && fvBodyScroll > 0) nextFvBody.scrollTop = fvBodyScroll;
    justOpenedKey = null;
    justPinnedRepo = null;
    animateListFilter = false;
    return;
  }

  const s = t();
  const prevTextarea = rootEl.querySelector<HTMLTextAreaElement>("#dirs-input");
  const savedDraft = settingsOpen && prevTextarea ? prevTextarea.value : null;
  const activeEl = document.activeElement as HTMLInputElement | HTMLTextAreaElement | null;
  const focusId = activeEl?.dataset?.focusId || null;
  const selStart = activeEl && typeof activeEl.selectionStart === "number" ? activeEl.selectionStart : null;
  const selEnd = activeEl && typeof activeEl.selectionEnd === "number" ? activeEl.selectionEnd : null;
  const sidebarScroll = rootEl.querySelector<HTMLElement>(".sidebar")?.scrollTop ?? 0;
  const detailScroll = rootEl.querySelector<HTMLElement>(".detail-pane")?.scrollTop ?? 0;

  const activeCount = repos.filter(isRepoActive).length;
  const unpushedCount = repos.filter(isRepoUnpushed).length;
  const pinnedCount = repos.filter((r) => r.pinned).length;
  const listContent = renderListContent();

  const hasRunningPush = [...pushJobs.values()].some((j) => j.status === "running");
  const pulseClasses = `brand-pulse${hasRunningPush ? " is-pushing" : ""}${
    !prefs.autoRefresh ? " is-paused" : ""
  }`;

  const headerHtml = `
    <header class="sidebar-head">
      <div class="title-row">
        <div class="title-block">
          <div class="brand-title">
            <h1>ProjectPulse</h1>
            <svg class="${pulseClasses}" viewBox="0 0 22 14" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG.pulseTrack}${SVG.pulseBeam}</svg>
          </div>
          ${renderPulseSummary()}
        </div>
        <div class="head-actions">
          <button class="icon-btn ${searchOpen ? "is-active-icon" : ""}" type="button" data-action="toggle-search" data-tip="${escapeHtml(s.searchTip)}" aria-label="${escapeHtml(s.searchTip)}">${SVG.search}</button>
          <button class="icon-btn ${isFetchingAll ? "is-busy-pulse" : ""}" type="button" data-action="fetch-all" data-tip="${escapeHtml(isFetchingAll ? s.fetchAllBusyTip : s.fetchAllTip)}" aria-label="${escapeHtml(s.fetchAllTip)}" ${
            isFetchingAll ? "disabled" : ""
          }>${SVG.download}</button>
          <button class="icon-btn ${settingsOpen ? "is-active-icon" : ""}" type="button" data-action="toggle-settings" data-tip="${escapeHtml(s.settingsTip)}" aria-label="${escapeHtml(s.settingsAria)}">${SVG.settings}</button>
          <button class="icon-btn refresh-btn ${isManualRefreshing ? "is-spinning" : ""}" type="button" data-action="refresh" data-tip="${escapeHtml(getRefreshTip())}" aria-label="${escapeHtml(s.refreshAria)}" ${
            isManualRefreshing ? "disabled" : ""
          }>${SVG.refresh}</button>
        </div>
      </div>
      ${
        searchOpen
          ? `<div class="search-row ${justOpenedKey === "search" ? "anim-reveal" : ""}">
              <input id="repo-search-input" class="search-input" type="text" data-focus-id="search" placeholder="${escapeHtml(s.searchPlaceholder)}" value="${escapeHtml(searchQuery)}" />
              <button class="icon-btn search-clear-btn" type="button" data-action="clear-search" data-tip="${escapeHtml(s.searchClearTip)}" aria-label="${escapeHtml(s.searchClearTip)}">${SVG.close}</button>
            </div>`
          : ""
      }
      <div class="filter-row" role="tablist" aria-label="Filter">
        <button class="pill ${filter === "all" ? "is-active" : ""}" type="button" data-action="set-filter" data-filter="all" data-tip="${escapeHtml(s.filterAllTip)}" aria-label="${escapeHtml(s.filterAllTip)}">${escapeHtml(s.filterAll)} <span>${repos.length}</span></button>
        <button class="pill ${filter === "active" ? "is-active" : ""}" type="button" data-action="set-filter" data-filter="active" data-tip="${escapeHtml(s.filterActiveTip)}" aria-label="${escapeHtml(s.filterActiveTip)}">${escapeHtml(s.filterActive)} <span>${activeCount}</span></button>
        <button class="pill ${filter === "unpushed" ? "is-active" : ""}" type="button" data-action="set-filter" data-filter="unpushed" data-tip="${escapeHtml(s.filterUnpushedTip)}" aria-label="${escapeHtml(s.filterUnpushedTip)}">${escapeHtml(s.filterUnpushed)} <span>${unpushedCount}</span></button>
        <button class="pill ${filter === "pinned" ? "is-active" : ""}" type="button" data-action="set-filter" data-filter="pinned" data-tip="${escapeHtml(s.filterPinnedTip)}" aria-label="${escapeHtml(s.filterPinnedTip)}">${escapeHtml(s.filterPinned)} <span>${pinnedCount}</span></button>
      </div>
      ${renderSettingsPanel()}
      ${renderHealthBar()}
    </header>
  `;

  const detailPaneHtml = fileViewer
    ? renderFileViewer()
    : selectedRepo
      ? renderDetailsContent(selectedRepo, "pane")
      : `<div class="pane-empty">${escapeHtml(s.selectRepoPrompt)}</div>`;

  rootEl.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        ${headerHtml}
        <div class="sidebar-body">
          ${listContent}
        </div>
      </aside>
      <main class="detail-pane wide-only">
        ${detailPaneHtml}
      </main>
    </div>
  `;

  if (savedDraft !== null) {
    const nextTextarea = rootEl.querySelector<HTMLTextAreaElement>("#dirs-input");
    if (nextTextarea) nextTextarea.value = savedDraft;
  }
  if (focusId) {
    const nextFocus = rootEl.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      `[data-focus-id="${CSS.escape(focusId)}"]`
    );
    if (nextFocus) {
      nextFocus.focus();
      if (selStart !== null && selEnd !== null && typeof nextFocus.setSelectionRange === "function") {
        try {
          nextFocus.setSelectionRange(selStart, selEnd);
        } catch {
          // Ignore for unsupported input types
        }
      }
    }
  }
  const nextSidebar = rootEl.querySelector<HTMLElement>(".sidebar");
  if (nextSidebar && sidebarScroll > 0) nextSidebar.scrollTop = sidebarScroll;
  const nextDetail = rootEl.querySelector<HTMLElement>(".detail-pane");
  if (nextDetail && detailScroll > 0) nextDetail.scrollTop = detailScroll;
  const nextFvBody = rootEl.querySelector<HTMLElement>(".fv-body");
  if (nextFvBody && fvBodyScroll > 0) nextFvBody.scrollTop = fvBodyScroll;

  const nextHealth = computeHealthCounts();
  if (
    prevHealthCounts &&
    (prevHealthCounts[0] !== nextHealth[0] ||
      prevHealthCounts[1] !== nextHealth[1] ||
      prevHealthCounts[2] !== nextHealth[2] ||
      prevHealthCounts[3] !== nextHealth[3])
  ) {
    window.requestAnimationFrame(() => {
      rootEl.querySelectorAll<HTMLElement>(".hb-seg").forEach((seg) => {
        const targetFlex = seg.dataset.targetFlex || "0";
        seg.style.flex = `${targetFlex} 0 0`;
      });
    });
  }
  prevHealthCounts = nextHealth;

  justOpenedKey = null;
  justPinnedRepo = null;
  animateListFilter = false;
}

function ensureSelection() {
  if (!wideQuery.matches) return;
  const visible = getOrderedVisibleRepos();
  if (visible.length === 0) {
    selectedRepo = null;
    return;
  }
  if (!selectedRepo || !visible.some((r) => r.id === selectedRepo)) {
    selectedRepo = visible[0].id;
  }
  if (selectedRepo && !detailsCache.has(selectedRepo) && !loadingRepos.has(selectedRepo)) {
    void loadDetails(selectedRepo);
  }
}

async function loadCommitDiff(repoId: string, hash: string) {
  const key = `${repoId}|${hash}`;
  loadingCommits.add(key);
  render();
  try {
    const res = await app.callServerTool({
      name: "commit_diff",
      arguments: { repo: repoId, hash },
    });
    const payload = res.structuredContent as { commitDiff?: CommitDiff } | undefined;
    if (payload?.commitDiff) {
      commitDiffCache.set(key, payload.commitDiff);
      if (payload.commitDiff.files.length <= 3) {
        for (const f of payload.commitDiff.files) {
          if (f.diff && f.diff.trim()) {
            openCommitFiles.add(`${repoId}|${hash}|${f.path}`);
          }
        }
      }
    }
  } catch {
    setFlash(repoId, t().commitDiffFailed, "err");
  } finally {
    loadingCommits.delete(key);
    render();
  }
}

async function toggleCommit(repoId: string, hash: string) {
  const key = `${repoId}|${hash}`;
  if (openCommits.has(key)) {
    openCommits.delete(key);
    render();
    return;
  }
  openCommits.add(key);
  justOpenedKey = `commit:${key}`;
  if (!commitDiffCache.has(key)) {
    await loadCommitDiff(repoId, hash);
  } else {
    render();
  }
}

async function loadDetails(repoId: string) {
  loadingRepos.add(repoId);
  render();
  try {
    const res = await app.callServerTool({
      name: "repo_details",
      arguments: { repo: repoId },
    });
    const payload = res.structuredContent as { details?: RepoDetails } | undefined;
    if (payload?.details) {
      detailsCache.set(repoId, payload.details);
      invalidateWorkingImageDiffs(repoId, payload.details);
    }
  } catch {
    setFlash(repoId, t().flashDetailsErr, "err");
  } finally {
    loadingRepos.delete(repoId);
    render();
  }
}

async function refreshAll(silent = false) {
  if (isRefreshing) return;
  isRefreshing = true;

  if (!silent) {
    isManualRefreshing = true;
    render();
    try {
      const res = await app.callServerTool({ name: "refresh_repos", arguments: {} });
      applyPayload(res.structuredContent as Payload | undefined, false);
      const toReload = new Set<string>(expanded);
      if (wideQuery.matches && selectedRepo) toReload.add(selectedRepo);
      detailsCache.clear();
      for (const id of toReload) {
        void loadDetails(id);
      }
    } catch {
      // Keep existing state visible
    } finally {
      isManualRefreshing = false;
      isRefreshing = false;
      render();
    }
    return;
  }

  try {
    const res = await app.callServerTool({ name: "refresh_repos", arguments: {} });
    const payload = res.structuredContent as Payload | undefined;
    let changed = false;

    if (payload && Array.isArray(payload.repos)) {
      const nextSig = JSON.stringify(payload.repos);
      if (nextSig !== lastReposSignature) {
        const hadPrev = prevRepoMap.size > 0;
        const nextMap = new Map<string, string>();
        for (const r of payload.repos) {
          const rSig = JSON.stringify(r);
          nextMap.set(r.id, rSig);
          if (hadPrev && prevRepoMap.get(r.id) !== rSig) {
            markRepoChanged(r.id);
          }
        }
        prevRepoMap.clear();
        for (const [k, v] of nextMap.entries()) prevRepoMap.set(k, v);
        repos = payload.repos;
        lastReposSignature = nextSig;
        changed = true;
      }
    }
    if (payload?.activeDirs) {
      if (JSON.stringify(payload.activeDirs) !== JSON.stringify(activeDirs)) {
        activeDirs = payload.activeDirs;
        changed = true;
      }
    }
    if (typeof payload?.usingAutoDirs === "boolean" && payload.usingAutoDirs !== usingAutoDirs) {
      usingAutoDirs = payload.usingAutoDirs;
      changed = true;
    }
    if (payload?.prefs) {
      if (JSON.stringify(payload.prefs) !== JSON.stringify(prefs)) {
        prefs = payload.prefs;
        syncLang();
        changed = true;
      }
    }
    if (payload?.pushJobs && syncPushJobs(payload.pushJobs, false)) {
      changed = true;
    }

    const toCheck = new Set<string>(expanded);
    if (wideQuery.matches && selectedRepo) toCheck.add(selectedRepo);
    if (toCheck.size > 0) {
      const detailResults = await Promise.all(
        [...toCheck].map(async (id) => {
          try {
            const dRes = await app.callServerTool({
              name: "repo_details",
              arguments: { repo: id },
            });
            const dPayload = dRes.structuredContent as { details?: RepoDetails } | undefined;
            return { id, details: dPayload?.details };
          } catch {
            return { id, details: undefined };
          }
        })
      );
      for (const { id, details } of detailResults) {
        if (!details) continue;
        const prev = detailsCache.get(id);
        if (!prev || JSON.stringify(prev) !== JSON.stringify(details)) {
          detailsCache.set(id, details);
          invalidateWorkingImageDiffs(id, details);
          if (prev) markRepoChanged(id);
          changed = true;
        }
      }
    }

    if (payload?.updatedAt) {
      const parsed = Date.parse(payload.updatedAt);
      lastUpdatedAt = Number.isFinite(parsed) ? parsed : Date.now();
    } else {
      lastUpdatedAt = Date.now();
    }

    if (changed) {
      ensureSelection();
      if (!(fileViewer && !wideQuery.matches)) {
        render();
      }
    } else {
      updateTimestampLabel();
    }
    triggerHeartbeat();
  } catch {
    // Keep existing state visible
  } finally {
    isRefreshing = false;
  }
}

function applyPayload(payload?: Payload, shouldRender = true) {
  if (!payload) return;
  if (Array.isArray(payload.repos)) {
    if (repos.length === 0 && payload.repos.length > 0) {
      animateListFilter = true;
    }
    repos = payload.repos;
    lastReposSignature = JSON.stringify(repos);
    prevRepoMap.clear();
    for (const r of repos) {
      prevRepoMap.set(r.id, JSON.stringify(r));
    }
  }
  if (Array.isArray(payload.activeDirs)) activeDirs = payload.activeDirs;
  if (typeof payload.usingAutoDirs === "boolean") usingAutoDirs = payload.usingAutoDirs;
  if (payload.prefs) {
    prefs = {
      pinned: Array.isArray(payload.prefs.pinned) ? payload.prefs.pinned : [],
      cleanCollapsed: Boolean(payload.prefs.cleanCollapsed),
      autoRefresh: typeof payload.prefs.autoRefresh === "boolean" ? payload.prefs.autoRefresh : true,
      locale: payload.prefs.locale || "auto",
      projectDirs: Array.isArray(payload.prefs.projectDirs) ? payload.prefs.projectDirs : [],
    };
    syncLang();
  }
  if (payload.pushJobs) {
    syncPushJobs(payload.pushJobs, false);
  }
  if (payload.updatedAt) {
    const parsed = Date.parse(payload.updatedAt);
    lastUpdatedAt = Number.isFinite(parsed) ? parsed : Date.now();
  } else {
    lastUpdatedAt = Date.now();
  }
  ensureSelection();
  if (shouldRender) render();
}

async function togglePin(repoId: string) {
  try {
    const res = await app.callServerTool({
      name: "toggle_pin",
      arguments: { repo: repoId },
    });
    const payload = res.structuredContent as { prefs?: Prefs } | undefined;
    if (payload?.prefs) {
      prefs = payload.prefs;
      const pinSet = new Set(prefs.pinned);
      repos = repos.map((r) => ({ ...r, pinned: pinSet.has(r.id) }));
      justPinnedRepo = repoId;
      render();
    }
  } catch {
    setFlash(repoId, t().flashPinErr, "err");
  }
}

async function toggleCleanCollapsed() {
  const next = !prefs.cleanCollapsed;
  prefs = { ...prefs, cleanCollapsed: next };
  render();
  try {
    const res = await app.callServerTool({
      name: "set_prefs",
      arguments: { cleanCollapsed: next },
    });
    const payload = res.structuredContent as { prefs?: Prefs } | undefined;
    if (payload?.prefs) prefs = payload.prefs;
  } catch {
    // Keep local toggle state
  }
}

async function toggleAutoRefresh() {
  const next = !prefs.autoRefresh;
  prefs = { ...prefs, autoRefresh: next };
  render();
  try {
    const res = await app.callServerTool({
      name: "set_prefs",
      arguments: { autoRefresh: next },
    });
    const payload = res.structuredContent as { prefs?: Prefs } | undefined;
    if (payload?.prefs) prefs = payload.prefs;
  } catch {
    // Keep local toggle state
  }
  if (next) void refreshAll(true);
}

async function setLocalePreference(locale: LocaleSetting) {
  prefs = { ...prefs, locale };
  syncLang();
  render();
  try {
    const res = await app.callServerTool({
      name: "set_prefs",
      arguments: { locale },
    });
    const payload = res.structuredContent as { prefs?: Prefs } | undefined;
    if (payload?.prefs) {
      prefs = payload.prefs;
      syncLang();
    }
  } catch {
    // Keep local language selection
  }
}

async function saveProjectDirs(rawDirs: string[]) {
  try {
    const res = await app.callServerTool({
      name: "set_prefs",
      arguments: { projectDirs: rawDirs },
    });
    const payload = res.structuredContent as
      | { prefs?: Prefs; activeDirs?: string[]; usingAutoDirs?: boolean; invalidDirs?: string[] }
      | undefined;
    if (payload?.prefs) prefs = payload.prefs;
    if (Array.isArray(payload?.activeDirs)) activeDirs = payload.activeDirs;
    if (typeof payload?.usingAutoDirs === "boolean") usingAutoDirs = payload.usingAutoDirs;
    if (payload?.invalidDirs && payload.invalidDirs.length > 0) {
      setSettingsFeedback(t().invalidDirsWarn(payload.invalidDirs), "err");
    } else {
      settingsFeedback = null;
      settingsOpen = false;
    }
    detailsCache.clear();
    void refreshAll(false);
  } catch {
    setSettingsFeedback(t().flashFetchErr, "err");
  }
}

function syncPushJobs(nextMap: Record<string, PushJob>, triggerRefreshOnDone = true): boolean {
  const sig = JSON.stringify(nextMap);
  const changed = sig !== lastPushSig;
  lastPushSig = sig;

  let finishedAny = false;
  const seen = new Set<string>();
  for (const [repoId, job] of Object.entries(nextMap)) {
    seen.add(repoId);
    const prev = pushJobs.get(repoId);
    if (prev?.status === "running" && job.status !== "running") {
      finishedAny = true;
      markRepoChanged(repoId);
      if (job.status === "failed") openPushLogs.add(repoId);
    }
    pushJobs.set(repoId, job);
  }
  for (const existingId of [...pushJobs.keys()]) {
    if (!seen.has(existingId)) pushJobs.delete(existingId);
  }

  ensurePushPolling();
  if (triggerRefreshOnDone && finishedAny) void refreshAll(true);
  return changed;
}

function ensurePushPolling() {
  const hasRunning = [...pushJobs.values()].some((j) => j.status === "running");
  if (hasRunning && pushPollTimer === null) {
    pushPollTimer = window.setInterval(() => {
      void pollPushJobs();
    }, 1500);
  } else if (!hasRunning && pushPollTimer !== null) {
    window.clearInterval(pushPollTimer);
    pushPollTimer = null;
  }
}

async function pollPushJobs() {
  try {
    const res = await app.callServerTool({ name: "push_status", arguments: {} });
    const payload = res.structuredContent as { pushJobs?: Record<string, PushJob> } | undefined;
    if (payload?.pushJobs && syncPushJobs(payload.pushJobs, true)) render();
  } catch {
    // Retry on next tick
  }
}

function clearPushConfirm() {
  if (pushConfirmTimer !== null) {
    window.clearTimeout(pushConfirmTimer);
    pushConfirmTimer = null;
  }
  pushConfirmRepo = null;
}

async function handlePushClick(repoId: string) {
  if (pushConfirmRepo !== repoId) {
    clearPushConfirm();
    pushConfirmRepo = repoId;
    pushConfirmTimer = window.setTimeout(() => {
      pushConfirmTimer = null;
      if (pushConfirmRepo === repoId) {
        pushConfirmRepo = null;
        render();
      }
    }, 4000);
    render();
    return;
  }

  clearPushConfirm();
  render();
  try {
    const res = await app.callServerTool({
      name: "push_repo",
      arguments: { repo: repoId },
    });
    const payload = res.structuredContent as
      | { pushJobs?: Record<string, PushJob>; error?: string; errorCode?: string | null }
      | undefined;
    if (payload?.pushJobs) syncPushJobs(payload.pushJobs, true);
    if (res.isError || payload?.error) {
      const msg = t().errorByCode(payload?.errorCode, payload?.error || t().flashPushErr);
      setFlash(repoId, msg, "err");
      return;
    }
    render();
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : t().flashPushErr, "err");
  }
}

async function dismissPushJob(repoId: string) {
  openPushLogs.delete(repoId);
  pushJobs.delete(repoId);
  render();
  try {
    const res = await app.callServerTool({
      name: "dismiss_push_job",
      arguments: { repo: repoId },
    });
    const payload = res.structuredContent as { pushJobs?: Record<string, PushJob> } | undefined;
    if (payload?.pushJobs) syncPushJobs(payload.pushJobs, false);
  } catch {
    // Ignore transient failure
  }
}

async function sendPushErrorToChat(repoId: string) {
  const job = pushJobs.get(repoId);
  const d = detailsCache.get(repoId);
  if (!job) return;
  const tail = job.lines.slice(-40).join("\n") || job.lastLine;
  const text = t().promptPushError(job.repoName || d?.name || repoId, d?.branch, job.exitCode, tail);
  try {
    await app.sendMessage({ role: "user", content: [{ type: "text", text }] });
    setFlash(repoId, t().flashPushSent, "ok");
  } catch {
    setFlash(repoId, t().flashChatErr, "err");
  }
}

function applySingleRepoResult(
  repoId: string,
  payload?: { repo?: RepoInfo; details?: RepoDetails; updatedAt?: string }
) {
  if (!payload) return;
  if (payload.repo) {
    repos = repos.map((r) => (r.id === repoId ? payload.repo! : r));
    prevRepoMap.set(repoId, JSON.stringify(payload.repo));
    lastReposSignature = JSON.stringify(repos);
  }
  if (payload.details) {
    detailsCache.set(repoId, payload.details);
    invalidateWorkingImageDiffs(repoId, payload.details);
  }
  if (payload.updatedAt) {
    const parsed = Date.parse(payload.updatedAt);
    if (Number.isFinite(parsed)) lastUpdatedAt = parsed;
  }
  markRepoChanged(repoId);
}

async function fetchAllRepos() {
  if (isFetchingAll) return;
  isFetchingAll = true;
  render();
  try {
    const res = await app.callServerTool({ name: "fetch_all_repos", arguments: {} });
    const payload = res.structuredContent as
      | (Payload & { fetchedCount?: number; failedCount?: number })
      | undefined;
    applyPayload(payload, false);
    const activeTarget = wideQuery.matches && selectedRepo ? [selectedRepo] : [...expanded];
    for (const id of activeTarget) {
      void loadDetails(id);
    }
    if (activeTarget.length > 0 && typeof payload?.fetchedCount === "number") {
      setFlash(
        activeTarget[0],
        t().flashFetchAllOk(payload.fetchedCount, payload.failedCount || 0),
        payload.failedCount ? "err" : "ok"
      );
    }
  } catch {
    // Keep existing state visible
  } finally {
    isFetchingAll = false;
    render();
    triggerHeartbeat();
  }
}

async function pullRepo(repoId: string) {
  if (pullingRepos.has(repoId)) return;
  pullingRepos.add(repoId);
  render();
  try {
    const res = await app.callServerTool({ name: "pull_repo", arguments: { repo: repoId } });
    const payload = res.structuredContent as
      | { repo?: RepoInfo; details?: RepoDetails; error?: string; errorCode?: string | null; updatedAt?: string }
      | undefined;
    applySingleRepoResult(repoId, payload);
    if (res.isError || payload?.error) {
      setFlash(repoId, t().errorByCode(payload?.errorCode, payload?.error || t().flashFetchErr), "err");
      return;
    }
    setFlash(repoId, t().flashPulledOk, "ok");
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : t().flashFetchErr, "err");
  } finally {
    pullingRepos.delete(repoId);
    render();
  }
}

async function stageFiles(repoId: string, args: { paths?: string[]; all?: boolean }) {
  try {
    const res = await app.callServerTool({
      name: "stage_files",
      arguments: { repo: repoId, ...args },
    });
    const payload = res.structuredContent as { repo?: RepoInfo; details?: RepoDetails; updatedAt?: string } | undefined;
    applySingleRepoResult(repoId, payload);
    render();
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : "Stage failed", "err");
  }
}

async function unstageFiles(repoId: string, args: { paths?: string[]; all?: boolean }) {
  try {
    const res = await app.callServerTool({
      name: "unstage_files",
      arguments: { repo: repoId, ...args },
    });
    const payload = res.structuredContent as { repo?: RepoInfo; details?: RepoDetails; updatedAt?: string } | undefined;
    applySingleRepoResult(repoId, payload);
    render();
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : "Unstage failed", "err");
  }
}

async function commitRepo(repoId: string) {
  if (committingRepos.has(repoId)) return;
  const message = (commitDrafts.get(repoId) || "").trim();
  if (!message) return;
  committingRepos.add(repoId);
  render();
  try {
    const res = await app.callServerTool({
      name: "commit_repo",
      arguments: { repo: repoId, message },
    });
    const payload = res.structuredContent as
      | { repo?: RepoInfo; details?: RepoDetails; error?: string; errorCode?: string | null; updatedAt?: string }
      | undefined;
    applySingleRepoResult(repoId, payload);
    if (res.isError || payload?.error) {
      setFlash(repoId, t().errorByCode(payload?.errorCode, payload?.error || "Commit failed"), "err");
      return;
    }
    commitDrafts.delete(repoId);
    setFlash(repoId, t().flashCommittedOk, "ok");
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : "Commit failed", "err");
  } finally {
    committingRepos.delete(repoId);
    render();
  }
}

async function switchBranch(repoId: string, branch: string, create = false) {
  const trimmed = branch.trim();
  if (!trimmed) return;
  try {
    const res = await app.callServerTool({
      name: "switch_branch",
      arguments: { repo: repoId, branch: trimmed, create },
    });
    const payload = res.structuredContent as
      | { repo?: RepoInfo; details?: RepoDetails; error?: string; errorCode?: string | null; updatedAt?: string }
      | undefined;
    applySingleRepoResult(repoId, payload);
    if (res.isError || payload?.error) {
      setFlash(repoId, t().errorByCode(payload?.errorCode, payload?.error || "Switch failed"), "err");
      return;
    }
    branchMenuRepo = null;
    branchInputDraft = "";
    setFlash(repoId, t().flashBranchSwitched(trimmed), "ok");
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : "Switch failed", "err");
  }
}

async function handleDiscardFile(repoId: string, filePath: string) {
  const key = `${repoId}|${filePath}`;
  if (discardConfirmKey !== key) {
    if (discardConfirmTimer !== null) window.clearTimeout(discardConfirmTimer);
    discardConfirmKey = key;
    discardConfirmTimer = window.setTimeout(() => {
      discardConfirmTimer = null;
      if (discardConfirmKey === key) {
        discardConfirmKey = null;
        render();
      }
    }, 4000);
    render();
    return;
  }
  if (discardConfirmTimer !== null) {
    window.clearTimeout(discardConfirmTimer);
    discardConfirmTimer = null;
  }
  discardConfirmKey = null;
  try {
    const res = await app.callServerTool({
      name: "discard_file",
      arguments: { repo: repoId, path: filePath },
    });
    const payload = res.structuredContent as
      | { repo?: RepoInfo; details?: RepoDetails; error?: string; errorCode?: string | null; updatedAt?: string }
      | undefined;
    applySingleRepoResult(repoId, payload);
    if (res.isError || payload?.error) {
      setFlash(repoId, t().errorByCode(payload?.errorCode, payload?.error || "Discard failed"), "err");
      return;
    }
    setFlash(repoId, t().flashDiscarded, "ok");
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : "Discard failed", "err");
  }
}

async function stashPush(repoId: string) {
  try {
    const res = await app.callServerTool({ name: "stash_push", arguments: { repo: repoId } });
    const payload = res.structuredContent as
      | { repo?: RepoInfo; details?: RepoDetails; error?: string; errorCode?: string | null; updatedAt?: string }
      | undefined;
    applySingleRepoResult(repoId, payload);
    if (res.isError || payload?.error) {
      setFlash(repoId, t().errorByCode(payload?.errorCode, payload?.error || "Stash failed"), "err");
      return;
    }
    setFlash(repoId, t().flashStashed, "ok");
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : "Stash failed", "err");
  }
}

async function stashPop(repoId: string, ref: string) {
  try {
    const res = await app.callServerTool({ name: "stash_pop", arguments: { repo: repoId, ref } });
    const payload = res.structuredContent as
      | { repo?: RepoInfo; details?: RepoDetails; error?: string; updatedAt?: string }
      | undefined;
    applySingleRepoResult(repoId, payload);
    if (res.isError || payload?.error) {
      setFlash(repoId, payload?.error || "Stash pop failed", "err");
      return;
    }
    setFlash(repoId, t().flashStashPopped, "ok");
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : "Stash pop failed", "err");
  }
}

async function handleStashDrop(repoId: string, ref: string) {
  const key = `${repoId}|${ref}`;
  if (dropStashConfirmKey !== key) {
    if (dropStashConfirmTimer !== null) window.clearTimeout(dropStashConfirmTimer);
    dropStashConfirmKey = key;
    dropStashConfirmTimer = window.setTimeout(() => {
      dropStashConfirmTimer = null;
      if (dropStashConfirmKey === key) {
        dropStashConfirmKey = null;
        render();
      }
    }, 4000);
    render();
    return;
  }
  if (dropStashConfirmTimer !== null) {
    window.clearTimeout(dropStashConfirmTimer);
    dropStashConfirmTimer = null;
  }
  dropStashConfirmKey = null;
  try {
    const res = await app.callServerTool({ name: "stash_drop", arguments: { repo: repoId, ref } });
    const payload = res.structuredContent as { repo?: RepoInfo; details?: RepoDetails; updatedAt?: string } | undefined;
    applySingleRepoResult(repoId, payload);
    setFlash(repoId, t().flashStashDropped, "ok");
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : "Stash drop failed", "err");
  }
}

async function fetchRepo(repoId: string) {
  if (fetchingRepos.has(repoId)) return;
  fetchingRepos.add(repoId);
  render();
  try {
    const res = await app.callServerTool({
      name: "fetch_repo",
      arguments: { repo: repoId },
    });
    const payload = res.structuredContent as
      | { repo?: RepoInfo; details?: RepoDetails; error?: string; updatedAt?: string }
      | undefined;
    if (res.isError || payload?.error) {
      setFlash(repoId, payload?.error || t().flashFetchErr, "err");
      return;
    }
    if (payload?.repo) {
      repos = repos.map((r) => (r.id === repoId ? payload.repo! : r));
    }
    if (payload?.details) {
      detailsCache.set(repoId, payload.details);
      invalidateWorkingImageDiffs(repoId, payload.details);
    }
    if (payload?.updatedAt) {
      const parsed = Date.parse(payload.updatedAt);
      if (Number.isFinite(parsed)) lastUpdatedAt = parsed;
    }
    setFlash(repoId, t().flashRemoteOk, "ok");
  } catch (err) {
    setFlash(repoId, err instanceof Error ? err.message : t().flashFetchErr, "err");
  } finally {
    fetchingRepos.delete(repoId);
    render();
  }
}

async function openFileInPane(repoId: string, fileUri: string) {
  try {
    const result = await app.request(
      {
        method: "com.google.antigravity/toggle-aux-pane",
        params: { tabType: "fileView", uri: fileUri },
      },
      McpUiOpenLinkResultSchema
    );
    if (result?.isError) setFlash(repoId, t().flashGlobalUnavailable, "err");
  } catch {
    setFlash(repoId, t().flashGlobalUnavailable, "err");
  }
}

async function openRemote(url: string) {
  try {
    await app.openLink({ url });
  } catch {
    // Host denied link
  }
}

function buildContextMarkdown(d: RepoDetails): string {
  const s = t();
  const lines: string[] = [
    s.contextHeader(d.name),
    `- ${s.contextPath}: \`${d.repoPath}\``,
    `- ${s.contextBranch}: \`${d.branch}\``,
    `- ${s.contextSync}: ↑${d.ahead} / ↓${d.behind}`,
  ];
  if (d.lastTag) lines.push(`- ${s.contextLastTag}: \`${d.lastTag.name}\` (+${d.lastTag.commitsSince})`);
  if (d.gitState) lines.push(`- ${s.contextState}: ${s.gitStateLabel(d.gitState)}`);
  if (d.files.length === 0) {
    lines.push(`\n${s.noUncommitted}`);
  } else {
    lines.push(`\n${s.contextChangedFiles(d.files.length)}`);
    for (const f of d.files) {
      const stat = f.binary
        ? s.binaryShort
        : f.group === "untracked"
          ? s.newShort
          : `+${f.additions} -${f.deletions}`;
      lines.push(`- [${f.group}] \`${f.code}\` ${f.displayPath} (${stat})`);
    }
    const diffParts: string[] = [];
    for (const f of d.files) {
      if (f.diff?.trim()) {
        diffParts.push(`### ${f.displayPath} (${f.group})\n\`\`\`diff\n${f.diff}\n\`\`\``);
      }
    }
    if (diffParts.length > 0) {
      lines.push(`\n${s.contextDiffExcerpt}`);
      let budget = 5500;
      for (const part of diffParts) {
        if (budget <= 0) break;
        const slice = part.length > budget ? part.slice(0, budget) + `\n${s.contextTruncated}` : part;
        lines.push(slice);
        budget -= slice.length;
      }
    }
  }
  return lines.join("\n");
}

async function attachRepoContext(repoId: string) {
  if (!detailsCache.has(repoId)) await loadDetails(repoId);
  const d = detailsCache.get(repoId);
  if (!d) return;
  try {
    await app.updateModelContext({
      content: [
        {
          type: "text",
          text: buildContextMarkdown(d),
          _meta: { "com.google.antigravity/ui": { label: t().contextLabel(d.name) } },
        },
      ],
    });
    setFlash(repoId, t().flashContextOk, "ok");
  } catch {
    setFlash(repoId, t().flashContextErr, "err");
  }
}

async function sendRepoPrompt(repoId: string, kind: "review" | "commit") {
  const d = detailsCache.get(repoId);
  if (!d) return;
  const text =
    kind === "review"
      ? t().promptReview(d.name, d.repoPath, d.branch)
      : t().promptCommit(d.name, d.repoPath, d.branch);
  try {
    await app.sendMessage({ role: "user", content: [{ type: "text", text }] });
    setFlash(repoId, kind === "review" ? t().flashReviewSent : t().flashCommitSent, "ok");
  } catch {
    setFlash(repoId, t().flashChatErr, "err");
  }
}

async function openFileViewer(
  repoId: string,
  filePath: string,
  fileUri: string | null,
  group: FileGroup | null,
  origPath: string | null,
  isImage: boolean
) {
  const repoName = repos.find((r) => r.id === repoId)?.name || repoId;
  const savedWindowScroll = window.scrollY;
  const savedDetailScroll = rootEl.querySelector<HTMLElement>(".detail-pane")?.scrollTop ?? 0;
  fileViewerCopied = false;
  if (fileViewerCopyTimer !== null) {
    window.clearTimeout(fileViewerCopyTimer);
    fileViewerCopyTimer = null;
  }
  fileViewer = {
    repoId,
    repoName,
    path: filePath,
    fileUri,
    group,
    origPath,
    isImage,
    mode: "file",
    loading: true,
    error: null,
    data: null,
    savedWindowScroll,
    savedDetailScroll,
  };
  justOpenedKey = "fv";
  render();
  if (!wideQuery.matches) window.scrollTo(0, 0);
  else {
    const dp = rootEl.querySelector<HTMLElement>(".detail-pane");
    if (dp) dp.scrollTop = 0;
  }
  try {
    const res = await app.callServerTool({
      name: "read_file_content",
      arguments: {
        repo: repoId,
        path: filePath,
        ...(group ? { group } : {}),
      },
    });
    const payload = res.structuredContent as { fileContent?: FileContentData } | undefined;
    if (!fileViewer || fileViewer.repoId !== repoId || fileViewer.path !== filePath) return;
    if (payload?.fileContent) {
      fileViewer.data = payload.fileContent;
    } else {
      fileViewer.error = t().fileLoadFailed;
    }
  } catch (err) {
    if (!fileViewer || fileViewer.repoId !== repoId || fileViewer.path !== filePath) return;
    fileViewer.error = err instanceof Error ? err.message : t().fileLoadFailed;
  } finally {
    if (fileViewer && fileViewer.repoId === repoId && fileViewer.path === filePath) {
      fileViewer.loading = false;
      render();
    }
  }
}

function closeFileViewer() {
  if (!fileViewer) return;
  const { savedWindowScroll, savedDetailScroll } = fileViewer;
  fileViewer = null;
  fileViewerCopied = false;
  if (fileViewerCopyTimer !== null) {
    window.clearTimeout(fileViewerCopyTimer);
    fileViewerCopyTimer = null;
  }
  render();
  window.requestAnimationFrame(() => {
    if (!wideQuery.matches) {
      window.scrollTo(0, savedWindowScroll);
    } else {
      const dp = rootEl.querySelector<HTMLElement>(".detail-pane");
      if (dp) dp.scrollTop = savedDetailScroll;
    }
  });
}

async function copyFileViewerContent() {
  const text = fileViewer?.data?.content;
  if (typeof text !== "string") return;
  let ok = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
  }
  if (ok) {
    fileViewerCopied = true;
    if (fileViewerCopyTimer !== null) window.clearTimeout(fileViewerCopyTimer);
    fileViewerCopyTimer = window.setTimeout(() => {
      fileViewerCopied = false;
      fileViewerCopyTimer = null;
      if (fileViewer) render();
    }, 1500);
    render();
  }
}

async function handleSelectRepo(repoId: string) {
  if (wideQuery.matches) {
    fileViewer = null;
    selectedRepo = repoId;
    if (!detailsCache.has(repoId)) await loadDetails(repoId);
    else render();
    return;
  }
  if (expanded.has(repoId)) {
    expanded.delete(repoId);
    render();
    return;
  }
  expanded.add(repoId);
  justOpenedKey = `repo:${repoId}`;
  if (!detailsCache.has(repoId)) await loadDetails(repoId);
  else render();
}

rootEl.addEventListener("click", (event) => {
  const target = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-action]");
  if (!target) return;
  const action = target.dataset.action;

  if (
    action === "toggle-pin" ||
    action === "open-file" ||
    action === "fetch-repo" ||
    action === "pull-repo" ||
    action === "stage-file" ||
    action === "unstage-file" ||
    action === "stage-all" ||
    action === "unstage-all" ||
    action === "discard-file" ||
    action === "commit-repo" ||
    action === "stash-push" ||
    action === "stash-pop" ||
    action === "stash-drop" ||
    action === "toggle-branch-menu" ||
    action === "switch-branch" ||
    action === "create-branch" ||
    action === "push-repo" ||
    action === "toggle-push-log" ||
    action === "dismiss-push" ||
    action === "prompt-push-error" ||
    action === "open-remote" ||
    action === "attach-context" ||
    action === "prompt-review" ||
    action === "prompt-commit"
  ) {
    event.stopPropagation();
  }

  switch (action) {
    case "refresh":
      void refreshAll(false);
      break;
    case "fetch-all":
      void fetchAllRepos();
      break;
    case "toggle-search":
      searchOpen = !searchOpen;
      if (searchOpen) {
        justOpenedKey = "search";
        render();
        rootEl.querySelector<HTMLInputElement>("#repo-search-input")?.focus();
      } else {
        searchQuery = "";
        render();
      }
      break;
    case "clear-search":
      searchQuery = "";
      searchOpen = false;
      render();
      break;
    case "toggle-auto-refresh":
      void toggleAutoRefresh();
      break;
    case "toggle-settings":
      settingsOpen = !settingsOpen;
      if (settingsOpen) justOpenedKey = "settings";
      render();
      break;
    case "open-settings":
      settingsOpen = true;
      justOpenedKey = "settings";
      render();
      break;
    case "set-locale": {
      const loc = target.dataset.locale as LocaleSetting | undefined;
      if (loc === "auto" || loc === "en" || loc === "de" || loc === "ja") {
        void setLocalePreference(loc);
      }
      break;
    }
    case "save-dirs": {
      const ta = rootEl.querySelector<HTMLTextAreaElement>("#dirs-input");
      const raw = (ta?.value || "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      void saveProjectDirs(raw);
      break;
    }
    case "reset-dirs":
      void saveProjectDirs([]);
      break;
    case "set-filter": {
      const f = target.dataset.filter as FilterMode | undefined;
      if (f === "all" || f === "active" || f === "unpushed" || f === "pinned") {
        if (filter !== f) animateListFilter = true;
        filter = f;
        ensureSelection();
        render();
      }
      break;
    }
    case "select-repo": {
      const repo = target.dataset.repo;
      if (repo) void handleSelectRepo(repo);
      break;
    }
    case "toggle-pin": {
      const repo = target.dataset.repo;
      if (repo) void togglePin(repo);
      break;
    }
    case "toggle-clean":
      void toggleCleanCollapsed();
      break;
    case "toggle-diff": {
      const key = target.dataset.diffKey;
      if (key) {
        if (openDiffs.has(key)) openDiffs.delete(key);
        else {
          openDiffs.add(key);
          justOpenedKey = `diff:${key}`;
          if (target.dataset.isImage === "1") {
            const imgKey = `wt|${key}`;
            if (!imageDiffCache.has(imgKey) && !loadingImageDiffs.has(imgKey)) {
              const repo = target.dataset.repo || "";
              const filePath = target.dataset.path || "";
              const origPath = target.dataset.origPath || undefined;
              const group = (target.dataset.group || undefined) as FileGroup | undefined;
              void loadImageDiff(imgKey, { repo, path: filePath, origPath, group });
              break;
            }
          }
        }
        render();
      }
      break;
    }
    case "toggle-commit": {
      const repo = target.dataset.repo;
      const hash = target.dataset.hash;
      if (repo && hash) void toggleCommit(repo, hash);
      break;
    }
    case "toggle-commit-file": {
      const key = target.dataset.cfileKey;
      if (key) {
        if (openCommitFiles.has(key)) openCommitFiles.delete(key);
        else {
          openCommitFiles.add(key);
          justOpenedKey = `cfile:${key}`;
          if (target.dataset.isImage === "1") {
            const imgKey = `commit|${key}`;
            if (!imageDiffCache.has(imgKey) && !loadingImageDiffs.has(imgKey)) {
              const repo = target.dataset.repo || "";
              const hash = target.dataset.hash || "";
              const filePath = target.dataset.path || "";
              const origPath = target.dataset.origPath || undefined;
              void loadImageDiff(imgKey, { repo, path: filePath, origPath, hash });
              break;
            }
          }
        }
        render();
      }
      break;
    }
    case "set-img-mode": {
      const mode = target.dataset.mode;
      if (mode === "side" || mode === "swipe") {
        imageCompareMode = mode;
        render();
      }
      break;
    }
    case "set-svg-mode": {
      const imgKey = target.dataset.imgKey;
      const svgMode = target.dataset.svgMode;
      if (imgKey && (svgMode === "preview" || svgMode === "code")) {
        svgViewMode.set(imgKey, svgMode);
        render();
      }
      break;
    }
    case "open-file": {
      const repo = target.dataset.repo || "";
      const filePath = target.dataset.path || "";
      const uri = target.dataset.uri || null;
      const group = (target.dataset.group || null) as FileGroup | null;
      const origPath = target.dataset.origPath || null;
      const isImage = target.dataset.isImage === "1";
      if (repo && filePath) void openFileViewer(repo, filePath, uri, group, origPath, isImage);
      break;
    }
    case "set-fv-mode": {
      const mode = target.dataset.fvMode;
      if (fileViewer && (mode === "file" || mode === "diff")) {
        fileViewer.mode = mode;
        const fvBody = rootEl.querySelector<HTMLElement>(".fv-body");
        if (fvBody) fvBody.scrollTop = 0;
        if (mode === "diff" && fileViewer.isImage && fileViewer.group) {
          const imgKey = `wt|${fileViewer.repoId}|${fileViewer.group}|${fileViewer.path}`;
          if (!imageDiffCache.has(imgKey) && !loadingImageDiffs.has(imgKey)) {
            void loadImageDiff(imgKey, {
              repo: fileViewer.repoId,
              path: fileViewer.path,
              origPath: fileViewer.origPath || undefined,
              group: fileViewer.group,
            });
            break;
          }
        }
        render();
      }
      break;
    }
    case "close-file-viewer":
      closeFileViewer();
      break;
    case "toggle-file-wrap":
      fileViewerWrap = !fileViewerWrap;
      render();
      break;
    case "copy-file-content":
      void copyFileViewerContent();
      break;
    case "open-file-external": {
      const repo = target.dataset.repo || "";
      const uri = target.dataset.uri;
      if (uri) void openFileInPane(repo, uri);
      break;
    }
    case "fetch-repo": {
      const repo = target.dataset.repo;
      if (repo) void fetchRepo(repo);
      break;
    }
    case "pull-repo": {
      const repo = target.dataset.repo;
      if (repo) void pullRepo(repo);
      break;
    }
    case "stage-file": {
      const repo = target.dataset.repo;
      const p = target.dataset.path;
      if (repo && p) void stageFiles(repo, { paths: [p] });
      break;
    }
    case "unstage-file": {
      const repo = target.dataset.repo;
      const p = target.dataset.path;
      if (repo && p) void unstageFiles(repo, { paths: [p] });
      break;
    }
    case "stage-all": {
      const repo = target.dataset.repo;
      if (repo) void stageFiles(repo, { all: true });
      break;
    }
    case "unstage-all": {
      const repo = target.dataset.repo;
      if (repo) void unstageFiles(repo, { all: true });
      break;
    }
    case "commit-repo": {
      const repo = target.dataset.repo;
      if (repo) void commitRepo(repo);
      break;
    }
    case "toggle-branch-menu": {
      const repo = target.dataset.repo;
      if (repo) {
        if (branchMenuRepo === repo) {
          branchMenuRepo = null;
        } else {
          branchMenuRepo = repo;
          branchInputDraft = "";
          justOpenedKey = `branch:${repo}`;
        }
        render();
      }
      break;
    }
    case "switch-branch": {
      const repo = target.dataset.repo;
      const b = target.dataset.branch;
      if (repo && b) void switchBranch(repo, b, false);
      break;
    }
    case "create-branch": {
      const repo = target.dataset.repo;
      if (repo && branchInputDraft.trim()) void switchBranch(repo, branchInputDraft, true);
      break;
    }
    case "discard-file": {
      const repo = target.dataset.repo;
      const p = target.dataset.path;
      if (repo && p) void handleDiscardFile(repo, p);
      break;
    }
    case "stash-push": {
      const repo = target.dataset.repo;
      if (repo) void stashPush(repo);
      break;
    }
    case "stash-pop": {
      const repo = target.dataset.repo;
      const ref = target.dataset.ref;
      if (repo && ref) void stashPop(repo, ref);
      break;
    }
    case "stash-drop": {
      const repo = target.dataset.repo;
      const ref = target.dataset.ref;
      if (repo && ref) void handleStashDrop(repo, ref);
      break;
    }
    case "push-repo": {
      const repo = target.dataset.repo;
      if (repo) void handlePushClick(repo);
      break;
    }
    case "toggle-push-log": {
      const repo = target.dataset.repo;
      if (repo) {
        if (openPushLogs.has(repo)) openPushLogs.delete(repo);
        else {
          openPushLogs.add(repo);
          justOpenedKey = `pushlog:${repo}`;
        }
        render();
      }
      break;
    }
    case "dismiss-push": {
      const repo = target.dataset.repo;
      if (repo) void dismissPushJob(repo);
      break;
    }
    case "prompt-push-error": {
      const repo = target.dataset.repo;
      if (repo) void sendPushErrorToChat(repo);
      break;
    }
    case "open-remote": {
      const url = target.dataset.url;
      if (url) void openRemote(url);
      break;
    }
    case "attach-context": {
      const repo = target.dataset.repo;
      if (repo) void attachRepoContext(repo);
      break;
    }
    case "prompt-review": {
      const repo = target.dataset.repo;
      if (repo) void sendRepoPrompt(repo, "review");
      break;
    }
    case "prompt-commit": {
      const repo = target.dataset.repo;
      if (repo) void sendRepoPrompt(repo, "commit");
      break;
    }
  }
});

let tipTimer: number | null = null;
let activeTipTarget: HTMLElement | null = null;

function hideTooltip() {
  if (tipTimer !== null) {
    window.clearTimeout(tipTimer);
    tipTimer = null;
  }
  activeTipTarget = null;
  if (!tooltipEl) return;
  tooltipEl.classList.remove("is-visible");
  tooltipEl.setAttribute("aria-hidden", "true");
}

function showTooltip(target: HTMLElement) {
  const text = target.dataset.tip;
  if (!text || !tooltipEl) return;
  tooltipEl.textContent = text;
  tooltipEl.style.left = "0px";
  tooltipEl.style.top = "0px";
  tooltipEl.setAttribute("aria-hidden", "false");
  tooltipEl.classList.add("is-visible");

  const rect = target.getBoundingClientRect();
  const tipRect = tooltipEl.getBoundingClientRect();
  const gap = 6;
  const pad = 8;

  let top = rect.bottom + gap;
  if (top + tipRect.height + pad > window.innerHeight) {
    top = Math.max(pad, rect.top - tipRect.height - gap);
  }
  let left = rect.left + rect.width / 2 - tipRect.width / 2;
  left = Math.max(pad, Math.min(window.innerWidth - tipRect.width - pad, left));

  tooltipEl.style.top = `${Math.round(top)}px`;
  tooltipEl.style.left = `${Math.round(left)}px`;
}

function scheduleTooltip(target: HTMLElement) {
  if (activeTipTarget === target) return;
  hideTooltip();
  activeTipTarget = target;
  tipTimer = window.setTimeout(() => {
    tipTimer = null;
    if (activeTipTarget === target && target.isConnected) showTooltip(target);
  }, 250);
}

rootEl.addEventListener("mouseover", (event) => {
  const tipTarget = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-tip]");
  if (!tipTarget) {
    hideTooltip();
    return;
  }
  scheduleTooltip(tipTarget);
});

rootEl.addEventListener("mouseout", (event) => {
  if (!activeTipTarget) return;
  const related = event.relatedTarget as HTMLElement | null;
  if (related && activeTipTarget.contains(related)) return;
  hideTooltip();
});

rootEl.addEventListener("focusin", (event) => {
  const tipTarget = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-tip]");
  if (tipTarget) scheduleTooltip(tipTarget);
});

rootEl.addEventListener("focusout", hideTooltip);
rootEl.addEventListener("pointerdown", hideTooltip);
window.addEventListener("scroll", hideTooltip, true);

rootEl.addEventListener("input", (event) => {
  const el = event.target as HTMLInputElement | null;
  if (!el) return;
  if (el.id === "repo-search-input") {
    searchQuery = el.value;
    const body = rootEl.querySelector<HTMLElement>(".sidebar-body");
    if (body) body.innerHTML = renderListContent();
    return;
  }
  if (el.dataset.commitRepo) {
    const repoId = el.dataset.commitRepo;
    commitDrafts.set(repoId, el.value);
    const bar = el.closest(".commit-bar");
    const btn = bar?.querySelector<HTMLButtonElement>('button[data-action="commit-repo"]');
    const d = detailsCache.get(repoId);
    const stagedCount = d ? d.files.filter((f) => f.group === "staged").length : 0;
    if (btn) btn.disabled = !(stagedCount > 0 && el.value.trim().length > 0 && !committingRepos.has(repoId));
    return;
  }
  if (el.dataset.branchRepo) {
    branchInputDraft = el.value;
    return;
  }
  if (el.dataset.swipeKey) {
    const pos = Math.max(0, Math.min(100, Number(el.value) || 0));
    imageSwipePos.set(el.dataset.swipeKey, pos);
    const stage = el.closest<HTMLElement>(".img-swipe-stage");
    if (stage) stage.style.setProperty("--pos", `${pos}%`);
  }
});

rootEl.addEventListener(
  "load",
  (event) => {
    const img = event.target as HTMLImageElement | null;
    if (!img || img.tagName !== "IMG") return;
    const dimKey = img.dataset.dimKey;
    if (!dimKey || !img.naturalWidth || !img.naturalHeight) return;
    imageDims.set(dimKey, { w: img.naturalWidth, h: img.naturalHeight });
    const text = `${img.naturalWidth}×${img.naturalHeight}`;
    const outs = rootEl.querySelectorAll<HTMLElement>(`[data-dim-out="${CSS.escape(dimKey)}"]`);
    for (const out of outs) {
      if (dimKey.startsWith("fv:") && fileViewer?.data) {
        out.textContent = `${text} · ${formatBytes(fileViewer.data.bytes)}`;
      } else {
        out.textContent = out.closest(".img-swipe-tag") ? ` ${text}` : text;
      }
    }
  },
  true
);

rootEl.addEventListener("keydown", (event) => {
  const el = event.target as HTMLElement | null;
  if (el?.dataset?.commitRepo && event.key === "Enter" && (event.metaKey || event.ctrlKey || !event.shiftKey)) {
    event.preventDefault();
    void commitRepo(el.dataset.commitRepo);
    return;
  }
  if (el?.dataset?.branchRepo && event.key === "Enter") {
    event.preventDefault();
    if (branchInputDraft.trim()) void switchBranch(el.dataset.branchRepo, branchInputDraft, true);
    return;
  }
  if (event.key !== "Enter" && event.key !== " ") return;
  const target = el?.closest<HTMLElement>("[data-action]");
  if (!target || target.tagName === "BUTTON" || target.tagName === "TEXTAREA" || target.tagName === "INPUT") return;
  event.preventDefault();
  target.click();
});

document.addEventListener("keydown", (event) => {
  const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
  const inInput = activeTag === "INPUT" || activeTag === "TEXTAREA";
  if (event.key === "/" && !inInput && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    searchOpen = true;
    justOpenedKey = "search";
    render();
    rootEl.querySelector<HTMLInputElement>("#repo-search-input")?.focus();
  } else if (event.key === "Escape") {
    if (fileViewer) {
      closeFileViewer();
      return;
    }
    let changed = false;
    if (branchMenuRepo) {
      branchMenuRepo = null;
      changed = true;
    } else if (searchOpen) {
      searchOpen = false;
      searchQuery = "";
      changed = true;
    } else if (settingsOpen) {
      settingsOpen = false;
      changed = true;
    }
    if (changed) render();
  }
});

wideQuery.addEventListener("change", () => {
  if (wideQuery.matches) ensureSelection();
  render();
});

function triggerFocusRefresh() {
  if (!prefs.autoRefresh || isRefreshing) return;
  if (!lastUpdatedAt || Date.now() - lastUpdatedAt > 3_000) void refreshAll(true);
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") triggerFocusRefresh();
});

window.addEventListener("focus", triggerFocusRefresh);

window.setInterval(() => {
  if (prefs.autoRefresh && document.visibilityState === "visible" && !isRefreshing) {
    void refreshAll(true);
  }
}, AUTO_REFRESH_INTERVAL_MS);

window.setInterval(() => {
  if (lastUpdatedAt && document.visibilityState === "visible") updateTimestampLabel();
}, 30_000);

app.ontoolresult = (result) => {
  applyPayload(result.structuredContent as Payload | undefined);
};

app.onhostcontextchanged = (ctx) => {
  applyTheme(ctx);
  render();
};

async function init() {
  syncLang();
  render();
  await app.connect();
  updateCapabilities();
  applyTheme(app.getHostContext());
  render();
  try {
    const res = await app.callServerTool({ name: "refresh_repos", arguments: {} });
    applyPayload(res.structuredContent as Payload | undefined);
  } catch {
    render();
  }
}

init();
