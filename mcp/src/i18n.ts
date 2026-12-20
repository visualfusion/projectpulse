export type Lang = "en" | "de" | "ja";
export type LocaleSetting = "auto" | Lang;

export function resolveLang(setting: LocaleSetting, hostLocale?: string): Lang {
  if (setting === "en" || setting === "de" || setting === "ja") return setting;
  const raw = (hostLocale || navigator.language || "en").toLowerCase();
  if (raw.startsWith("de")) return "de";
  if (raw.startsWith("ja")) return "ja";
  return "en";
}

export interface Strings {
  loading: string;
  noDetails: string;
  loadingDetails: string;
  loadingCommitDiff: string;
  commitDiffFailed: string;
  commitNoChanges: string;
  allCleanSynced: string;
  cleanShort: string;
  live: string;
  pause: string;
  refreshAria: string;
  liveTipOn: (updated: string) => string;
  liveTipOff: (updated: string) => string;
  refreshTip: (updated: string) => string;
  liveAriaPause: string;
  liveAriaEnable: string;
  settingsAria: string;
  settingsTip: string;
  settingsTitle: string;
  languageLabel: string;
  liveRefreshLabel: string;
  langAuto: string;
  foldersLabel: string;
  foldersHintAuto: string;
  foldersHintCustom: string;
  foldersPlaceholder: string;
  saveBtn: string;
  autoBtn: string;
  settingsSaved: string;
  invalidDirsWarn: (dirs: string[]) => string;
  filterAll: string;
  filterActive: string;
  filterUnpushed: string;
  filterPinned: string;
  filterAllTip: string;
  filterActiveTip: string;
  filterUnpushedTip: string;
  filterPinnedTip: string;
  emptyNoRepos: string;
  emptyNoReposAction: string;
  emptyAllClean: string;
  emptyNoPinned: string;
  emptyNoUnpushed: string;
  groupPinned: string;
  groupActive: string;
  groupClean: string;
  cleanHideTip: string;
  cleanShowTip: string;
  conflictsGroup: string;
  stagedGroup: string;
  modifiedGroup: string;
  untrackedGroup: string;
  stashesGroup: string;
  recentCommits: string;
  noUncommitted: string;
  selectRepoPrompt: string;
  openFileTip: string;
  pinTip: string;
  unpinTip: string;
  conflictShort: string;
  newShort: string;
  binaryShort: string;
  aheadChip: (n: number) => string;
  behindChip: (n: number) => string;
  stashCount: (n: number) => string;
  fileCount: (n: number) => string;
  conflictCount: (n: number) => string;
  branchCount: (n: number) => string;
  stateCount: (n: number) => string;
  stateTip: (items: string) => string;
  featureBranchesTip: (items: string) => string;
  hiddenLines: (n: number) => string;
  hiddenFiles: (n: number) => string;
  healthDanger: (n: number) => string;
  healthDirty: (n: number) => string;
  healthSync: (n: number) => string;
  healthClean: (n: number) => string;
  pushBtn: (ahead: number) => string;
  pushConfirmBtn: (ahead: number) => string;
  pushRunningBtn: string;
  pushTip: string;
  pushGateTip: string;
  pushConfirmTip: string;
  pushRunningTip: (gate: boolean) => string;
  pushTitleRunning: (gate: boolean) => string;
  pushTitleSuccess: string;
  pushTitleFailed: (code: number | null) => string;
  pushBadgeRunning: string;
  pushBadgeFailed: string;
  pushStarting: (gate: boolean) => string;
  logShow: string;
  logHide: string;
  logShowTip: string;
  logHideTip: string;
  sendErrorToChat: string;
  sendErrorToChatTip: string;
  dismissTip: string;
  fetchBtn: string;
  fetchBusy: string;
  fetchTip: string;
  githubBtn: string;
  githubTip: string;
  contextBtn: string;
  contextTip: string;
  reviewBtn: string;
  reviewTip: string;
  commitBtn: string;
  commitTip: string;
  commitShowTip: string;
  commitHideTip: string;
  unknownAuthor: string;
  flashDetailsErr: string;
  flashPinErr: string;
  flashRemoteOk: string;
  flashFetchErr: string;
  flashGlobalUnavailable: string;
  flashContextOk: string;
  flashContextErr: string;
  flashReviewSent: string;
  flashCommitSent: string;
  flashChatErr: string;
  flashPushErr: string;
  flashPushSent: string;
  contextLabel: (name: string) => string;
  contextHeader: (name: string) => string;
  contextPath: string;
  contextBranch: string;
  contextSync: string;
  contextLastTag: string;
  contextState: string;
  contextChangedFiles: (n: number) => string;
  contextDiffExcerpt: string;
  contextTruncated: string;
  promptReview: (name: string, repoPath: string, branch: string) => string;
  promptCommit: (name: string, repoPath: string, branch: string) => string;
  promptPushError: (name: string, branch: string | undefined, code: number | null, logTail: string) => string;
  gitStateLabel: (state: "rebase" | "merge" | "cherry-pick" | "revert" | null) => string;
  errorByCode: (code: string | null | undefined, fallback: string) => string;
  pulsePushRunning: (gate: boolean, names: string) => string;
  pullBtn: (behind: number) => string;
  pullingBtn: string;
  pullTip: string;
  pullDirtyTip: string;
  flashPulledOk: string;
  fetchAllTip: string;
  fetchAllBusyTip: string;
  flashFetchAllOk: (ok: number, failed: number) => string;
  searchTip: string;
  searchPlaceholder: string;
  searchClearTip: string;
  emptyNoMatches: string;
  stageBtnTip: string;
  unstageBtnTip: string;
  stageAllBtn: string;
  unstageAllBtn: string;
  stageAllTip: string;
  unstageAllTip: string;
  commitPlaceholder: string;
  commitActionBtn: (stagedCount: number) => string;
  committingBtn: string;
  commitActionTip: string;
  commitNeedStagedTip: string;
  flashCommittedOk: string;
  branchSwitchTip: string;
  localBranchesLabel: string;
  newBranchPlaceholder: string;
  createBranchBtn: string;
  flashBranchSwitched: (branch: string) => string;
  discardTip: string;
  discardConfirmTip: string;
  flashDiscarded: string;
  stashBtn: string;
  stashTip: string;
  stashPopBtn: string;
  stashPopTip: string;
  stashDropTip: string;
  stashDropConfirmTip: string;
  flashStashed: string;
  flashStashPopped: string;
  flashStashDropped: string;
  imageShort: string;
  loadingImageDiff: string;
  imageDiffFailed: string;
  imageTooLarge: (mb: string) => string;
  imageBefore: string;
  imageAfter: string;
  imageAdded: string;
  imageDeleted: string;
  imageModeSide: string;
  imageModeSwipe: string;
  imageModePreview: string;
  imageModeCode: string;
  imageSliderAria: string;
  backBtn: string;
  backTip: string;
  loadingFile: string;
  fileLoadFailed: string;
  fileBinaryNote: string;
  fileTooLargeNote: (kb: string) => string;
  fileTruncatedNote: (shown: number, total: number) => string;
  fileLinesCount: (n: number) => string;
  wrapToggleTip: string;
  copyContentTip: string;
  copiedShort: string;
  openExternalTabTip: string;
  fileViewWhole: string;
  fileViewDiff: string;
}

