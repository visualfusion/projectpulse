# Changelog

All notable changes to ProjectPulse will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.0] - 2026-12-20

### Added
- Added glossary and Japanese typography guard tests to CI (`mcp/test/i18n.test.mjs`).
- Featured the free native macOS app in `README.md` with screenshot, landing page link, and Homebrew install command.

### Changed
- Renamed branding, plugin ID, MCP tool, and repository from Project Pulse (`project-pulse`, `open_project_pulse`, `PROJECT_PULSE_DIRS`) to ProjectPulse (`projectpulse`, `open_projectpulse`, `PROJECTPULSE_DIRS`, with legacy fallback for `PROJECT_PULSE_DIRS` and previous `prefs.json`).
- Aligned status colors (clean teal, dirty amber, sync blue, danger red) with the native ProjectPulse macOS app across light and dark themes.
- Made filter pills stay on a single line in narrow sidebars by hiding numeric counts via CSS container queries.
- Removed the Live toggle button from the header and moved live auto-refresh into Settings (enabled by default).

### Fixed
- Aligned Japanese translations and typography with the ProjectPulse macOS app glossary.

## [1.2.1] - 2026-12-19

### Fixed
- Hardened file path validation with realpath checks to block symlink escapes outside the repository and reject `"."` paths.
- Read staged files in the in-plugin file viewer from the Git index (`:<path>`) so the File tab stays consistent with the staged Diff tab even when the working tree has additional edits.
- Prevented repeated reveal animations and preserved text selection inside the narrow file viewer during background auto-refresh.
- Bounded repository snapshot concurrency (`6` concurrent repos) and capped the in-memory image diff cache at `16` entries (LRU).

### Changed
- Added strict TypeScript typechecking (`tsc --noEmit`) to local scripts and GitHub Actions CI.

## [1.2.0] - 2026-12-19

### Added
- In-plugin file viewer (`read_file_content` app-only tool) with a frosted sticky header, Back button (`Esc`), scroll restoration, line numbers, word-wrap toggle, copy button, and image/binary handling so inspecting files never loses your place in ProjectPulse.
- File / Diff segmented toggle inside the viewer header to switch between the full file and its full-height text or visual image diff.
- Optional secondary button in the viewer header to still open the file in a separate Antigravity tab when needed.

## [1.1.0] - 2026-12-19

### Added
- Visual image diffs for staged, unstaged, untracked, deleted, and commit changes (`png`, `jpg`, `webp`, `gif`, `svg`, `ico`, `avif`, `bmp`; up to 2 MB per image, loaded lazily on expand via the app-only `image_diff` tool).
- Side-by-side and before/after swipe-slider comparison modes with checkerboard transparency backdrop, image dimensions, and file size deltas.
- Preview/Code toggle for SVG files to switch between visual comparison and XML text diff.

### Fixed
- Made light-mode canvas and card surfaces fully opaque using `--color-background-primary` and `--color-text-primary`, and added a frosted-glass sticky header (`backdrop-filter: blur(14px)`) so scrolled content stays readable.
- Updated transitive `cross-spawn` to `7.1.2` to fix a critical Windows command-injection advisory and approved `esbuild` install scripts via `allowScripts`.

## [1.0.1] - 2026-12-19

### Fixed
- Softened light mode surfaces by deriving canvas and card backgrounds from the active host theme (`--color-background-primary` and `--color-background-tertiary` via `color-mix()`), adding subtle card shadows and calmer light-mode status dots and health-bar colors while keeping dark mode and custom themes intact.

### Changed
- Updated `@modelcontextprotocol/ext-apps` to `2.1.0`, `esbuild` to `0.28.2`, and GitHub Actions (`actions/checkout`, `actions/setup-node`) to `v7`.
- Added screenshot preview (`assets/screenshot.png`) to the README.

## [1.0.0] - 2026-12-19

### Added
- Live Git status dashboard for Google Antigravity (side pane accordion and wide master-detail split view).
- Grouping into Pinned, Active, and collapsible Clean repositories with a two-line row layout and hover pin control.
- Header summary line and proportional 2.5px health bar across all discovered repositories.
- Filters (`All`, `Active`, `Unpushed`, `Pinned`) and expandable quick search (`/` shortcut, `Esc` to close).
- Collapsible file diffs grouped by Conflicts, Staged, Modified, and Untracked with `+`/`-` line stats.
- Clickable recent commits showing message body, author, file stats, and `-U2` diffs.
- Daily Git actions: per-file and group staging/unstaging, compact commit bar, branch switcher and branch creation, tracked-file discard (2-click confirmation), and stash push/pop/drop.
- Safe sync: `git fetch --prune` (single repo or up to 4 concurrent), `git pull --ff-only`, and background async `git push` respecting `pre-push` hooks with live log output and one-click error handoff to chat.
- Antigravity integration: open files in the side pane, attach repo status/diff as chat context, trigger review/commit prompts, and open remotes on GitHub.
- Flicker-free 8-second auto-refresh with change highlighting, scroll preservation, and a persistent Live/Pause toggle.
- Subtle heartbeat, live-change, health bar, push shimmer, and reveal animations honoring `prefers-reduced-motion`.
- Multi-directory discovery (`PROJECT_PULSE_DIRS`, auto-detection, and configurable folders in Settings) with `~` expansion.
- Localization in English, German, and Japanese (`Auto`, `EN`, `DE`, `JA`).
- Pre-bundled zero-install distribution (`mcp/dist/app.html` and `mcp/dist/server.mjs`), `/pulse` slash skill, and opt-in cross-platform `SessionStart` hook (`"enabled": false` by default).
