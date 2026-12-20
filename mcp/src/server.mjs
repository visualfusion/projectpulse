import { execFile, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import {
  getDemoCommitDiff,
  getDemoFileContent,
  getDemoImageDiff,
  getDemoPrefs,
  getDemoRepoDetails,
  getDemoRepoSummary,
  getDemoSnapshot,
  toggleDemoPin,
} from "./demoData.mjs";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = "ui://projectpulse/app.html";
const MAX_LINES_PER_FILE = 80;
const MAX_FILES_PER_COMMIT = 50;
const MAX_PUSH_LOG_LINES = 120;
const PUSH_TIMEOUT_MS = 15 * 60 * 1000;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_TEXT_VIEW_BYTES = 512 * 1024;
const MAX_TEXT_VIEW_LINES = 2000;
const IMAGE_MIMES = new Map([
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".gif", "image/gif"],
  [".svg", "image/svg+xml"],
  [".ico", "image/x-icon"],
  [".avif", "image/avif"],
  [".bmp", "image/bmp"],
]);

function getImageMime(filePath) {
  return IMAGE_MIMES.get(path.extname(filePath || "").toLowerCase()) || null;
}

function isImagePath(filePath) {
  return Boolean(getImageMime(filePath));
}
const ANSI_REGEX = /[\u001b\u009b][\[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g;
const CONFLICT_CODES = new Set(["DD", "AU", "UD", "UA", "DU", "AA", "UU"]);
const VALID_LOCALES = new Set(["auto", "en", "de", "ja"]);
const DEFAULT_DIR_CANDIDATES = [
  "Projects",
  "Projekte",
  "Developer",
  "Code",
  "code",
  "dev",
  "src",
  "workspace",
  "workspaces",
  "repos",
  "git",
];

function resolveHtmlPath() {
  const beside = path.join(__dirname, "app.html");
  if (fs.existsSync(beside)) return beside;
  return path.join(__dirname, "..", "dist", "app.html");
}

function resolveDataDir() {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith("--data-dir=")) {
      const val = arg.slice("--data-dir=".length).trim();
      if (val && val !== "${PLUGIN_DATA}") return val;
    }
  }
  const envDir = process.env.PLUGIN_DATA?.trim();
  if (envDir) return envDir;
  return path.join(os.homedir(), ".gemini", "antigravity", "plugin_data", "projectpulse");
}

const DATA_DIR = resolveDataDir();
const PREFS_PATH = path.join(DATA_DIR, "prefs.json");
const LEGACY_PREFS_PATH = path.join(path.dirname(DATA_DIR), "project-pulse", "prefs.json");

function expandHome(input) {
  const trimmed = String(input || "").trim();
  if (!trimmed) return "";
  if (trimmed === "~") return os.homedir();
  if (trimmed.startsWith("~/") || trimmed.startsWith("~\\")) {
    return path.resolve(os.homedir(), trimmed.slice(2));
  }
  return path.resolve(trimmed);
}