const en: Strings = {
  loading: "Loading…",
  noDetails: "No details loaded.",
  loadingDetails: "Loading Git details…",
  loadingCommitDiff: "Loading commit diff…",
  commitDiffFailed: "Could not load commit diff.",
  commitNoChanges: "No file changes in this commit.",
  allCleanSynced: "✓ All clean & synced",
  cleanShort: "✓ Clean",
  live: "Live",
  pause: "Pause",
  refreshAria: "Refresh",
  liveTipOn: (u) => `Auto-refresh on (every 8s) — click to pause · ${u}`,
  liveTipOff: (u) => `Auto-refresh paused — click to enable · ${u}`,
  refreshTip: (u) => `Reload Git status for all repositories · ${u}`,
  liveAriaPause: "Pause auto-refresh",
  liveAriaEnable: "Enable auto-refresh",
  settingsAria: "Settings",
  settingsTip: "Language and project folders",
  settingsTitle: "Settings",
  languageLabel: "Language",
  liveRefreshLabel: "Live refresh",
  langAuto: "Auto",
  foldersLabel: "Project folders",
  foldersHintAuto: "Auto-detected from home directory. Add one path per line to override.",
  foldersHintCustom: "One folder path per line (~ is expanded).",
  foldersPlaceholder: "~/Projects\n~/Code",
  saveBtn: "Save",
  autoBtn: "Auto",
  settingsSaved: "Saved",
  invalidDirsWarn: (dirs) => `Not found: ${dirs.join(", ")}`,
  filterAll: "All",
  filterActive: "Active",
  filterUnpushed: "Unpushed",
  filterPinned: "Pinned",
  filterAllTip: "Show all local Git repositories",
  filterActiveTip: "Only repos with changes, conflicts, or unsynced commits",
  filterUnpushedTip: "Only repos ahead or behind remote (↑ / ↓)",
  filterPinnedTip: "Only pinned repositories",
  emptyNoRepos: "No Git repositories found.",
  emptyNoReposAction: "Configure folders",
  emptyAllClean: "All repositories are clean.",
  emptyNoPinned: "No repositories pinned yet.",
  emptyNoUnpushed: "No unpushed or behind branches.",
  groupPinned: "Pinned",
  groupActive: "Active",
  groupClean: "Clean",
  cleanHideTip: "Collapse clean repositories",
  cleanShowTip: "Show clean repositories",
  conflictsGroup: "Conflicts",
  stagedGroup: "Staged",
  modifiedGroup: "Modified",
  untrackedGroup: "Untracked",
  stashesGroup: "Stashes",
  recentCommits: "Recent Commits",
  noUncommitted: "No uncommitted changes.",
  selectRepoPrompt: "Select a repository on the left.",
  openFileTip: "View file",
  pinTip: "Pin repository to top",
  unpinTip: "Unpin repository",
  conflictShort: "confl.",
  newShort: "new",
  binaryShort: "bin",
  aheadChip: (n) => `↑${n} ahead`,
  behindChip: (n) => `↓${n} behind`,
  stashCount: (n) => `${n} ${n === 1 ? "stash" : "stashes"}`,
  fileCount: (n) => `${n} ${n === 1 ? "file" : "files"}`,
  conflictCount: (n) => `${n} ${n === 1 ? "conflict" : "conflicts"}`,
  branchCount: (n) => `${n} ${n === 1 ? "branch" : "branches"}`,
  stateCount: (n) => `${n}× state`,
  stateTip: (items) => `Active Git states: ${items}`,
  featureBranchesTip: (items) => `Feature branches: ${items}`,
  hiddenLines: (n) => `… ${n} more lines hidden`,
  hiddenFiles: (n) => `… ${n} more files hidden`,
  healthDanger: (n) => `${n} conflict/state`,
  healthDirty: (n) => `${n} modified`,
  healthSync: (n) => `${n} ahead/behind`,
  healthClean: (n) => `${n} clean`,
  pushBtn: (a) => `Push ↑${a}`,
  pushConfirmBtn: (a) => `Confirm push? (↑${a})`,
  pushRunningBtn: "Pushing…",
  pushTip: "Publish local commits with git push (no --force or --tags)",
  pushGateTip: "Push local commits (pre-push hook detected — runs in background)",
  pushConfirmTip: "Click again to run git push",
  pushRunningTip: (g) => (g ? "Pre-push hook running in background…" : "Push running in background…"),
  pushTitleRunning: (g) => (g ? "Push gate running…" : "Pushing…"),
  pushTitleSuccess: "Pushed successfully",
  pushTitleFailed: (c) => `Push failed${c !== null ? ` (exit ${c})` : ""}`,
  pushBadgeRunning: "Push…",
  pushBadgeFailed: "Push ✗",
  pushStarting: (g) => (g ? "Starting pre-push hook…" : "Running git push…"),
  logShow: "Log ▾",
  logHide: "Log ▴",
  logShowTip: "Show push log",
  logHideTip: "Hide push log",
  sendErrorToChat: "Send to chat",
  sendErrorToChatTip: "Send error log to chat for analysis",
  dismissTip: "Dismiss push banner",
  fetchBtn: "Fetch",
  fetchBusy: "Fetch…",
  fetchTip: "Check remote status (git fetch --prune, does not modify files)",
  githubBtn: "GitHub",
  githubTip: "Open repository on GitHub in browser",
  contextBtn: "Context",
  contextTip: "Attach status & diff to next chat message",
  reviewBtn: "Review",
  reviewTip: "Ask the agent to review uncommitted changes in chat",
  commitBtn: "Commit",
  commitTip: "Draft a Conventional Commit message in chat (no commit)",
  commitShowTip: "Show commit diff",
  commitHideTip: "Hide commit diff",
  unknownAuthor: "Unknown",
  flashDetailsErr: "Could not load details",
  flashPinErr: "Could not save pin",
  flashRemoteOk: "Remote checked",
  flashFetchErr: "Fetch failed",
  flashGlobalUnavailable: "Not available in global view",
  flashContextOk: "Context attached",
  flashContextErr: "Context unavailable",
  flashReviewSent: "Review started",
  flashCommitSent: "Request sent",
  flashChatErr: "Could not send message",
  flashPushErr: "Push failed",
  flashPushSent: "Error sent to chat",
  contextLabel: (n) => `Git: ${n}`,
  contextHeader: (n) => `# Git Status: ${n}`,
  contextPath: "Path",
  contextBranch: "Branch",
  contextSync: "Sync",
  contextLastTag: "Last tag",
  contextState: "State",
  contextChangedFiles: (n) => `## Changed files (${n})`,
  contextDiffExcerpt: "## Diff excerpt",
  contextTruncated: "… (truncated)",
  promptReview: (name, p, b) =>
    `Please review the current uncommitted changes in repository "${name}" (${p}, branch ${b}) for bugs, edge cases, and cleanliness.`,
  promptCommit: (name, p, b) =>
    `Please suggest a concise English Conventional Commit message for the current changes in repository "${name}" (${p}, branch ${b}), without committing.`,
  promptPushError: (name, branch, code, tail) =>
    `A \`git push\` failed in repository "${name}"${branch ? ` (branch \`${branch}\`)` : ""} with exit code ${code ?? "?"}. Please analyze the output and help fix it:\n\n\`\`\`text\n${tail}\n\`\`\``,
  gitStateLabel: (s) => {
    switch (s) {
      case "rebase": return "Rebase";
      case "merge": return "Merge";
      case "cherry-pick": return "Cherry-Pick";
      case "revert": return "Revert";
      default: return "";
    }
  },
  errorByCode: (code, fallback) => {
    switch (code) {
      case "err_git_state": return "Cannot run this action during an active merge/rebase.";
      case "err_no_upstream": return "No upstream branch configured.";
      case "err_behind": return "Branch is behind remote — pull or rebase first.";
      case "err_nothing_to_push": return "No local commits to push.";
      case "err_push_timeout": return "Push timed out after 15 minutes.";
      case "err_dirty_pull": return "Commit or stash local changes before pulling.";
      case "err_pull_failed": return fallback || "Fast-forward pull failed.";
      case "err_empty_commit_msg": return "Commit message cannot be empty.";
      case "err_nothing_staged": return "Stage at least one file before committing.";
      case "err_commit_failed": return fallback || "Commit failed.";
      case "err_invalid_branch": return "Invalid branch name.";
      case "err_untracked_discard": return "Only tracked files can be discarded.";
      default: return fallback;
    }
  },
  pulsePushRunning: (gate, names) => `${gate ? "Push gate running" : "Pushing"}: ${names}…`,
  pullBtn: (b) => `Pull ↓${b}`,
  pullingBtn: "Pulling…",
  pullTip: "Fast-forward pull (git pull --ff-only)",
  pullDirtyTip: "Commit or stash tracked changes before pulling",
  flashPulledOk: "Pulled (ff-only)",
  fetchAllTip: "Fetch all repositories (git fetch --prune)",
  fetchAllBusyTip: "Fetching all repositories…",
  flashFetchAllOk: (ok, failed) =>
    failed > 0 ? `Fetched ${ok} (${failed} failed)` : `Fetched ${ok} repos`,
  searchTip: "Search repositories (/)",
  searchPlaceholder: "Search repos or branches…",
  searchClearTip: "Clear and close search (Esc)",
  emptyNoMatches: "No matching repositories.",
  stageBtnTip: "Stage file",
  unstageBtnTip: "Unstage file",
  stageAllBtn: "Stage all",
  unstageAllBtn: "Unstage all",
  stageAllTip: "Stage all changes in this repository",
  unstageAllTip: "Unstage all staged changes",
  commitPlaceholder: "Commit message… (Enter to commit)",
  commitActionBtn: (n) => (n > 0 ? `Commit (${n})` : "Commit"),
  committingBtn: "Committing…",
  commitActionTip: "Commit staged changes (runs pre-commit hooks)",
  commitNeedStagedTip: "Stage at least one file first",
  flashCommittedOk: "Committed",
  branchSwitchTip: "Switch or create local branch",
  localBranchesLabel: "Local branches",
  newBranchPlaceholder: "New branch…",
  createBranchBtn: "Create",
  flashBranchSwitched: (b) => `Switched to ${b}`,
  discardTip: "Discard unstaged changes",
  discardConfirmTip: "Click again to discard changes in this file",
  flashDiscarded: "Changes discarded",
  stashBtn: "Stash",
  stashTip: "Stash all changes including untracked files",
  stashPopBtn: "Pop",
  stashPopTip: "Apply and remove this stash",
  stashDropTip: "Drop this stash",
  stashDropConfirmTip: "Click again to permanently drop this stash",
  flashStashed: "Changes stashed",
  flashStashPopped: "Stash applied",
  flashStashDropped: "Stash dropped",
  imageShort: "img",
  loadingImageDiff: "Loading image preview…",
  imageDiffFailed: "Could not load image preview.",
  imageTooLarge: (mb) => `Exceeds ${mb} preview limit`,
  imageBefore: "Before",
  imageAfter: "After",
  imageAdded: "Added",
  imageDeleted: "Deleted",
  imageModeSide: "Side by side",
  imageModeSwipe: "Slider",
  imageModePreview: "Preview",
  imageModeCode: "Code",
  imageSliderAria: "Compare before and after image",
  backBtn: "Back",
  backTip: "Back to repository (Esc)",
  loadingFile: "Loading file…",
  fileLoadFailed: "Could not load file.",
  fileBinaryNote: "Binary file — text preview unavailable.",
  fileTooLargeNote: (kb) => `File exceeds ${kb} preview limit.`,
  fileTruncatedNote: (shown, total) => `Showing first ${shown} of ${total} lines.`,
  fileLinesCount: (n) => `${n} ${n === 1 ? "line" : "lines"}`,
  wrapToggleTip: "Toggle word wrap",
  copyContentTip: "Copy file contents",
  copiedShort: "Copied",
  openExternalTabTip: "Open in Antigravity tab",
  fileViewWhole: "File",
  fileViewDiff: "Diff",
};

