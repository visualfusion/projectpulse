<p align="left">
  <img src="assets/logo.svg" width="56" height="56" alt="ProjectPulse logo" />
</p>

# ProjectPulse

A local Git status and quick-action plugin for [Google Antigravity](https://antigravity.google). It runs in the side pane or as a full-page view in the sidebar, with UI localization in English, German, and Japanese.

![ProjectPulse showing pinned, active, and clean repositories alongside an expanded commit diff in Antigravity](assets/screenshot.png)

## Free native macOS app

Prefer a standalone desktop app outside Antigravity? **ProjectPulse for macOS** is completely free—built with native SwiftUI and Liquid Glass for macOS 26+.

It adds a menu bar status item, syntax-highlighted diffs with inline editing, a searchable commit history, visual image diffs, guided first-run folder discovery, Sparkle auto-updates, and full English, German, and Japanese localization.

**[Download ProjectPulse for macOS (Free)](https://www.visualfusion.de/en/projectpulse/)** · or install via Homebrew:

```bash
brew install --cask visualfusion/tap/projectpulse
```

![ProjectPulse native macOS app showing pinned repositories, diffs, stashes, and Liquid Glass toolbar](assets/app-screenshot.png)

## What it does

ProjectPulse scans one or more local folders for Git repositories and separates repos that need attention (uncommitted changes, unpushed commits, conflicts, or active rebase/merge states) from clean ones. A summary line and thin status bar under the header track open files, ahead/behind counts, feature branches, and stashes across all repositories at once.

In a narrow side pane it renders as a compact accordion. In a wider pane or the global sidebar view (720px and up) it switches to a split view with the repository list on the left and full details on the right.

### Everyday Git actions

ProjectPulse covers routine tasks so you do not have to switch to a terminal for small steps:

- Inspect staged, unstaged, and untracked files with `+`/`-` line counts, collapsible text diffs, and visual image diffs (side-by-side or before/after slider, plus Preview/Code toggle for SVGs).
- Click recent commits to read their message body, author, file stats, and diffs.
- Stage or unstage individual files or whole groups, then commit directly from the panel (pre-commit hooks run normally).
- Switch local branches or create a new one from the branch pill.
- Run `git fetch --prune` on one repository or across all repositories at once.
- Pull fast-forward changes (`git pull --ff-only`) when a branch is behind and the working tree is clean.
- Push local commits in the background with a 2-click confirmation and live output log. Because the push runs inside the MCP server process, long `pre-push` hooks keep running even if you close the side pane. If a push fails, you can send the error log straight to your active chat.
- Discard tracked unstaged changes (2-click confirmation) or stash, pop, and drop changes.
- View any changed file directly inside ProjectPulse with line numbers, word wrap, copy, a File/Diff toggle, and a Back button (with an optional jump to an Antigravity editor tab), attach a repo's status and diff to your next chat message, or open the repository on GitHub.

Background polling refreshes visible repositories every 8 seconds and only re-renders when something changed. You can toggle it in Settings.

## Safety and privacy

- Runs locally over stdio. No telemetry, no analytics, and no network traffic outside your own `git fetch`, `git pull`, and `git push` commands.
- Never runs `--force`, `--no-verify`, or `--tags`.
- Never deletes untracked files. Discard only reverts tracked files via `git checkout -- <file>`.

## Requirements

- [Google Antigravity](https://antigravity.google)
- Node.js 20+ on `PATH`
- `git` on `PATH`

## Install

`mcp/dist/server.mjs` and `mcp/dist/app.html` are pre-bundled in the repository, so you do not need to run `npm install`.

```bash
agy plugin install https://github.com/visualfusion/projectpulse
```

Or install from a local clone:

```bash
git clone https://github.com/visualfusion/projectpulse
agy plugin validate --strict ./projectpulse
agy plugin install ./projectpulse
```

## Usage

Open ProjectPulse from the side pane `+` menu, from the left sidebar, or by typing `/pulse` in chat.

Click the gear icon in the header to switch the language (`Auto`, `EN`, `DE`, `JA`), toggle live refresh, or configure your project folders.

### Folder discovery

If you leave the folder list empty in Settings, ProjectPulse checks `PROJECTPULSE_DIRS` (or legacy `PROJECT_PULSE_DIRS`, separated by `:` on macOS/Linux or `;` on Windows). If neither variable is set, it scans common folders in your home directory that contain Git repositories (`~/Projects`, `~/Projekte`, `~/Developer`, `~/Code`, `~/dev`, `~/src`, `~/workspace`, `~/repos`, `~/git`).

### Auto-open on new chats (optional)

An opt-in `SessionStart` hook lives in `hooks.json` with `"enabled": false`. Change it to `true` if you want Antigravity to open ProjectPulse automatically on the first turn of each new conversation.

## Shortcuts

Inside ProjectPulse:

- `/` opens the repository and branch search.
- `Esc` closes search, the branch menu, or settings.
- `Enter` submits the commit message or creates a new branch.

In Antigravity:

- `Cmd + Option + B` (macOS) / `Ctrl + Alt + B` (Windows/Linux) toggles the side pane.
- `Cmd + Shift + .` or `,` (macOS) / `Ctrl + Shift + .` or `,` (Windows/Linux) cycles side pane tabs.

## Development

```bash
cd mcp
npm ci
npm run build
```

Validate the plugin bundle before publishing:

```bash
agy plugin validate --strict .
```

The build writes both `mcp/dist/app.html` and `mcp/dist/server.mjs`.

## License

[MIT](LICENSE) © 2026 Christian Hamann