function isExistingDir(dirPath) {
  try {
    return Boolean(dirPath) && fs.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

function containsGitRepo(dirPath) {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    return entries.some(
      (d) =>
        (d.isDirectory() || d.isSymbolicLink()) &&
        fs.existsSync(path.join(dirPath, d.name, ".git"))
    );
  } catch {
    return false;
  }
}

function normalizeProjectDirs(rawDirs) {
  if (!Array.isArray(rawDirs)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of rawDirs) {
    if (typeof entry !== "string") continue;
    const trimmed = entry.trim();
    if (!trimmed || trimmed.includes("\0")) continue;
    if (!seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

function readPrefs() {
  try {
    const prefsFile = fs.existsSync(PREFS_PATH)
      ? PREFS_PATH
      : fs.existsSync(LEGACY_PREFS_PATH)
        ? LEGACY_PREFS_PATH
        : null;
    if (!prefsFile) {
      return {
        pinned: [],
        cleanCollapsed: false,
        autoRefresh: true,
        locale: "auto",
        projectDirs: [],
      };
    }
    const raw = JSON.parse(fs.readFileSync(prefsFile, "utf8"));
    const pinned = Array.isArray(raw?.pinned)
      ? [...new Set(raw.pinned.filter((n) => typeof n === "string" && n.length > 0))]
      : [];
    const cleanCollapsed = Boolean(raw?.cleanCollapsed);
    const autoRefresh = typeof raw?.autoRefresh === "boolean" ? raw.autoRefresh : true;
    const locale = VALID_LOCALES.has(raw?.locale) ? raw.locale : "auto";
    const projectDirs = normalizeProjectDirs(raw?.projectDirs);
    const demoMode = Boolean(raw?.demoMode);
    return { pinned, cleanCollapsed, autoRefresh, locale, projectDirs, demoMode };
  } catch {
    return {
      pinned: [],
      cleanCollapsed: false,
      autoRefresh: true,
      locale: "auto",
      projectDirs: [],
      demoMode: false,
    };
  }
}

function writePrefs(prefs) {
  const normalized = {
    pinned: Array.isArray(prefs?.pinned)
      ? [...new Set(prefs.pinned.filter((n) => typeof n === "string" && n.length > 0))]
      : [],
    cleanCollapsed: Boolean(prefs?.cleanCollapsed),
    autoRefresh: typeof prefs?.autoRefresh === "boolean" ? prefs.autoRefresh : true,
    locale: VALID_LOCALES.has(prefs?.locale) ? prefs.locale : "auto",
    projectDirs: normalizeProjectDirs(prefs?.projectDirs),
  };
  if (prefs?.demoMode === true) {
    normalized.demoMode = true;
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(PREFS_PATH, JSON.stringify(normalized, null, 2) + "\n", "utf8");
  return prefs?.demoMode === true ? normalized : { ...normalized, demoMode: false };
}

function isDemoMode(prefs = readPrefs()) {
  const envFlag = String(process.env.PROJECTPULSE_DEMO || "").trim().toLowerCase();
  return Boolean(prefs?.demoMode) || envFlag === "1" || envFlag === "true";
}

const DEMO_READ_ONLY_TOOLS = new Set([
  "push_repo",
  "pull_repo",
  "stage_files",
  "unstage_files",
  "commit_repo",
  "switch_branch",
  "discard_file",
  "stash_push",
  "stash_pop",
  "stash_drop",
]);

function resolveActiveDirs(prefs = readPrefs()) {
  if (prefs.projectDirs.length > 0) {
    const resolved = [...new Set(prefs.projectDirs.map(expandHome).filter(isExistingDir))];
    return { activeDirs: resolved, usingAutoDirs: false };
  }
  const envRaw = (process.env.PROJECTPULSE_DIRS || process.env.PROJECT_PULSE_DIRS)?.trim();
  if (envRaw) {
    const envDirs = envRaw
      .split(path.delimiter)
      .map(expandHome)
      .filter(isExistingDir);
    return { activeDirs: [...new Set(envDirs)], usingAutoDirs: false };
  }
  const home = os.homedir();
  const autoDirs = [];
  for (const name of DEFAULT_DIR_CANDIDATES) {
    const candidate = path.join(home, name);
    if (isExistingDir(candidate) && containsGitRepo(candidate)) {
      autoDirs.push(candidate);
    }
  }
  return { activeDirs: autoDirs, usingAutoDirs: true };
}

function discoverRepos(prefs = readPrefs()) {
  const { activeDirs, usingAutoDirs } = resolveActiveDirs(prefs);
  const rawRepos = [];
  const nameCounts = new Map();
  const seenPaths = new Set();

  for (const rootDir of activeDirs) {
    let entries;
    try {
      entries = fs.readdirSync(rootDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const d of entries) {
      if (!d.isDirectory() && !d.isSymbolicLink()) continue;
      const repoPath = path.join(rootDir, d.name);
      if (!fs.existsSync(path.join(repoPath, ".git"))) continue;
      let realPath = repoPath;
      try {
        realPath = fs.realpathSync(repoPath);
      } catch {
        // Keep repoPath
      }
      if (seenPaths.has(realPath)) continue;
      seenPaths.add(realPath);
      const base = d.name;
      nameCounts.set(base, (nameCounts.get(base) || 0) + 1);
      rawRepos.push({
        baseName: base,
        rootDir,
        rootLabel: path.basename(rootDir),
        repoPath,
      });
    }
  }

  const repos = rawRepos.map((item) => {
    const hasCollision = (nameCounts.get(item.baseName) || 0) > 1;
    const id = hasCollision ? `${item.rootLabel}/${item.baseName}` : item.baseName;
    const name = hasCollision ? `${item.baseName} (${item.rootLabel})` : item.baseName;
    return {
      id,
      name,
      rootDir: item.rootDir,
      rootLabel: item.rootLabel,
      repoPath: item.repoPath,
    };
  });

  repos.sort((a, b) => a.name.localeCompare(b.name));
  return { repos, activeDirs, usingAutoDirs };
}

function resolveRepo(repoId, prefs = readPrefs()) {
  if (typeof repoId !== "string" || !repoId || repoId.includes("\0")) return null;
  const { repos } = discoverRepos(prefs);
  return repos.find((r) => r.id === repoId) || null;
}

function isValidCommitHash(hash) {
  return typeof hash === "string" && /^[0-9a-f]{4,40}$/i.test(hash.trim());
}

function isSafeRelativePath(cwd, relPath) {
  if (typeof relPath !== "string" || !relPath.trim() || relPath.includes("\0")) return false;
  if (path.isAbsolute(relPath)) return false;
  const root = path.resolve(cwd);
  const resolved = path.resolve(root, relPath);
  return resolved.startsWith(root + path.sep);
}

async function resolveSafeWorkingFile(cwd, relPath) {
  if (!isSafeRelativePath(cwd, relPath)) return null;
  try {
    const [realBase, realTarget] = await Promise.all([
      fs.promises.realpath(cwd),
      fs.promises.realpath(path.resolve(cwd, relPath)),
    ]);
    if (!realTarget.startsWith(realBase + path.sep)) return null;
    return realTarget;
  } catch {
    return null;
  }
}

function isValidBranchName(name) {
  if (typeof name !== "string") return false;
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 120) return false;
  if (/[\s~^:?*\[\\\0]/.test(trimmed)) return false;
  if (trimmed.includes("..") || trimmed.includes("@{")) return false;
  if (
    trimmed.startsWith("-") ||
    trimmed.startsWith("/") ||
    trimmed.endsWith("/") ||
    trimmed.endsWith(".lock") ||
    trimmed.endsWith(".")
  ) {
    return false;
  }
  return true;
}

function isValidStashRef(ref) {
  return typeof ref === "string" && /^stash@\{\d+\}$/.test(ref.trim());
}

async function refreshSingleRepo(repoEntry, prefs) {
  const [summary, details] = await Promise.all([
    collectRepoSummary(repoEntry, new Set(prefs.pinned)),
    collectRepoDetails(repoEntry.id),
  ]);
  return { repo: summary, details, updatedAt: new Date().toISOString() };
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let nextIdx = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = nextIdx++;
      if (i >= items.length) break;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

function buildGitEnv() {
  if (process.platform === "win32") {
    return { ...process.env, GIT_TERMINAL_PROMPT: "0" };
  }
  return {
    ...process.env,
    PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH || "/usr/bin:/bin"}`,
    GIT_TERMINAL_PROMPT: "0",
  };
}

async function git(cwd, args, options = {}) {
  const { stdout } = await execFileAsync(
    "git",
    ["-c", "core.quotepath=false", ...args],
    {
      cwd,
      maxBuffer: 4 * 1024 * 1024,
      timeout: options.timeout ?? 10000,
      env: buildGitEnv(),
    }
  );
  return stdout;
}

async function gitBuffer(cwd, args, options = {}) {
  const { stdout } = await execFileAsync(
    "git",
    ["-c", "core.quotepath=false", ...args],
    {
      cwd,
      encoding: "buffer",
      maxBuffer: MAX_IMAGE_BYTES + 256 * 1024,
      timeout: options.timeout ?? 10000,
      env: buildGitEnv(),
    }
  );
  return stdout;
}

async function readGitImageBlob(cwd, rev, filePath, mime) {
  const spec = rev === "" ? `:${filePath}` : `${rev}:${filePath}`;
  let sizeRaw = "";
  try {
    sizeRaw = await git(cwd, ["cat-file", "-s", spec]);
  } catch {
    return null;
  }
  const bytes = Number.parseInt(sizeRaw.trim(), 10);
  if (!Number.isFinite(bytes)) return null;
  if (bytes > MAX_IMAGE_BYTES) {
    return { dataUri: null, bytes, tooLarge: true };
  }
  try {
    const buf = await gitBuffer(cwd, ["cat-file", "blob", spec]);
    return {
      dataUri: `data:${mime};base64,${buf.toString("base64")}`,
      bytes: buf.length,
      tooLarge: false,
    };
  } catch {
    return null;
  }
}

async function readWorkingImageFile(cwd, filePath, mime) {
  const safePath = await resolveSafeWorkingFile(cwd, filePath);
  if (!safePath) return null;
  let stat;
  try {
    stat = await fs.promises.stat(safePath);
  } catch {
    return null;
  }
  if (!stat.isFile()) return null;
  if (stat.size > MAX_IMAGE_BYTES) {
    return { dataUri: null, bytes: stat.size, tooLarge: true };
  }
  const buf = await fs.promises.readFile(safePath);
  return {
    dataUri: `data:${mime};base64,${buf.toString("base64")}`,
    bytes: buf.length,
    tooLarge: false,
  };
}

function resolveGitDir(cwd) {
  const dotGit = path.join(cwd, ".git");
  try {
    const stat = fs.statSync(dotGit);
    if (stat.isDirectory()) return dotGit;
    if (stat.isFile()) {
      const content = fs.readFileSync(dotGit, "utf8");
      const match = content.match(/^gitdir:\s*(.+)$/m);
      if (match) {
        return path.resolve(cwd, match[1].trim());
      }
    }
  } catch {
    return null;
  }
  return null;
}

function detectGitState(cwd) {
  const gitDir = resolveGitDir(cwd);
  if (!gitDir) return null;
  if (
    fs.existsSync(path.join(gitDir, "rebase-merge")) ||
    fs.existsSync(path.join(gitDir, "rebase-apply"))
  ) {
    return "rebase";
  }
  if (fs.existsSync(path.join(gitDir, "MERGE_HEAD"))) return "merge";
  if (fs.existsSync(path.join(gitDir, "CHERRY_PICK_HEAD"))) return "cherry-pick";
  if (fs.existsSync(path.join(gitDir, "REVERT_HEAD"))) return "revert";
  return null;
}

async function detectPrePushHook(cwd) {
  let hookPath = "";
  const hooksPath = (await git(cwd, ["config", "--get", "core.hooksPath"]).catch(() => "")).trim();
  if (hooksPath) {
    hookPath = path.resolve(cwd, hooksPath, "pre-push");
  } else {
    const gitDir = resolveGitDir(cwd);
    if (!gitDir) return false;
    hookPath = path.join(gitDir, "hooks", "pre-push");
  }
  try {
    if (!fs.existsSync(hookPath)) return false;
    const stat = fs.statSync(hookPath);
    if (!stat.isFile()) return false;
    if (process.platform === "win32") return true;
    return (stat.mode & 0o111) !== 0;
  } catch {
    return false;
  }
}

const pushJobs = new Map();
const pushProcs = new Map();

function serializePushJobs() {
  const out = {};
  for (const [repoId, job] of pushJobs.entries()) {
    out[repoId] = { ...job, lines: [...job.lines] };
  }
  return out;
}

function appendPushOutput(job, chunk) {
  const text = String(chunk).replace(ANSI_REGEX, "");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    if (!line.trim()) continue;
    job.lines.push(line);
    if (job.lines.length > MAX_PUSH_LOG_LINES) {
      job.lines.splice(0, job.lines.length - MAX_PUSH_LOG_LINES);
    }
    job.lastLine = line.trim();
  }
}

async function startPushJob(repoId) {
  const prefs = readPrefs();
  const repoEntry = resolveRepo(repoId, prefs);
  if (!repoEntry) {
    return { errorCode: "err_invalid_repo", error: `Invalid repository: ${repoId}` };
  }
  const existing = pushJobs.get(repoEntry.id);
  if (existing?.status === "running") {
    return { job: { ...existing, lines: [...existing.lines] } };
  }

  const cwd = repoEntry.repoPath;
  const gitState = detectGitState(cwd);
  if (gitState) {
    return {
      errorCode: "err_git_state",
      error: `Cannot push while ${gitState} is in progress.`,
    };
  }

  let ahead = 0;
  let behind = 0;
  try {
    const ab = (await git(cwd, ["rev-list", "--left-right", "--count", "@{u}...HEAD"])).trim();
    const parts = ab.split(/\s+/);
    if (parts.length !== 2) {
      return { errorCode: "err_no_upstream", error: "No upstream branch configured." };
    }
    behind = Number.parseInt(parts[0], 10) || 0;
    ahead = Number.parseInt(parts[1], 10) || 0;
  } catch {
    return { errorCode: "err_no_upstream", error: "No upstream branch configured." };
  }

  if (behind > 0) {
    return {
      errorCode: "err_behind",
      error: "Branch is behind remote — pull or rebase first.",
    };
  }
  if (ahead === 0) {
    return { errorCode: "err_nothing_to_push", error: "No local commits to push." };
  }

  const hasPushGate = await detectPrePushHook(cwd);
  const job = {
    repo: repoEntry.id,
    repoName: repoEntry.name,
    status: "running",
    startedAt: new Date().toISOString(),
    finishedAt: null,
    exitCode: null,
    lines: [],
    lastLine: "",
    hasPushGate,
    errorCode: null,
  };
  pushJobs.set(repoEntry.id, job);

  const proc = spawn("git", ["push"], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    env: buildGitEnv(),
  });
  pushProcs.set(repoEntry.id, proc);

  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    job.errorCode = "err_push_timeout";
    appendPushOutput(job, "Push timed out after 15 minutes.");
    proc.kill("SIGTERM");
  }, PUSH_TIMEOUT_MS);

  proc.stdout.on("data", (chunk) => appendPushOutput(job, chunk));
  proc.stderr.on("data", (chunk) => appendPushOutput(job, chunk));

  proc.on("error", (err) => {
    clearTimeout(timeout);
    pushProcs.delete(repoEntry.id);
    appendPushOutput(job, err?.message || "Failed to start git push.");
    job.status = "failed";
    job.exitCode = -1;
    job.finishedAt = new Date().toISOString();
  });

  proc.on("close", (code) => {
    clearTimeout(timeout);
    pushProcs.delete(repoEntry.id);
    job.exitCode = typeof code === "number" ? code : -1;
    job.finishedAt = new Date().toISOString();
    if (!timedOut && code === 0) {
      job.status = "success";
    } else {
      job.status = "failed";
    }
  });

  return { job: { ...job, lines: [...job.lines] } };
}

function parseRemoteUrl(rawUrl) {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return null;

  let candidate = null;
  const scpMatch = trimmed.match(/^(?:[^@\s]+@)?([A-Za-z0-9.-]+):(.+)$/);
  if (scpMatch && !trimmed.includes("://")) {
    candidate = `https://${scpMatch[1]}/${scpMatch[2]}`;
  } else {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "ssh:" || parsed.protocol === "git:") {
        candidate = `https://${parsed.hostname}${parsed.pathname}`;
      } else if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        parsed.username = "";
        parsed.password = "";
        parsed.search = "";
        parsed.hash = "";
        candidate = parsed.toString();
      }
    } catch {
      return null;
    }
  }

  if (!candidate) return null;
  candidate = candidate.replace(/\.git\/?$/i, "").replace(/\/+$/, "");
  try {
    const finalUrl = new URL(candidate);
    if (finalUrl.protocol !== "https:" && finalUrl.protocol !== "http:") return null;
    finalUrl.username = "";
    finalUrl.password = "";
    return finalUrl.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function parseNumstatZ(raw) {
  const map = new Map();
  if (!raw) return map;
  const tokens = raw.split("\0");
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token) continue;
    const firstTab = token.indexOf("\t");
    if (firstTab === -1) continue;
    const secondTab = token.indexOf("\t", firstTab + 1);
    if (secondTab === -1) continue;

    const addStr = token.slice(0, firstTab);
    const delStr = token.slice(firstTab + 1, secondTab);
    const rest = token.slice(secondTab + 1);

    let filePath = rest;
    let origPath = null;
    if (rest === "") {
      const oldPath = tokens[++i] || "";
      filePath = tokens[++i] || "";
      if (oldPath && oldPath !== filePath) origPath = oldPath;
    }
    if (!filePath) continue;

    const binary = addStr === "-" || delStr === "-";
    map.set(filePath, {
      additions: binary ? 0 : Number.parseInt(addStr, 10) || 0,
      deletions: binary ? 0 : Number.parseInt(delStr, 10) || 0,
      binary,
      origPath,
    });
  }
  return map;
}

function parseDiffByFile(rawDiff) {
  const map = new Map();
  if (!rawDiff || !rawDiff.trim()) return map;

  const chunks = rawDiff.split(/^diff --git /m).filter(Boolean);
  for (const chunk of chunks) {
    const lines = chunk.split("\n");
    const header = lines[0] || "";
    let filePath = "";
    let deletedPath = "";
    const diffLines = [];
    let inHunk = false;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];

      if (line.startsWith("+++ ")) {
        const target = line.slice(4).trim();
        if (target !== "/dev/null") {
          filePath = target.startsWith("b/") ? target.slice(2) : target;
        }
        continue;
      }
      if (line.startsWith("--- ")) {
        const source = line.slice(4).trim();
        if (source !== "/dev/null") {
          deletedPath = source.startsWith("a/") ? source.slice(2) : source;
        }
        continue;
      }
      if (
        line.startsWith("index ") ||
        line.startsWith("old mode ") ||
        line.startsWith("new mode ") ||
        line.startsWith("new file mode ") ||
        line.startsWith("deleted file mode ") ||
        line.startsWith("similarity index ") ||
        line.startsWith("dissimilarity index ") ||
        line.startsWith("rename from ") ||
        line.startsWith("rename to ") ||
        line.startsWith("copy from ") ||
        line.startsWith("copy to ") ||
        line.startsWith("Binary files ") ||
        line.startsWith("GIT binary patch")
      ) {
        continue;
      }
      if (line.startsWith("@@")) {
        inHunk = true;
        diffLines.push(line);
        continue;
      }
      if (inHunk) {
        if (
          line.startsWith("+") ||
          line.startsWith("-") ||
          line.startsWith(" ") ||
          line.startsWith("\\ No newline")
        ) {
          diffLines.push(line);
        }
      }
    }

    if (!filePath && deletedPath) {
      filePath = deletedPath;
    }
    if (!filePath) {
      const match = header.match(/^a\/.+?\s+b\/(.+)$/);
      if (match) filePath = match[1].trim();
    }

    if (filePath && diffLines.length > 0) {
      const prev = map.get(filePath) || [];
      map.set(filePath, prev.concat(diffLines));
    }
  }
  return map;
}

function parsePorcelainV1Z(raw) {
  const entries = [];
  if (!raw) return entries;
  const tokens = raw.split("\0");
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token || token.length < 4) continue;
    const x = token[0];
    const y = token[1];
    const filePath = token.slice(3);
    let origPath = null;
    if (x === "R" || x === "C" || y === "R" || y === "C") {
      origPath = tokens[++i] || null;
    }
    entries.push({ x, y, path: filePath, origPath });
  }
  return entries;
}