const de: Strings = {
  loading: "Wird geladen…",
  noDetails: "Keine Details geladen.",
  loadingDetails: "Lade Git-Details…",
  loadingCommitDiff: "Lade Commit-Diff…",
  commitDiffFailed: "Commit-Diff konnte nicht geladen werden.",
  commitNoChanges: "Keine Dateiänderungen in diesem Commit.",
  allCleanSynced: "✓ Alles sauber & synchron",
  cleanShort: "✓ Sauber",
  live: "Live",
  pause: "Pause",
  refreshAria: "Aktualisieren",
  liveTipOn: (u) => `Auto-Refresh aktiv (alle 8 Sek.) – klicken zum Pausieren · ${u}`,
  liveTipOff: (u) => `Auto-Refresh pausiert – klicken zum Aktivieren · ${u}`,
  refreshTip: (u) => `Git-Status aller Repositories neu laden · ${u}`,
  liveAriaPause: "Auto-Refresh pausieren",
  liveAriaEnable: "Auto-Refresh aktivieren",
  settingsAria: "Einstellungen",
  settingsTip: "Sprache und Projektordner",
  settingsTitle: "Einstellungen",
  languageLabel: "Sprache",
  liveRefreshLabel: "Live-Aktualisierung",
  langAuto: "Auto",
  foldersLabel: "Projektordner",
  foldersHintAuto: "Automatisch erkannt. Ein Pfad pro Zeile überschreibt die Auswahl.",
  foldersHintCustom: "Ein Ordnerpfad pro Zeile (~ wird aufgelöst).",
  foldersPlaceholder: "~/Projekte\n~/Code",
  saveBtn: "Speichern",
  autoBtn: "Auto",
  settingsSaved: "Gespeichert",
  invalidDirsWarn: (dirs) => `Nicht gefunden: ${dirs.join(", ")}`,
  filterAll: "Alle",
  filterActive: "Aktiv",
  filterUnpushed: "Ungepusht",
  filterPinned: "Gepinnt",
  filterAllTip: "Alle lokalen Git-Repositories anzeigen",
  filterActiveTip: "Nur Repos mit Änderungen, Konflikten oder ungesyncten Commits",
  filterUnpushedTip: "Nur Repos mit lokalen oder fehlenden Remote-Commits (↑ / ↓)",
  filterPinnedTip: "Nur angepinnte Repositories anzeigen",
  emptyNoRepos: "Keine Git-Repositories gefunden.",
  emptyNoReposAction: "Ordner konfigurieren",
  emptyAllClean: "Alle Repositories sind sauber.",
  emptyNoPinned: "Noch keine Repositories angepinnt.",
  emptyNoUnpushed: "Keine ungepushten oder veralteten Branches.",
  groupPinned: "Gepinnt",
  groupActive: "Aktiv",
  groupClean: "Sauber",
  cleanHideTip: "Saubere Repositories ausblenden",
  cleanShowTip: "Saubere Repositories anzeigen",
  conflictsGroup: "Konflikte",
  stagedGroup: "Staged",
  modifiedGroup: "Geändert",
  untrackedGroup: "Untracked",
  stashesGroup: "Stashes",
  recentCommits: "Letzte Commits",
  noUncommitted: "Keine uncommitteten Änderungen.",
  selectRepoPrompt: "Wähle links ein Repository aus.",
  openFileTip: "Datei anzeigen",
  pinTip: "Repository oben anpinnen",
  unpinTip: "Pin lösen",
  conflictShort: "Konfl.",
  newShort: "neu",
  binaryShort: "bin",
  aheadChip: (n) => `↑${n} voraus`,
  behindChip: (n) => `↓${n} zurück`,
  stashCount: (n) => `${n} ${n === 1 ? "Stash" : "Stashes"}`,
  fileCount: (n) => `${n} ${n === 1 ? "Datei" : "Dateien"}`,
  conflictCount: (n) => `${n} ${n === 1 ? "Konflikt" : "Konflikte"}`,
  branchCount: (n) => `${n} ${n === 1 ? "Branch" : "Branches"}`,
  stateCount: (n) => `${n}× Git-Status`,
  stateTip: (items) => `Aktive Zustände: ${items}`,
  featureBranchesTip: (items) => `Feature-Branches: ${items}`,
  hiddenLines: (n) => `… weitere ${n} Zeilen ausgeblendet`,
  hiddenFiles: (n) => `… weitere ${n} Dateien ausgeblendet`,
  healthDanger: (n) => `${n} Konflikt/Status`,
  healthDirty: (n) => `${n} geändert`,
  healthSync: (n) => `${n} ungepusht/zurück`,
  healthClean: (n) => `${n} sauber`,
  pushBtn: (a) => `Push ↑${a}`,
  pushConfirmBtn: (a) => `Wirklich pushen? (↑${a})`,
  pushRunningBtn: "Push läuft…",
  pushTip: "Lokale Commits mit git push veröffentlichen (ohne --force/--tags)",
  pushGateTip: "Lokale Commits pushen (Push-Gate aktiv – läuft im Hintergrund)",
  pushConfirmTip: "Nochmal klicken zum Ausführen von git push",
  pushRunningTip: (g) => (g ? "Push-Gate läuft im Hintergrund…" : "Push läuft im Hintergrund…"),
  pushTitleRunning: (g) => (g ? "Push-Gate läuft…" : "Push läuft…"),
  pushTitleSuccess: "Erfolgreich gepusht",
  pushTitleFailed: (c) => `Push fehlgeschlagen${c !== null ? ` (Exit ${c})` : ""}`,
  pushBadgeRunning: "Push…",
  pushBadgeFailed: "Push ✗",
  pushStarting: (g) => (g ? "Push-Gate wird gestartet…" : "git push läuft…"),
  logShow: "Log ▾",
  logHide: "Log ▴",
  logShowTip: "Push-Log anzeigen",
  logHideTip: "Push-Log ausblenden",
  sendErrorToChat: "Fehler an Chat",
  sendErrorToChatTip: "Fehler-Log zur Analyse an den Chat senden",
  dismissTip: "Push-Meldung schließen",
  fetchBtn: "Fetch",
  fetchBusy: "Fetch…",
  fetchTip: "Remote-Status prüfen (git fetch --prune, ändert keine Dateien)",
  githubBtn: "GitHub",
  githubTip: "Repository im Browser auf GitHub öffnen",
  contextBtn: "Kontext",
  contextTip: "Status & Diff als Kontext an die nächste Chat-Nachricht anhängen",
  reviewBtn: "Review",
  reviewTip: "Uncommittete Änderungen vom Agenten im Chat prüfen lassen",
  commitBtn: "Commit",
  commitTip: "Englische Commit-Nachricht im Chat vorschlagen lassen (ohne Commit)",
  commitShowTip: "Commit-Diff anzeigen",
  commitHideTip: "Commit-Diff ausblenden",
  unknownAuthor: "Unbekannt",
  flashDetailsErr: "Details konnten nicht geladen werden",
  flashPinErr: "Pin konnte nicht gespeichert werden",
  flashRemoteOk: "Remote geprüft",
  flashFetchErr: "Fetch fehlgeschlagen",
  flashGlobalUnavailable: "Im Global-View nicht verfügbar",
  flashContextOk: "Kontext angehängt",
  flashContextErr: "Kontext nicht verfügbar",
  flashReviewSent: "Review gestartet",
  flashCommitSent: "Anfrage gesendet",
  flashChatErr: "Chat-Nachricht fehlgeschlagen",
  flashPushErr: "Push fehlgeschlagen",
  flashPushSent: "Fehler an Chat gesendet",
  contextLabel: (n) => `Git: ${n}`,
  contextHeader: (n) => `# Git-Status: ${n}`,
  contextPath: "Pfad",
  contextBranch: "Branch",
  contextSync: "Sync",
  contextLastTag: "Letzter Tag",
  contextState: "Zustand",
  contextChangedFiles: (n) => `## Geänderte Dateien (${n})`,
  contextDiffExcerpt: "## Diff-Auszug",
  contextTruncated: "… (gekürzt)",
  promptReview: (name, p, b) =>
    `Bitte prüfe die aktuellen uncommitteten Änderungen im Repository "${name}" (${p}, Branch ${b}) auf Bugs, Randfälle und Sauberkeit.`,
  promptCommit: (name, p, b) =>
    `Bitte schlage eine prägnante englische Conventional-Commit-Nachricht für die aktuellen Änderungen im Repository "${name}" (${p}, Branch ${b}) vor (ohne zu committen).`,
  promptPushError: (name, branch, code, tail) =>
    `Beim \`git push\` im Repository "${name}"${branch ? ` (Branch \`${branch}\`)` : ""} ist ein Fehler aufgetreten (Exit ${code ?? "?"}). Bitte analysiere die Ausgabe und hilf mir beim Beheben:\n\n\`\`\`text\n${tail}\n\`\`\``,
  gitStateLabel: (s) => {
    switch (s) {
      case "rebase": return "Rebase";
      case "merge": return "Merge";
      case "cherry-pick": return "Cherry-Pick";
      case "revert": return "Revert";
      default: return "";
    }
  },
  errorByCode: (code, fallback) => {
    switch (code) {
      case "err_git_state": return "Während Merge/Rebase nicht möglich.";
      case "err_no_upstream": return "Kein Upstream-Branch konfiguriert.";
      case "err_behind": return "Branch liegt hinter origin zurück – erst pullen/rebasen.";
      case "err_nothing_to_push": return "Keine lokalen Commits zum Pushen vorhanden.";
      case "err_push_timeout": return "Push-Timeout (15 Min.) überschritten.";
      case "err_dirty_pull": return "Änderungen vor dem Pull erst committen oder stashen.";
      case "err_pull_failed": return fallback || "Fast-Forward-Pull fehlgeschlagen.";
      case "err_empty_commit_msg": return "Commit-Nachricht darf nicht leer sein.";
      case "err_nothing_staged": return "Erst mindestens eine Datei stagen.";
      case "err_commit_failed": return fallback || "Commit fehlgeschlagen.";
      case "err_invalid_branch": return "Ungültiger Branch-Name.";
      case "err_untracked_discard": return "Nur getrackte Dateien können verworfen werden.";
      default: return fallback;
    }
  },
  pulsePushRunning: (gate, names) => `${gate ? "Push-Gate läuft" : "Push läuft"}: ${names}…`,
  pullBtn: (b) => `Pull ↓${b}`,
  pullingBtn: "Pull läuft…",
  pullTip: "Fast-Forward-Pull ausführen (git pull --ff-only)",
  pullDirtyTip: "Lokale Änderungen erst committen oder stashen",
  flashPulledOk: "Gepullt (ff-only)",
  fetchAllTip: "Alle Repositories fetchen (git fetch --prune)",
  fetchAllBusyTip: "Alle Repositories werden gefetcht…",
  flashFetchAllOk: (ok, failed) =>
    failed > 0 ? `${ok} gefetcht (${failed} fehlgeschl.)` : `${ok} Repos gefetcht`,
  searchTip: "Repositories suchen (/)",
  searchPlaceholder: "Repo oder Branch suchen…",
  searchClearTip: "Suche leeren und schließen (Esc)",
  emptyNoMatches: "Keine passenden Repositories.",
  stageBtnTip: "Datei stagen",
  unstageBtnTip: "Datei aus Staging entfernen",
  stageAllBtn: "Alle stagen",
  unstageAllBtn: "Alle raus",
  stageAllTip: "Alle Änderungen in diesem Repository stagen",
  unstageAllTip: "Alle gestagten Änderungen zurücknehmen",
  commitPlaceholder: "Commit-Nachricht… (Enter)",
  commitActionBtn: (n) => (n > 0 ? `Commit (${n})` : "Commit"),
  committingBtn: "Committet…",
  commitActionTip: "Gestagte Änderungen committen (inkl. Hooks)",
  commitNeedStagedTip: "Erst mindestens eine Datei stagen",
  flashCommittedOk: "Committed",
  branchSwitchTip: "Lokalen Branch wechseln oder anlegen",
  localBranchesLabel: "Lokale Branches",
  newBranchPlaceholder: "Neuer Branch…",
  createBranchBtn: "Anlegen",
  flashBranchSwitched: (b) => `Branch: ${b}`,
  discardTip: "Ungestagte Änderungen verwerfen",
  discardConfirmTip: "Nochmal klicken zum Verwerfen dieser Datei",
  flashDiscarded: "Änderungen verworfen",
  stashBtn: "Stash",
  stashTip: "Alle Änderungen inkl. Untracked in einen Stash legen",
  stashPopBtn: "Pop",
  stashPopTip: "Stash anwenden und entfernen",
  stashDropTip: "Stash löschen",
  stashDropConfirmTip: "Nochmal klicken zum dauerhaften Löschen",
  flashStashed: "Änderungen gestasht",
  flashStashPopped: "Stash angewendet",
  flashStashDropped: "Stash gelöscht",
  imageShort: "Bild",
  loadingImageDiff: "Lade Bildvorschau…",
  imageDiffFailed: "Bildvorschau konnte nicht geladen werden.",
  imageTooLarge: (mb) => `Überschreitet ${mb} Vorschau-Limit`,
  imageBefore: "Vorher",
  imageAfter: "Nachher",
  imageAdded: "Neu",
  imageDeleted: "Gelöscht",
  imageModeSide: "Nebeneinander",
  imageModeSwipe: "Schieberegler",
  imageModePreview: "Vorschau",
  imageModeCode: "Code",
  imageSliderAria: "Vorher- und Nachher-Bild vergleichen",
  backBtn: "Zurück",
  backTip: "Zurück zum Repository (Esc)",
  loadingFile: "Lade Datei…",
  fileLoadFailed: "Datei konnte nicht geladen werden.",
  fileBinaryNote: "Binärdatei – keine Textvorschau verfügbar.",
  fileTooLargeNote: (kb) => `Datei überschreitet das Vorschau-Limit von ${kb}.`,
  fileTruncatedNote: (shown, total) => `Zeige erste ${shown} von ${total} Zeilen.`,
  fileLinesCount: (n) => `${n} ${n === 1 ? "Zeile" : "Zeilen"}`,
  wrapToggleTip: "Zeilenumbruch umschalten",
  copyContentTip: "Dateiinhalt kopieren",
  copiedShort: "Kopiert",
  openExternalTabTip: "In Antigravity-Tab öffnen",
  fileViewWhole: "Datei",
  fileViewDiff: "Diff",
};

const ja: Strings = {
  loading: "読み込み中…",
  noDetails: "詳細を読み込めていません。",
  loadingDetails: "Git詳細を読み込み中…",
  loadingCommitDiff: "コミット差分を読み込み中…",
  commitDiffFailed: "コミット差分を取得できませんでした。",
  commitNoChanges: "このコミットにファイル変更はありません。",
  allCleanSynced: "✓ すべてクリーン・同期済み",
  cleanShort: "✓ クリーン",
  live: "Live",
  pause: "停止",
  refreshAria: "更新",
  liveTipOn: (u) => `自動更新オン（8秒ごと）・クリックで一時停止 · ${u}`,
  liveTipOff: (u) => `自動更新を一時停止中・クリックで有効化 · ${u}`,
  refreshTip: (u) => `全リポジトリのGitステータスを再読み込み · ${u}`,
  liveAriaPause: "自動更新を一時停止",
  liveAriaEnable: "自動更新を有効化",
  settingsAria: "設定",
  settingsTip: "言語とプロジェクトフォルダー",
  settingsTitle: "設定",
  languageLabel: "言語",
  liveRefreshLabel: "自動更新",
  langAuto: "自動",
  foldersLabel: "プロジェクトフォルダー",
  foldersHintAuto: "ホームディレクトリから自動検出しています。上書きする場合は1行に1パス入力してください。",
  foldersHintCustom: "1行に1フォルダーのパスを入力（~は展開されます）。",
  foldersPlaceholder: "~/Projects\n~/Code",
  saveBtn: "保存",
  autoBtn: "自動",
  settingsSaved: "保存しました",
  invalidDirsWarn: (dirs) => `見つかりません：${dirs.join(", ")}`,
  filterAll: "すべて",
  filterActive: "変更あり",
  filterUnpushed: "未プッシュ",
  filterPinned: "ピン留め",
  filterAllTip: "ローカルのGitリポジトリをすべて表示",
  filterActiveTip: "変更・コンフリクト・未同期コミットのあるリポジトリのみ表示",
  filterUnpushedTip: "リモートより未プッシュ・未取得のコミットがあるリポジトリのみ表示（↑ / ↓）",
  filterPinnedTip: "ピン留めしたリポジトリのみ表示",
  emptyNoRepos: "Gitリポジトリが見つかりません。",
  emptyNoReposAction: "フォルダーを設定",
  emptyAllClean: "すべてのリポジトリがクリーンです。",
  emptyNoPinned: "ピン留めされたリポジトリはありません。",
  emptyNoUnpushed: "未プッシュまたは未取得のブランチはありません。",
  groupPinned: "ピン留め",
  groupActive: "アクティブ",
  groupClean: "クリーン",
  cleanHideTip: "クリーンなリポジトリを折りたたむ",
  cleanShowTip: "クリーンなリポジトリを表示",
  conflictsGroup: "コンフリクト",
  stagedGroup: "ステージ済み",
  modifiedGroup: "変更あり",
  untrackedGroup: "未追跡",
  stashesGroup: "スタッシュ",
  recentCommits: "最近のコミット",
  noUncommitted: "未コミットの変更はありません。",
  selectRepoPrompt: "左側からリポジトリを選択してください。",
  openFileTip: "ファイルを表示",
  pinTip: "先頭にピン留め",
  unpinTip: "ピン留めを解除",
  conflictShort: "競合",
  newShort: "新規",
  binaryShort: "bin",
  aheadChip: (n) => `未プッシュ ↑${n}`,
  behindChip: (n) => `未取得 ↓${n}`,
  stashCount: (n) => `スタッシュ${n}件`,
  fileCount: (n) => `${n}ファイル`,
  conflictCount: (n) => `競合${n}件`,
  branchCount: (n) => `${n}ブランチ`,
  stateCount: (n) => `進行中${n}件`,
  stateTip: (items) => `進行中のGit操作：${items}`,
  featureBranchesTip: (items) => `作業ブランチ：${items}`,
  hiddenLines: (n) => `…ほか${n}行を省略`,
  hiddenFiles: (n) => `…ほか${n}件のファイルを省略`,
  healthDanger: (n) => `競合・進行中${n}件`,
  healthDirty: (n) => `変更${n}件`,
  healthSync: (n) => `未同期${n}件`,
  healthClean: (n) => `クリーン${n}件`,
  pushBtn: (a) => `プッシュ ↑${a}`,
  pushConfirmBtn: (a) => `プッシュしますか？（↑${a}）`,
  pushRunningBtn: "プッシュ中…",
  pushTip: "git pushでローカルのコミットを公開（--force / --tagsなし）",
  pushGateTip: "ローカルのコミットをプッシュ（pre-pushフックあり・バックグラウンド実行）",
  pushConfirmTip: "もう一度クリックするとgit pushを実行します",
  pushRunningTip: (g) => (g ? "pre-pushフックをバックグラウンドで実行中…" : "プッシュをバックグラウンドで実行中…"),
  pushTitleRunning: (g) => (g ? "プッシュゲート実行中…" : "プッシュ中…"),
  pushTitleSuccess: "プッシュ完了",
  pushTitleFailed: (c) => `プッシュ失敗${c !== null ? `（終了コード：${c}）` : ""}`,
  pushBadgeRunning: "プッシュ中…",
  pushBadgeFailed: "プッシュ ✗",
  pushStarting: (g) => (g ? "pre-pushフックを開始しています…" : "git pushを実行中…"),
  logShow: "ログ ▾",
  logHide: "ログ ▴",
  logShowTip: "プッシュログを表示",
  logHideTip: "プッシュログを隠す",
  sendErrorToChat: "チャットへ送る",
  sendErrorToChatTip: "エラーログをチャットに送って解析する",
  dismissTip: "通知を閉じる",
  fetchBtn: "フェッチ",
  fetchBusy: "フェッチ中…",
  fetchTip: "リモート状態を確認（git fetch --prune、作業ファイルは変更しません）",
  githubBtn: "GitHub",
  githubTip: "ブラウザーでGitHubリポジトリを開く",
  contextBtn: "コンテキスト",
  contextTip: "ステータスと差分を次のチャットメッセージに添付",
  reviewBtn: "レビュー",
  reviewTip: "未コミットの変更をチャットでレビューしてもらう",
  commitBtn: "コミット案",
  commitTip: "チャットでConventional Commitメッセージ案を作成（コミットはしません）",
  commitShowTip: "コミット差分を表示",
  commitHideTip: "コミット差分を隠す",
  unknownAuthor: "不明",
  flashDetailsErr: "詳細を取得できませんでした",
  flashPinErr: "ピンを保存できませんでした",
  flashRemoteOk: "リモートを確認しました",
  flashFetchErr: "フェッチに失敗しました",
  flashGlobalUnavailable: "グローバルビューでは利用できません",
  flashContextOk: "コンテキストを添付しました",
  flashContextErr: "コンテキストは利用できません",
  flashReviewSent: "レビューを開始しました",
  flashCommitSent: "リクエストを送信しました",
  flashChatErr: "メッセージを送信できませんでした",
  flashPushErr: "プッシュに失敗しました",
  flashPushSent: "エラーをチャットに送信しました",
  contextLabel: (n) => `Git: ${n}`,
  contextHeader: (n) => `# Gitステータス：${n}`,
  contextPath: "パス",
  contextBranch: "ブランチ",
  contextSync: "同期",
  contextLastTag: "最新タグ",
  contextState: "状態",
  contextChangedFiles: (n) => `## 変更ファイル（${n}）`,
  contextDiffExcerpt: "## 差分の抜粋",
  contextTruncated: "…（省略）",
  promptReview: (name, p, b) =>
    `リポジトリ「${name}」（${p}、ブランチ「${b}」）の未コミットの変更について、バグやエッジケース、コードの整潔さをレビューしてください。`,
  promptCommit: (name, p, b) =>
    `リポジトリ「${name}」（${p}、ブランチ「${b}」）の現在の変更に対して、簡潔な英語のConventional Commitメッセージを提案してください（コミットは実行しないでください）。`,
  promptPushError: (name, branch, code, tail) =>
    `リポジトリ「${name}」${branch ? `（ブランチ\`${branch}\`）` : ""}で\`git push\`が失敗しました（終了コード：${code ?? "?"}）。以下の出力を解析して修正を手伝ってください。\n\n\`\`\`text\n${tail}\n\`\`\``,
  gitStateLabel: (s) => {
    switch (s) {
      case "rebase": return "リベース";
      case "merge": return "マージ";
      case "cherry-pick": return "チェリーピック";
      case "revert": return "リバート";
      default: return "";
    }
  },
  errorByCode: (code, fallback) => {
    switch (code) {
      case "err_git_state": return "マージまたはリベース進行中は実行できません。";
      case "err_no_upstream": return "上流ブランチが設定されていません。";
      case "err_behind": return "ブランチがリモートより遅れています。先にプルまたはリベースしてください。";
      case "err_nothing_to_push": return "プッシュするローカルコミットがありません。";
      case "err_push_timeout": return "プッシュが15分でタイムアウトしました。";
      case "err_dirty_pull": return "プルする前にローカルの変更をコミットまたはスタッシュしてください。";
      case "err_pull_failed": return fallback || "Fast-Forwardプルに失敗しました。";
      case "err_empty_commit_msg": return "コミットメッセージを入力してください。";
      case "err_nothing_staged": return "先にファイルを1つ以上ステージしてください。";
      case "err_commit_failed": return fallback || "コミットに失敗しました。";
      case "err_invalid_branch": return "無効なブランチ名です。";
      case "err_untracked_discard": return "追跡済みのファイルのみ破棄できます。";
      default: return fallback;
    }
  },
  pulsePushRunning: (gate, names) => `${gate ? "プッシュゲート実行中" : "プッシュ中"}：${names}…`,
  pullBtn: (b) => `プル ↓${b}`,
  pullingBtn: "プル中…",
  pullTip: "Fast-Forwardプルを実行（git pull --ff-only）",
  pullDirtyTip: "先に変更をコミットまたはスタッシュしてください",
  flashPulledOk: "プル完了（ff-only）",
  fetchAllTip: "全リポジトリをフェッチ（git fetch --prune）",
  fetchAllBusyTip: "全リポジトリをフェッチ中…",
  flashFetchAllOk: (ok, failed) =>
    failed > 0 ? `${ok}件フェッチ完了（${failed}件失敗）` : `${ok}件のリポジトリをフェッチしました`,
  searchTip: "リポジトリを検索（/）",
  searchPlaceholder: "リポジトリ・ブランチを検索…",
  searchClearTip: "検索をクリアして閉じる（Esc）",
  emptyNoMatches: "一致するリポジトリがありません。",
  stageBtnTip: "ステージする",
  unstageBtnTip: "ステージ解除",
  stageAllBtn: "すべて追加",
  unstageAllBtn: "すべて解除",
  stageAllTip: "このリポジトリの変更をすべてステージ",
  unstageAllTip: "ステージ済みの変更をすべて解除",
  commitPlaceholder: "コミットメッセージ…（Enter）",
  commitActionBtn: (n) => (n > 0 ? `コミット（${n}）` : "コミット"),
  committingBtn: "コミット中…",
  commitActionTip: "ステージ済みの変更をコミット（フック実行あり）",
  commitNeedStagedTip: "先にファイルを1つ以上ステージしてください",
  flashCommittedOk: "コミットしました",
  branchSwitchTip: "ローカルブランチの切り替え・作成",
  localBranchesLabel: "ローカルブランチ",
  newBranchPlaceholder: "新規ブランチ…",
  createBranchBtn: "作成",
  flashBranchSwitched: (b) => `切り替え：${b}`,
  discardTip: "未ステージの変更を破棄",
  discardConfirmTip: "もう一度クリックしてこのファイルの変更を破棄",
  flashDiscarded: "変更を破棄しました",
  stashBtn: "スタッシュ",
  stashTip: "未追跡ファイルを含むすべての変更をスタッシュ",
  stashPopBtn: "適用",
  stashPopTip: "スタッシュを適用して削除",
  stashDropTip: "このスタッシュを削除",
  stashDropConfirmTip: "もう一度クリックしてこのスタッシュを完全に削除",
  flashStashed: "変更をスタッシュしました",
  flashStashPopped: "スタッシュを適用しました",
  flashStashDropped: "スタッシュを削除しました",
  imageShort: "画像",
  loadingImageDiff: "画像プレビューを読み込み中…",
  imageDiffFailed: "画像プレビューを読み込めませんでした。",
  imageTooLarge: (mb) => `プレビュー上限（${mb}）を超えています`,
  imageBefore: "変更前",
  imageAfter: "変更後",
  imageAdded: "追加",
  imageDeleted: "削除",
  imageModeSide: "並べて比較",
  imageModeSwipe: "スライダー",
  imageModePreview: "プレビュー",
  imageModeCode: "コード",
  imageSliderAria: "変更前と変更後の画像を比較",
  backBtn: "戻る",
  backTip: "リポジトリに戻る（Esc）",
  loadingFile: "ファイルを読み込み中…",
  fileLoadFailed: "ファイルを読み込めませんでした。",
  fileBinaryNote: "バイナリファイルのため、テキストプレビューは利用できません。",
  fileTooLargeNote: (kb) => `ファイルサイズがプレビュー上限（${kb}）を超えています。`,
  fileTruncatedNote: (shown, total) => `全${total}行中、先頭${shown}行を表示しています。`,
  fileLinesCount: (n) => `${n}行`,
  wrapToggleTip: "折り返しを切り替え",
  copyContentTip: "ファイル内容をコピー",
  copiedShort: "コピー済み",
  openExternalTabTip: "Antigravityタブで開く",
  fileViewWhole: "ファイル",
  fileViewDiff: "差分",
};