async function collectRepoSummary(repoEntry, pinnedSet) {
  const cwd = repoEntry.repoPath;
  try {
    const [statusRaw, logRaw, stashRaw] = await Promise.all([
      git(cwd, ["status", "--porcelain=v2", "--branch"]),
      git(cwd, ["log", "-1", "--format=%ct%x1f%s"]).catch(() => ""),
      git(cwd, ["stash", "list", "--format=%gd"]).catch(() => ""),
    ]);

    let branch = "unknown";
    let ahead = 0;
    let behind = 0;
    let dirtyCount = 0;
    let stagedCount = 0;
    let unstagedCount = 0;
    let untrackedCount = 0;
    let conflictCount = 0;

    for (const line of statusRaw.split("\n")) {
      if (!line) continue;
      if (line.startsWith("# branch.head ")) {
        branch = line.slice("# branch.head ".length).trim();
      } else if (line.startsWith("# branch.ab ")) {
        const match = line.match(/\+(\d+)\s+-(\d+)/);
        if (match) {
          ahead = Number.parseInt(match[1], 10) || 0;
          behind = Number.parseInt(match[2], 10) || 0;
        }
      } else if (line.startsWith("1 ") || line.startsWith("2 ")) {
        const xy = line.split(" ")[1] || "..";
        dirtyCount++;
        if (xy[0] && xy[0] !== ".") stagedCount++;
        if (xy[1] && xy[1] !== ".") unstagedCount++;
      } else if (line.startsWith("u ")) {
        dirtyCount++;
        conflictCount++;
      } else if (line.startsWith("? ")) {
        dirtyCount++;
        untrackedCount++;
      }
    }

    if (branch === "(detached)") {
      const sha = (await git(cwd, ["rev-parse", "--short", "HEAD"]).catch(() => "")).trim();
      branch = sha ? `detached@${sha}` : "detached";
    }

    let lastCommitTimestamp = null;
    let lastCommitSubject = null;
    const trimmedLog = logRaw.trim();
    if (trimmedLog) {
      const sepIdx = trimmedLog.indexOf("\x1f");
      if (sepIdx !== -1) {
        const ts = Number.parseInt(trimmedLog.slice(0, sepIdx), 10);
        lastCommitTimestamp = Number.isFinite(ts) ? ts : null;
        lastCommitSubject = trimmedLog.slice(sepIdx + 1).trim() || null;
      }
    }

    const stashCount = stashRaw
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean).length;

    return {
      id: repoEntry.id,
      name: repoEntry.name,
      rootLabel: repoEntry.rootLabel,
      branch,
      dirtyCount,
      stagedCount,
      unstagedCount,
      untrackedCount,
      conflictCount,
      ahead,
      behind,
      stashCount,
      gitState: detectGitState(cwd),
      lastCommitTimestamp,
      lastCommitSubject,
      pinned: pinnedSet.has(repoEntry.id),
    };
  } catch {
    return {
      id: repoEntry.id,
      name: repoEntry.name,
      rootLabel: repoEntry.rootLabel,
      branch: "unknown",
      dirtyCount: 0,
      stagedCount: 0,
      unstagedCount: 0,
      untrackedCount: 0,
      conflictCount: 0,
      ahead: 0,
      behind: 0,
      stashCount: 0,
      gitState: detectGitState(cwd),
      lastCommitTimestamp: null,
      lastCommitSubject: null,
      pinned: pinnedSet.has(repoEntry.id),
    };
  }
}