export const translations: Record<Lang, Strings> = { en, de, ja };

export function formatRelativeTime(unixSec: number | null, lang: Lang): string {
  if (!unixSec || !Number.isFinite(unixSec)) return "";
  const diffSec = Math.max(0, Math.floor(Date.now() / 1000 - unixSec));
  if (lang === "de") {
    if (diffSec < 60) return "gerade eben";
    const m = Math.floor(diffSec / 60);
    if (m < 60) return `vor ${m} Min.`;
    const h = Math.floor(m / 60);
    if (h < 24) return `vor ${h} Std.`;
    const d = Math.floor(h / 24);
    if (d < 30) return `vor ${d} T.`;
    const mo = Math.floor(d / 30);
    if (mo < 12) return `vor ${mo} Mon.`;
    return `vor ${Math.floor(d / 365)} J.`;
  }
  if (lang === "ja") {
    if (diffSec < 60) return "たった今";
    const m = Math.floor(diffSec / 60);
    if (m < 60) return `${m}分前`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}時間前`;
    const d = Math.floor(h / 24);
    if (d < 30) return `${d}日前`;
    const mo = Math.floor(d / 30);
    if (mo < 12) return `${mo}か月前`;
    return `${Math.floor(d / 365)}年前`;
  }
  if (diffSec < 60) return "just now";
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

export function formatUpdatedLabel(lastUpdatedAt: number | null, lang: Lang): string {
  if (!lastUpdatedAt) return translations[lang].loading;
  const diffSec = Math.max(0, Math.floor((Date.now() - lastUpdatedAt) / 1000));
  if (lang === "de") {
    if (diffSec < 60) return "Aktualisiert gerade eben";
    const m = Math.floor(diffSec / 60);
    if (m < 60) return `Aktualisiert vor ${m} Min.`;
    const d = new Date(lastUpdatedAt);
    return `Aktualisiert ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  if (lang === "ja") {
    if (diffSec < 60) return "更新：たった今";
    const m = Math.floor(diffSec / 60);
    if (m < 60) return `更新：${m}分前`;
    const d = new Date(lastUpdatedAt);
    return `更新：${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  if (diffSec < 60) return "Updated just now";
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `Updated ${m}m ago`;
  const d = new Date(lastUpdatedAt);
  return `Updated ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