async function collectReposSnapshot(prefs = readPrefs()) {
  const { repos: discovered, activeDirs, usingAutoDirs } = discoverRepos(prefs);
  const pinnedSet = new Set(prefs.pinned);
  const repos = await mapWithConcurrency(discovered, 6, (entry) =>
    collectRepoSummary(entry, pinnedSet)
  );
  return { repos, activeDirs, usingAutoDirs };
}

function buildFileEntry({ cwd, group, code, filePath, origPath, diffMap, numstatMap }) {
  const displayPath = origPath ? `${origPath} → ${filePath}` : filePath;
  const isDirectory = filePath.endsWith("/");
  const absPath = path.join(cwd, filePath);
  const canOpenFile = !isDirectory && code !== "D" && fs.existsSync(absPath);
  const fileUri = canOpenFile ? pathToFileURL(absPath).href : null;

  const stats = numstatMap ? numstatMap.get(filePath) : undefined;
  const rawLines = diffMap ? diffMap.get(filePath) || [] : [];
  const diffTruncated = rawLines.length > MAX_LINES_PER_FILE;
  const diffLines = diffTruncated ? rawLines.slice(0, MAX_LINES_PER_FILE) : rawLines;

  return {
    group,
    code,
    path: filePath,
    origPath: origPath || null,
    displayPath,
    isDirectory,
    isImage: !isDirectory && isImagePath(filePath),
    fileUri,
    additions: stats ? stats.additions : 0,
    deletions: stats ? stats.deletions : 0,
    binary: stats ? stats.binary : false,
    diff: diffLines.join("\n"),
    diffTruncated,
    totalDiffLines: rawLines.length,
  };
}

async function collectRepoDetails(repoId) {
  const repoEntry = resolveRepo(repoId);
  if (!repoEntry) {
    throw new Error(`Invalid repository: ${repoId}`);
  }
  const cwd = repoEntry.repoPath;

  const [
    branchRaw,
    statusRaw,
    unstagedDiffRaw,
    stagedDiffRaw,
    unstagedStatRaw,
    stagedStatRaw,
    logRaw,
    abRaw,
    describeRaw,
    stashRaw,
    remoteRaw,
    hasPushGate,
    branchesRaw,
  ] = await Promise.all([
    git(cwd, ["rev-parse", "--abbrev-ref", "HEAD"]).catch(() => "unknown"),
    git(cwd, ["status", "--porcelain=v1", "-z"]).catch(() => ""),
    git(cwd, ["diff", "--no-color", "-U2"]).catch(() => ""),
    git(cwd, ["diff", "--cached", "--no-color", "-U2"]).catch(() => ""),
    git(cwd, ["diff", "--numstat", "-z"]).catch(() => ""),
    git(cwd, ["diff", "--cached", "--numstat", "-z"]).catch(() => ""),
    git(cwd, ["log", "-n", "6", "--pretty=format:%h%x1f%s%x1f%ct%x1f%an"]).catch(() => ""),
    git(cwd, ["rev-list", "--left-right", "--count", "@{u}...HEAD"]).catch(() => ""),
    git(cwd, ["describe", "--tags", "--long", "--abbrev=7"]).catch(() => ""),
    git(cwd, ["stash", "list", "--pretty=format:%gd%x1f%gs%x1f%ct"]).catch(() => ""),
    git(cwd, ["remote", "get-url", "origin"]).catch(() => ""),
    detectPrePushHook(cwd),
    git(cwd, ["for-each-ref", "--format=%(refname:short)", "refs/heads"]).catch(() => ""),
  ]);

  let branch = branchRaw.trim() || "unknown";
  if (branch === "HEAD") {
    const sha = (await git(cwd, ["rev-parse", "--short", "HEAD"]).catch(() => "")).trim();
    branch = sha ? `detached@${sha}` : "detached";
  }

  let ahead = 0;
  let behind = 0;
  const abParts = abRaw.trim().split(/\s+/);
  if (abParts.length === 2) {
    behind = Number.parseInt(abParts[0], 10) || 0;
    ahead = Number.parseInt(abParts[1], 10) || 0;
  }

  const stagedDiffMap = parseDiffByFile(stagedDiffRaw);
  const unstagedDiffMap = parseDiffByFile(unstagedDiffRaw);
  const stagedNumstatMap = parseNumstatZ(stagedStatRaw);
  const unstagedNumstatMap = parseNumstatZ(unstagedStatRaw);

  const files = [];
  for (const entry of parsePorcelainV1Z(statusRaw)) {
    const xy = `${entry.x}${entry.y}`;
    if (CONFLICT_CODES.has(xy)) {
      files.push(
        buildFileEntry({
          cwd,
          group: "conflict",
          code: xy,
          filePath: entry.path,
          origPath: entry.origPath,
          diffMap: unstagedDiffMap,
          numstatMap: unstagedNumstatMap,
        })
      );
      continue;
    }
    if (entry.x === "?" && entry.y === "?") {
      files.push(
        buildFileEntry({
          cwd,
          group: "untracked",
          code: "??",
          filePath: entry.path,
          origPath: null,
          diffMap: null,
          numstatMap: null,
        })
      );
      continue;
    }
    if (entry.x !== " ") {
      files.push(
        buildFileEntry({
          cwd,
          group: "staged",
          code: entry.x,
          filePath: entry.path,
          origPath: entry.origPath,
          diffMap: stagedDiffMap,
          numstatMap: stagedNumstatMap,
        })
      );
    }
    if (entry.y !== " ") {
      files.push(
        buildFileEntry({
          cwd,
          group: "unstaged",
          code: entry.y,
          filePath: entry.path,
          origPath: null,
          diffMap: unstagedDiffMap,
          numstatMap: unstagedNumstatMap,
        })
      );
    }
  }

  const commits = logRaw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [hash = "", subject = "", tsStr = "", author = ""] = line.split("\x1f");
      const ts = Number.parseInt(tsStr, 10);
      return {
        hash,
        subject,
        timestamp: Number.isFinite(ts) ? ts : null,
        author,
      };
    });

  let lastTag = null;
  const tagMatch = describeRaw.trim().match(/^(.+)-(\d+)-g([0-9a-f]+)$/);
  if (tagMatch) {
    lastTag = {
      name: tagMatch[1],
      commitsSince: Number.parseInt(tagMatch[2], 10) || 0,
    };
  }

  const stashes = stashRaw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [ref = "", message = "", tsStr = ""] = line.split("\x1f");
      const ts = Number.parseInt(tsStr, 10);
      return {
        ref,
        message,
        timestamp: Number.isFinite(ts) ? ts : null,
      };
    });

  const branches = branchesRaw
    .split("\n")
    .map((b) => b.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  return {
    id: repoEntry.id,
    name: repoEntry.name,
    repoPath: cwd,
    branch,
    branches,
    ahead,
    behind,
    gitState: detectGitState(cwd),
    lastTag,
    stashes,
    remoteUrl: parseRemoteUrl(remoteRaw),
    hasPushGate,
    files,
    commits,
  };
}

async function collectCommitDiff(repoId, rawHash) {
  const repoEntry = resolveRepo(repoId);
  if (!repoEntry) {
    throw new Error(`Invalid repository: ${repoId}`);
  }
  if (!isValidCommitHash(rawHash)) {
    throw new Error(`Invalid commit hash: ${rawHash}`);
  }
  const hash = rawHash.trim();
  const cwd = repoEntry.repoPath;

  const [metaRaw, diffRaw, statRaw] = await Promise.all([
    git(cwd, ["show", "--no-color", "-s", "--format=%H%x1f%h%x1f%s%x1f%an%x1f%ct%x1f%b", hash]),
    git(cwd, ["show", "--no-color", "--format=", "-U2", "--first-parent", hash]).catch(() => ""),
    git(cwd, ["show", "--no-color", "--format=", "--numstat", "-z", "--first-parent", hash]).catch(() => ""),
  ]);

  const parts = metaRaw.split("\x1f");
  const fullHash = (parts[0] || hash).trim();
  const shortHash = (parts[1] || hash.slice(0, 7)).trim();
  const subject = (parts[2] || "").trim();
  const author = (parts[3] || "").trim();
  const ts = Number.parseInt((parts[4] || "").trim(), 10);
  const timestamp = Number.isFinite(ts) ? ts : null;
  const body = (parts.slice(5).join("\x1f") || "").trim();

  const diffMap = parseDiffByFile(diffRaw);
  const numstatMap = parseNumstatZ(statRaw);

  const allPathSet = new Set();
  for (const p of numstatMap.keys()) allPathSet.add(p);
  for (const p of diffMap.keys()) allPathSet.add(p);
  const allPaths = [...allPathSet];

  let totalAdditions = 0;
  let totalDeletions = 0;
  for (const stat of numstatMap.values()) {
    if (!stat.binary) {
      totalAdditions += stat.additions;
      totalDeletions += stat.deletions;
    }
  }

  const totalFiles = allPaths.length;
  const filesTruncated = totalFiles > MAX_FILES_PER_COMMIT;
  const files = allPaths.slice(0, MAX_FILES_PER_COMMIT).map((filePath) => {
    const stat = numstatMap.get(filePath);
    const rawLines = diffMap.get(filePath) || [];
    const diffTruncated = rawLines.length > MAX_LINES_PER_FILE;
    const diffLines = diffTruncated ? rawLines.slice(0, MAX_LINES_PER_FILE) : rawLines;
    return {
      path: filePath,
      origPath: stat?.origPath || null,
      isImage: isImagePath(filePath),
      additions: stat ? stat.additions : 0,
      deletions: stat ? stat.deletions : 0,
      binary: stat ? stat.binary : false,
      diff: diffLines.join("\n"),
      diffTruncated,
      totalDiffLines: rawLines.length,
    };
  });

  return {
    repo: repoEntry.id,
    hash: fullHash,
    shortHash,
    subject,
    body,
    author,
    timestamp,
    totalAdditions,
    totalDeletions,
    totalFiles,
    filesTruncated,
    files,
  };
}

async function collectImageDiff(args) {
  const repoEntry = resolveRepo(args?.repo);
  if (!repoEntry) {
    throw new Error(`Invalid repository: ${args?.repo}`);
  }
  const cwd = repoEntry.repoPath;
  const filePath = typeof args?.path === "string" ? args.path : "";
  if (!isSafeRelativePath(cwd, filePath)) {
    throw new Error(`Invalid path: ${filePath}`);
  }
  const mime = getImageMime(filePath);
  if (!mime) {
    throw new Error(`Not a supported image file: ${filePath}`);
  }
  const origPath = typeof args?.origPath === "string" ? args.origPath : "";
  const beforePath = origPath && isSafeRelativePath(cwd, origPath) ? origPath : filePath;

  const hash = typeof args?.hash === "string" ? args.hash.trim() : "";
  const group = typeof args?.group === "string" ? args.group : "";
  let before = null;
  let after = null;

  if (hash) {
    if (!isValidCommitHash(hash)) {
      throw new Error(`Invalid commit hash: ${hash}`);
    }
    [before, after] = await Promise.all([
      readGitImageBlob(cwd, `${hash}^`, beforePath, mime),
      readGitImageBlob(cwd, hash, filePath, mime),
    ]);
  } else if (group === "untracked") {
    before = null;
    after = await readWorkingImageFile(cwd, filePath, mime);
  } else if (group === "staged") {
    [before, after] = await Promise.all([
      readGitImageBlob(cwd, "HEAD", beforePath, mime),
      readGitImageBlob(cwd, "", filePath, mime),
    ]);
  } else {
    const [idxBefore, workAfter] = await Promise.all([
      readGitImageBlob(cwd, "", beforePath, mime),
      readWorkingImageFile(cwd, filePath, mime),
    ]);
    before = idxBefore ?? (await readGitImageBlob(cwd, "HEAD", beforePath, mime));
    after = workAfter;
  }

  return {
    repo: repoEntry.id,
    path: filePath,
    mime,
    isSvg: mime === "image/svg+xml",
    before,
    after,
  };
}

async function collectFileContent(args) {
  const repoEntry = resolveRepo(args?.repo);
  if (!repoEntry) {
    throw new Error(`Invalid repository: ${args?.repo}`);
  }
  const cwd = repoEntry.repoPath;
  const filePath = typeof args?.path === "string" ? args.path : "";
  if (!isSafeRelativePath(cwd, filePath)) {
    throw new Error(`Invalid path: ${filePath}`);
  }
  const hash = typeof args?.hash === "string" ? args.hash.trim() : "";
  const group = typeof args?.group === "string" ? args.group : "";
  if (hash && !isValidCommitHash(hash)) {
    throw new Error(`Invalid commit hash: ${hash}`);
  }

  const mime = getImageMime(filePath);
  if (mime) {
    let img = null;
    if (hash) {
      img = await readGitImageBlob(cwd, hash, filePath, mime);
    } else if (group === "staged") {
      img = (await readGitImageBlob(cwd, "", filePath, mime)) ?? (await readWorkingImageFile(cwd, filePath, mime));
    } else {
      img = await readWorkingImageFile(cwd, filePath, mime);
    }
    if (!img) {
      throw new Error(`File not found: ${filePath}`);
    }
    return {
      repo: repoEntry.id,
      path: filePath,
      kind: "image",
      mime,
      dataUri: img.dataUri,
      bytes: img.bytes,
      tooLarge: img.tooLarge,
    };
  }

  let bytes = 0;
  let buf = null;
  if (hash || group === "staged") {
    const spec = hash ? `${hash}:${filePath}` : `:${filePath}`;
    let sizeRaw = "";
    let foundInGit = false;
    try {
      sizeRaw = await git(cwd, ["cat-file", "-s", spec]);
      foundInGit = true;
    } catch {
      if (hash) throw new Error(`File not found: ${filePath}`);
    }
    if (foundInGit) {
      bytes = Number.parseInt(sizeRaw.trim(), 10);
      if (!Number.isFinite(bytes)) {
        throw new Error(`File not found: ${filePath}`);
      }
      if (bytes > MAX_TEXT_VIEW_BYTES) {
        return {
          repo: repoEntry.id,
          path: filePath,
          kind: "text",
          content: "",
          bytes,
          totalLines: 0,
          shownLines: 0,
          truncated: false,
          tooLarge: true,
        };
      }
      buf = await gitBuffer(cwd, ["cat-file", "blob", spec]);
    }
  }
  if (!buf) {
    const safePath = await resolveSafeWorkingFile(cwd, filePath);
    if (!safePath) {
      throw new Error(`File not found: ${filePath}`);
    }
    let stat;
    try {
      stat = await fs.promises.stat(safePath);
    } catch {
      throw new Error(`File not found: ${filePath}`);
    }
    if (!stat.isFile()) {
      throw new Error(`File not found: ${filePath}`);
    }
    bytes = stat.size;
    if (bytes > MAX_TEXT_VIEW_BYTES) {
      return {
        repo: repoEntry.id,
        path: filePath,
        kind: "text",
        content: "",
        bytes,
        totalLines: 0,
        shownLines: 0,
        truncated: false,
        tooLarge: true,
      };
    }
    buf = await fs.promises.readFile(safePath);
  }

  const sample = buf.subarray(0, Math.min(buf.length, 8192));
  if (sample.includes(0)) {
    return {
      repo: repoEntry.id,
      path: filePath,
      kind: "binary",
      bytes: buf.length,
      tooLarge: false,
    };
  }

  const text = buf.toString("utf8");
  const allLines = text.split(/\r?\n/);
  const truncated = allLines.length > MAX_TEXT_VIEW_LINES;
  const shownLines = truncated ? MAX_TEXT_VIEW_LINES : allLines.length;
  const content = truncated ? allLines.slice(0, MAX_TEXT_VIEW_LINES).join("\n") : text;

  let diff = "";
  let diffTruncated = false;
  let totalDiffLines = 0;
  if (!hash && (group === "staged" || group === "unstaged" || group === "conflict")) {
    const diffArgs =
      group === "staged"
        ? ["diff", "--cached", "--no-color", "-U3", "--", filePath]
        : ["diff", "--no-color", "-U3", "--", filePath];
    const rawDiff = await git(cwd, diffArgs).catch(() => "");
    const diffLines = parseDiffByFile(rawDiff).get(filePath) || [];
    totalDiffLines = diffLines.length;
    diffTruncated = totalDiffLines > MAX_TEXT_VIEW_LINES;
    diff = (diffTruncated ? diffLines.slice(0, MAX_TEXT_VIEW_LINES) : diffLines).join("\n");
  }

  return {
    repo: repoEntry.id,
    path: filePath,
    kind: "text",
    content,
    bytes: buf.length,
    totalLines: allLines.length,
    shownLines,
    truncated,
    tooLarge: false,
    diff,
    diffTruncated,
    totalDiffLines,
  };
}

const server = new Server(
  { name: "projectpulse", version: "1.3.0" },
  { capabilities: { tools: {}, resources: {} } }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: APP_URI,
      name: "ProjectPulse UI",
      description: "Live Git status dashboard for your local repositories",
      mimeType: "text/html;profile=mcp-app",
      _meta: { ui: { prefersBorder: false } },
    },
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== APP_URI) {
    throw new Error(`Unknown resource: ${request.params.uri}`);
  }
  const html = fs.readFileSync(resolveHtmlPath(), "utf8");
  return {
    contents: [
      {
        uri: APP_URI,
        mimeType: "text/html;profile=mcp-app",
        text: html,
      },
    ],
  };
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "open_projectpulse",
      title: "ProjectPulse",
      description: "Opens the live Git status dashboard for your local repositories.",
      inputSchema: { type: "object", properties: {} },
      _meta: {
        ui: { resourceUri: APP_URI },
        "com.google.antigravity/ui": {
          entrypoints: [
            { type: "aux_pane", title: "ProjectPulse" },
            { type: "global", title: "ProjectPulse" },
          ],
        },
      },
    },
    {
      name: "refresh_repos",
      title: "Refresh repositories",
      description: "Re-reads the Git status across configured project folders.",
      inputSchema: { type: "object", properties: {} },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "repo_details",
      title: "Repository details",
      description: "Returns changed files, commits, tags, stashes, and diffs for a repository.",
      inputSchema: {
        type: "object",
        properties: { repo: { type: "string" } },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "toggle_pin",
      title: "Toggle pin",
      description: "Pins or unpins a repository at the top of ProjectPulse.",
      inputSchema: {
        type: "object",
        properties: { repo: { type: "string" } },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "set_prefs",
      title: "Save preferences",
      description: "Saves UI preferences, language, and project folders for ProjectPulse.",
      inputSchema: {
        type: "object",
        properties: {
          cleanCollapsed: { type: "boolean" },
          autoRefresh: { type: "boolean" },
          locale: { type: "string", enum: ["auto", "en", "de", "ja"] },
          projectDirs: { type: "array", items: { type: "string" } },
        },
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "fetch_repo",
      title: "Fetch remote",
      description: "Runs git fetch --prune for a repository and refreshes its status.",
      inputSchema: {
        type: "object",
        properties: { repo: { type: "string" } },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "commit_diff",
      title: "Commit diff",
      description: "Returns metadata, file stats, and diff for a single commit.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          hash: { type: "string" },
        },
        required: ["repo", "hash"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "push_repo",
      title: "Push repository",
      description: "Starts an asynchronous git push (respecting pre-push hooks) in the background.",
      inputSchema: {
        type: "object",
        properties: { repo: { type: "string" } },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "push_status",
      title: "Push status",
      description: "Returns running and finished background push jobs with log tails.",
      inputSchema: {
        type: "object",
        properties: { repo: { type: "string" } },
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "dismiss_push_job",
      title: "Dismiss push job",
      description: "Removes a finished push job banner from ProjectPulse.",
      inputSchema: {
        type: "object",
        properties: { repo: { type: "string" } },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "pull_repo",
      title: "Pull repository",
      description: "Runs git pull --ff-only on a clean repository.",
      inputSchema: {
        type: "object",
        properties: { repo: { type: "string" } },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "stage_files",
      title: "Stage files",
      description: "Stages one or more files, or all changes.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          paths: { type: "array", items: { type: "string" } },
          all: { type: "boolean" },
        },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "unstage_files",
      title: "Unstage files",
      description: "Unstages one or more files, or all staged changes.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          paths: { type: "array", items: { type: "string" } },
          all: { type: "boolean" },
        },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "commit_repo",
      title: "Commit staged changes",
      description: "Commits currently staged changes with a message (runs hooks).",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          message: { type: "string" },
        },
        required: ["repo", "message"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "switch_branch",
      title: "Switch branch",
      description: "Switches to a local branch or creates a new one.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          branch: { type: "string" },
          create: { type: "boolean" },
        },
        required: ["repo", "branch"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "discard_file",
      title: "Discard tracked file changes",
      description: "Discards unstaged modifications in a tracked file.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          path: { type: "string" },
        },
        required: ["repo", "path"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "stash_push",
      title: "Stash changes",
      description: "Saves current changes (including untracked files) to a new stash.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          message: { type: "string" },
        },
        required: ["repo"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "stash_pop",
      title: "Pop stash",
      description: "Applies and removes the specified stash entry.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          ref: { type: "string" },
        },
        required: ["repo", "ref"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "stash_drop",
      title: "Drop stash",
      description: "Removes the specified stash entry.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          ref: { type: "string" },
        },
        required: ["repo", "ref"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "fetch_all_repos",
      title: "Fetch all repositories",
      description: "Runs git fetch --prune across all discovered repositories.",
      inputSchema: { type: "object", properties: {} },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "image_diff",
      title: "Image diff",
      description: "Loads before/after image data URIs for visual diff comparison.",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          path: { type: "string" },
          origPath: { type: "string" },
          group: { type: "string", enum: ["staged", "unstaged", "untracked", "conflict"] },
          hash: { type: "string" },
        },
        required: ["repo", "path"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
    {
      name: "read_file_content",
      title: "Read file content",
      description: "Reads a repository file for the in-plugin viewer (text, image, or binary metadata).",
      inputSchema: {
        type: "object",
        properties: {
          repo: { type: "string" },
          path: { type: "string" },
          group: { type: "string", enum: ["staged", "unstaged", "untracked", "conflict"] },
          hash: { type: "string" },
        },
        required: ["repo", "path"],
      },
      _meta: { ui: { visibility: ["app"] } },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const activePrefs = readPrefs();

  if (isDemoMode(activePrefs)) {
    if (name === "repo_details") {
      const details = getDemoRepoDetails(args?.repo);
      return {
        content: [{ type: "text", text: `${details.name}: ${details.files.length} changed files.` }],
        structuredContent: { details },
      };
    }

    if (name === "commit_diff") {
      const commitDiff = getDemoCommitDiff(args?.repo, args?.hash);
      return {
        content: [{ type: "text", text: `${commitDiff.repo}@${commitDiff.shortHash}: ${commitDiff.totalFiles} files.` }],
        structuredContent: { commitDiff },
      };
    }

    if (name === "image_diff") {
      const imageDiff = getDemoImageDiff(args);
      return {
        content: [{ type: "text", text: `Image diff for ${imageDiff.path}` }],
        structuredContent: { imageDiff },
      };
    }

    if (name === "read_file_content") {
      const fileContent = getDemoFileContent(args);
      return {
        content: [{ type: "text", text: `Loaded ${fileContent.path}` }],
        structuredContent: { fileContent },
      };
    }

    if (name === "toggle_pin") {
      const { repo, nowPinned, pinned } = toggleDemoPin(args?.repo);
      return {
        content: [{ type: "text", text: nowPinned ? `Pinned ${repo.name}.` : `Unpinned ${repo.name}.` }],
        structuredContent: { prefs: { ...activePrefs, pinned } },
      };
    }

    if (name === "fetch_repo") {
      const summary = getDemoRepoSummary(args?.repo);
      const details = getDemoRepoDetails(args?.repo);
      return {
        content: [{ type: "text", text: `${details.name}: remote updated.` }],
        structuredContent: { repo: summary, details, updatedAt: new Date().toISOString() },
      };
    }

    if (name === "fetch_all_repos") {
      const snapshot = getDemoSnapshot();
      return {
        content: [{ type: "text", text: `Fetched ${snapshot.repos.length} repositories (0 failed).` }],
        structuredContent: {
          ...snapshot,
          prefs: getDemoPrefs(activePrefs),
          pushJobs: [],
          fetchedCount: snapshot.repos.length,
          failedCount: 0,
          updatedAt: new Date().toISOString(),
        },
      };
    }

    if (DEMO_READ_ONLY_TOOLS.has(name)) {
      return {
        isError: true,
        content: [{ type: "text", text: "Demo mode is read-only." }],
        structuredContent: { error: "Demo mode is read-only." },
      };
    }

    if (name === "open_projectpulse" || name === "refresh_repos") {
      const snapshot = getDemoSnapshot();
      return {
        content: [{ type: "text", text: `${snapshot.repos.length} Git repositories checked.` }],
        structuredContent: {
          ...snapshot,
          prefs: getDemoPrefs(activePrefs),
          pushJobs: [],
          updatedAt: new Date().toISOString(),
        },
      };
    }
  }

  if (name === "repo_details") {
    const details = await collectRepoDetails(args?.repo);
    return {
      content: [
        { type: "text", text: `${details.name}: ${details.files.length} changed files.` },
      ],
      structuredContent: { details },
    };
  }

  if (name === "commit_diff") {
    const commitDiff = await collectCommitDiff(args?.repo, args?.hash);
    return {
      content: [
        {
          type: "text",
          text: `${commitDiff.repo}@${commitDiff.shortHash}: ${commitDiff.totalFiles} files.`,
        },
      ],
      structuredContent: { commitDiff },
    };
  }

  if (name === "image_diff") {
    const imageDiff = await collectImageDiff(args);
    return {
      content: [{ type: "text", text: `Image diff for ${imageDiff.path}` }],
      structuredContent: { imageDiff },
    };
  }

  if (name === "read_file_content") {
    const fileContent = await collectFileContent(args);
    return {
      content: [{ type: "text", text: `Loaded ${fileContent.path}` }],
      structuredContent: { fileContent },
    };
  }

  if (name === "toggle_pin") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) {
      throw new Error(`Invalid repository: ${args?.repo}`);
    }
    const set = new Set(prefs.pinned);
    if (set.has(repoEntry.id)) set.delete(repoEntry.id);
    else set.add(repoEntry.id);
    const nextPrefs = writePrefs({ ...prefs, pinned: [...set] });
    return {
      content: [
        {
          type: "text",
          text: set.has(repoEntry.id)
            ? `Pinned ${repoEntry.name}.`
            : `Unpinned ${repoEntry.name}.`,
        },
      ],
      structuredContent: { prefs: nextPrefs },
    };
  }

  if (name === "set_prefs") {
    const current = readPrefs();
    let invalidDirs = [];
    const patch = {};
    if (typeof args?.cleanCollapsed === "boolean") patch.cleanCollapsed = args.cleanCollapsed;
    if (typeof args?.autoRefresh === "boolean") patch.autoRefresh = args.autoRefresh;
    if (typeof args?.locale === "string" && VALID_LOCALES.has(args.locale)) {
      patch.locale = args.locale;
    }
    if (Array.isArray(args?.projectDirs)) {
      const normalized = normalizeProjectDirs(args.projectDirs);
      invalidDirs = normalized.filter((d) => !isExistingDir(expandHome(d)));
      patch.projectDirs = normalized;
    }
    const prefs = writePrefs({ ...current, ...patch });
    const { activeDirs, usingAutoDirs } = resolveActiveDirs(prefs);
    return {
      content: [{ type: "text", text: "Preferences saved." }],
      structuredContent: { prefs, activeDirs, usingAutoDirs, invalidDirs },
    };
  }

  if (name === "fetch_repo") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) {
      throw new Error(`Invalid repository: ${args?.repo}`);
    }
    try {
      await git(repoEntry.repoPath, ["fetch", "--prune"], { timeout: 15000 });
    } catch (err) {
      const msg = err?.stderr?.trim() || err?.message || "Fetch failed";
      return {
        isError: true,
        content: [{ type: "text", text: msg }],
        structuredContent: { error: msg },
      };
    }
    const [summary, details] = await Promise.all([
      collectRepoSummary(repoEntry, new Set(prefs.pinned)),
      collectRepoDetails(repoEntry.id),
    ]);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: remote updated.` }],
      structuredContent: {
        repo: summary,
        details,
        updatedAt: new Date().toISOString(),
      },
    };
  }

  if (name === "push_repo") {
    const result = await startPushJob(args?.repo);
    if (result.error) {
      return {
        isError: true,
        content: [{ type: "text", text: result.error }],
        structuredContent: {
          error: result.error,
          errorCode: result.errorCode || null,
          pushJobs: serializePushJobs(),
        },
      };
    }
    return {
      content: [{ type: "text", text: `${args?.repo}: push started.` }],
      structuredContent: { pushJob: result.job, pushJobs: serializePushJobs() },
    };
  }

  if (name === "push_status") {
    return {
      content: [{ type: "text", text: "Push status retrieved." }],
      structuredContent: { pushJobs: serializePushJobs() },
    };
  }

  if (name === "dismiss_push_job") {
    const repoId = args?.repo;
    if (typeof repoId === "string" && pushJobs.has(repoId)) {
      if (pushJobs.get(repoId)?.status !== "running") {
        pushJobs.delete(repoId);
      }
    }
    return {
      content: [{ type: "text", text: "Push banner dismissed." }],
      structuredContent: { pushJobs: serializePushJobs() },
    };
  }

  if (name === "pull_repo") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) {
      return {
        isError: true,
        content: [{ type: "text", text: "Invalid repository." }],
        structuredContent: { errorCode: "err_invalid_repo", error: "Invalid repository." },
      };
    }
    if (detectGitState(repoEntry.repoPath)) {
      return {
        isError: true,
        content: [{ type: "text", text: "Cannot pull during an active merge/rebase." }],
        structuredContent: { errorCode: "err_git_state", error: "Cannot pull during an active merge/rebase." },
      };
    }
    const trackedDirty = (
      await git(repoEntry.repoPath, ["status", "--porcelain=v1", "--untracked-files=no"]).catch(() => "")
    ).trim();
    if (trackedDirty) {
      return {
        isError: true,
        content: [{ type: "text", text: "Working tree has local changes — commit or stash before pulling." }],
        structuredContent: { errorCode: "err_dirty_pull", error: "Working tree has local changes — commit or stash before pulling." },
      };
    }
    try {
      await git(repoEntry.repoPath, ["pull", "--ff-only"], { timeout: 20000 });
    } catch (err) {
      const msg = err?.stderr?.trim() || err?.message || "Pull failed";
      const fresh = await refreshSingleRepo(repoEntry, prefs);
      return {
        isError: true,
        content: [{ type: "text", text: msg }],
        structuredContent: { errorCode: "err_pull_failed", error: msg, ...fresh },
      };
    }
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: pulled (ff-only).` }],
      structuredContent: fresh,
    };
  }

  if (name === "stage_files") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) throw new Error(`Invalid repository: ${args?.repo}`);
    if (args?.all === true) {
      await git(repoEntry.repoPath, ["add", "-A"]);
    } else {
      const paths = Array.isArray(args?.paths) ? args.paths : [];
      if (paths.length === 0) throw new Error("No paths provided.");
      for (const p of paths) {
        if (!isSafeRelativePath(repoEntry.repoPath, p)) {
          throw new Error(`Invalid file path: ${p}`);
        }
      }
      await git(repoEntry.repoPath, ["add", "--", ...paths]);
    }
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: staged.` }],
      structuredContent: fresh,
    };
  }

  if (name === "unstage_files") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) throw new Error(`Invalid repository: ${args?.repo}`);
    let hasHead = true;
    try {
      await git(repoEntry.repoPath, ["rev-parse", "--verify", "HEAD"]);
    } catch {
      hasHead = false;
    }
    if (args?.all === true) {
      if (hasHead) {
        await git(repoEntry.repoPath, ["reset", "HEAD", "--"]);
      } else {
        await git(repoEntry.repoPath, ["rm", "--cached", "-r", "--ignore-unmatch", "."]);
      }
    } else {
      const paths = Array.isArray(args?.paths) ? args.paths : [];
      if (paths.length === 0) throw new Error("No paths provided.");
      for (const p of paths) {
        if (!isSafeRelativePath(repoEntry.repoPath, p)) {
          throw new Error(`Invalid file path: ${p}`);
        }
      }
      if (hasHead) {
        await git(repoEntry.repoPath, ["reset", "HEAD", "--", ...paths]);
      } else {
        await git(repoEntry.repoPath, ["rm", "--cached", "--", ...paths]);
      }
    }
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: unstaged.` }],
      structuredContent: fresh,
    };
  }

  if (name === "commit_repo") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) throw new Error(`Invalid repository: ${args?.repo}`);
    const message = typeof args?.message === "string" ? args.message.trim() : "";
    if (!message) {
      return {
        isError: true,
        content: [{ type: "text", text: "Commit message cannot be empty." }],
        structuredContent: { errorCode: "err_empty_commit_msg", error: "Commit message cannot be empty." },
      };
    }
    const stagedList = (
      await git(repoEntry.repoPath, ["diff", "--cached", "--name-only"]).catch(() => "")
    ).trim();
    if (!stagedList) {
      return {
        isError: true,
        content: [{ type: "text", text: "No staged changes to commit." }],
        structuredContent: { errorCode: "err_nothing_staged", error: "No staged changes to commit." },
      };
    }
    try {
      await git(repoEntry.repoPath, ["commit", "-m", message], { timeout: 30000 });
    } catch (err) {
      const msg = err?.stderr?.trim() || err?.stdout?.trim() || err?.message || "Commit failed";
      const fresh = await refreshSingleRepo(repoEntry, prefs);
      return {
        isError: true,
        content: [{ type: "text", text: msg }],
        structuredContent: { errorCode: "err_commit_failed", error: msg, ...fresh },
      };
    }
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: committed.` }],
      structuredContent: fresh,
    };
  }

  if (name === "switch_branch") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) throw new Error(`Invalid repository: ${args?.repo}`);
    const branch = typeof args?.branch === "string" ? args.branch.trim() : "";
    if (!isValidBranchName(branch)) {
      return {
        isError: true,
        content: [{ type: "text", text: "Invalid branch name." }],
        structuredContent: { errorCode: "err_invalid_branch", error: "Invalid branch name." },
      };
    }
    if (detectGitState(repoEntry.repoPath)) {
      return {
        isError: true,
        content: [{ type: "text", text: "Cannot switch branches during an active merge/rebase." }],
        structuredContent: { errorCode: "err_git_state", error: "Cannot switch branches during an active merge/rebase." },
      };
    }
    try {
      const switchArgs = args?.create === true ? ["switch", "-c", branch] : ["switch", branch];
      await git(repoEntry.repoPath, switchArgs, { timeout: 15000 });
    } catch (err) {
      const msg = err?.stderr?.trim() || err?.message || "Branch switch failed";
      const fresh = await refreshSingleRepo(repoEntry, prefs);
      return {
        isError: true,
        content: [{ type: "text", text: msg }],
        structuredContent: { error: msg, ...fresh },
      };
    }
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: switched to ${branch}.` }],
      structuredContent: fresh,
    };
  }

  if (name === "discard_file") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) throw new Error(`Invalid repository: ${args?.repo}`);
    const filePath = args?.path;
    if (!isSafeRelativePath(repoEntry.repoPath, filePath)) {
      throw new Error(`Invalid file path: ${filePath}`);
    }
    try {
      await git(repoEntry.repoPath, ["ls-files", "--error-unmatch", "--", filePath]);
    } catch {
      return {
        isError: true,
        content: [{ type: "text", text: "Only tracked files can be discarded." }],
        structuredContent: { errorCode: "err_untracked_discard", error: "Only tracked files can be discarded." },
      };
    }
    await git(repoEntry.repoPath, ["checkout", "--", filePath]);
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: discarded ${filePath}.` }],
      structuredContent: fresh,
    };
  }

  if (name === "stash_push") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) throw new Error(`Invalid repository: ${args?.repo}`);
    if (detectGitState(repoEntry.repoPath)) {
      return {
        isError: true,
        content: [{ type: "text", text: "Cannot stash during an active merge/rebase." }],
        structuredContent: { errorCode: "err_git_state", error: "Cannot stash during an active merge/rebase." },
      };
    }
    const message = typeof args?.message === "string" ? args.message.trim() : "";
    const stashArgs = ["stash", "push", "--include-untracked"];
    if (message) stashArgs.push("-m", message);
    await git(repoEntry.repoPath, stashArgs, { timeout: 15000 });
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: changes stashed.` }],
      structuredContent: fresh,
    };
  }

  if (name === "stash_pop") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) throw new Error(`Invalid repository: ${args?.repo}`);
    const ref = typeof args?.ref === "string" ? args.ref.trim() : "";
    if (!isValidStashRef(ref)) throw new Error(`Invalid stash ref: ${ref}`);
    try {
      await git(repoEntry.repoPath, ["stash", "pop", ref], { timeout: 15000 });
    } catch (err) {
      const msg = err?.stderr?.trim() || err?.stdout?.trim() || err?.message || "Stash pop failed";
      const fresh = await refreshSingleRepo(repoEntry, prefs);
      return {
        isError: true,
        content: [{ type: "text", text: msg }],
        structuredContent: { error: msg, ...fresh },
      };
    }
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: popped ${ref}.` }],
      structuredContent: fresh,
    };
  }

  if (name === "stash_drop") {
    const prefs = readPrefs();
    const repoEntry = resolveRepo(args?.repo, prefs);
    if (!repoEntry) throw new Error(`Invalid repository: ${args?.repo}`);
    const ref = typeof args?.ref === "string" ? args.ref.trim() : "";
    if (!isValidStashRef(ref)) throw new Error(`Invalid stash ref: ${ref}`);
    await git(repoEntry.repoPath, ["stash", "drop", ref], { timeout: 15000 });
    const fresh = await refreshSingleRepo(repoEntry, prefs);
    return {
      content: [{ type: "text", text: `${repoEntry.name}: dropped ${ref}.` }],
      structuredContent: fresh,
    };
  }

  if (name === "fetch_all_repos") {
    const prefs = readPrefs();
    const { repos: discovered } = discoverRepos(prefs);
    let fetchedCount = 0;
    let failedCount = 0;
    await mapWithConcurrency(discovered, 4, async (entry) => {
      try {
        await git(entry.repoPath, ["fetch", "--prune"], { timeout: 15000 });
        fetchedCount++;
      } catch {
        failedCount++;
      }
    });
    const snapshot = await collectReposSnapshot(prefs);
    return {
      content: [{ type: "text", text: `Fetched ${fetchedCount} repositories (${failedCount} failed).` }],
      structuredContent: {
        ...snapshot,
        prefs,
        pushJobs: serializePushJobs(),
        fetchedCount,
        failedCount,
        updatedAt: new Date().toISOString(),
      },
    };
  }

  if (name !== "open_projectpulse" && name !== "refresh_repos") {
    throw new Error(`Unknown tool: ${name}`);
  }

  const prefs = readPrefs();
  const { repos, activeDirs, usingAutoDirs } = await collectReposSnapshot(prefs);
  return {
    content: [
      {
        type: "text",
        text: `${repos.length} Git repositories checked.`,
      },
    ],
    structuredContent: {
      repos,
      prefs,
      activeDirs,
      usingAutoDirs,
      pushJobs: serializePushJobs(),
      updatedAt: new Date().toISOString(),
    },
  };
});

const transport = new StdioServerTransport();
await server.connect(transport);
