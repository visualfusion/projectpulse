import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "dist");
fs.mkdirSync(outDir, { recursive: true });

// 1. Bundle MCP App UI (single-file HTML)
const builtApp = await esbuild.build({
  entryPoints: [path.join(__dirname, "src", "app.ts")],
  bundle: true,
  minify: true,
  charset: "utf8",
  write: false,
  format: "iife",
  target: ["es2022"],
});

const js = builtApp.outputFiles[0].text;

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ProjectPulse</title>
  <style>
    :root {
      color-scheme: light dark;
      --pp-bg: color-mix(in srgb, var(--color-background-primary, #ffffff) 93.5%, var(--color-text-primary, #18181b));
      --pp-bg-sub: color-mix(in srgb, var(--color-background-primary, #ffffff) 98%, var(--color-text-primary, #18181b));
      --pp-bg-hover: var(--color-background-tertiary, #f0f0f0);
      --pp-fg: var(--color-text-primary, #18181b);
      --pp-fg-muted: var(--color-text-secondary, #64748b);
      --pp-fg-soft: var(--color-text-tertiary, #71717a);
      --pp-border: var(--color-border-primary, #e4e4e7);
      --pp-border-soft: var(--color-border-secondary, rgba(15, 23, 42, 0.08));
      --pp-card-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      --pp-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif);
      --pp-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, monospace;
      --pp-ok-fg: #0d9488;
      --pp-ok-bg: rgba(13, 148, 136, 0.14);
      --pp-warn-fg: #a16207;
      --pp-warn-bg: rgba(245, 176, 20, 0.18);
      --pp-err-fg: #dc2626;
      --pp-err-bg: rgba(220, 38, 38, 0.12);
      --pp-info-fg: #0379b8;
      --pp-info-bg: rgba(3, 121, 184, 0.12);
      --pp-diff-add-bg: rgba(13, 148, 136, 0.11);
      --pp-diff-del-bg: rgba(220, 38, 38, 0.11);
      --pp-diff-hunk-bg: rgba(3, 121, 184, 0.08);
    }

    :root[data-theme="dark"] {
      --pp-bg: var(--color-background-primary, #141416);
      --pp-bg-sub: var(--color-background-secondary, #1c1c1f);
      --pp-bg-hover: var(--color-background-tertiary, rgba(255, 255, 255, 0.06));
      --pp-fg: var(--color-text-primary, #f4f4f5);
      --pp-fg-muted: var(--color-text-secondary, #a1a1aa);
      --pp-fg-soft: var(--color-text-tertiary, #71717a);
      --pp-border: var(--color-border-primary, rgba(255, 255, 255, 0.11));
      --pp-border-soft: var(--color-border-secondary, rgba(255, 255, 255, 0.07));
      --pp-card-shadow: none;
      --pp-ok-fg: #2dd4bf;
      --pp-ok-bg: rgba(45, 212, 191, 0.14);
      --pp-warn-fg: #fbbf24;
      --pp-warn-bg: rgba(251, 191, 36, 0.16);
      --pp-err-fg: #f87171;
      --pp-err-bg: rgba(248, 113, 113, 0.14);
      --pp-info-fg: #38bdf8;
      --pp-info-bg: rgba(56, 189, 248, 0.16);
      --pp-diff-add-bg: rgba(45, 212, 191, 0.12);
      --pp-diff-del-bg: rgba(248, 113, 113, 0.12);
      --pp-diff-hunk-bg: rgba(56, 189, 248, 0.1);
    }

    * { box-sizing: border-box; }

    html, body {
      margin: 0;
      padding: 0;
      height: 100%;
      background: var(--pp-bg);
      color: var(--pp-fg);
      font-family: var(--pp-font);
      font-size: 13px;
      line-height: 1.4;
      -webkit-font-smoothing: antialiased;
    }

    button {
      font: inherit;
      color: inherit;
      background: transparent;
      border: 0;
      padding: 0;
      cursor: pointer;
    }

    button:disabled { opacity: 0.55; cursor: default; }

    svg { width: 14px; height: 14px; flex: 0 0 auto; }

    .shell { min-height: 100vh; }

    .sidebar { display: flex; flex-direction: column; min-width: 0; }

    .sidebar-head {
      position: sticky;
      top: 0;
      z-index: 10;
      padding: 12px 14px 0;
      background: color-mix(in srgb, var(--pp-bg) 82%, transparent);
      backdrop-filter: blur(14px) saturate(140%);
      -webkit-backdrop-filter: blur(14px) saturate(140%);
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .title-block { min-width: 0; flex: 1 1 auto; }

    .title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    h1 { margin: 0; font-size: 15px; font-weight: 650; letter-spacing: -0.01em; }

    .brand-title {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    .brand-pulse {
      width: 22px;
      height: 14px;
      flex: 0 0 auto;
    }

    .brand-pulse .bp-track {
      stroke: var(--pp-fg-soft);
      stroke-width: 1.35;
      opacity: 0.35;
    }

    .brand-pulse .bp-beam {
      stroke: #0d9488;
      stroke-width: 1.8;
      stroke-dasharray: 12 42;
      stroke-dashoffset: 12;
      opacity: 0;
    }

    :root[data-theme="dark"] .brand-pulse .bp-beam {
      stroke: #2dd4bf;
    }

    .brand-pulse.is-beating .bp-beam {
      opacity: 1;
      animation: pulseSweep 0.85s cubic-bezier(0.32, 0.04, 0.25, 1) forwards;
    }

    .brand-pulse.is-pushing .bp-beam {
      stroke: var(--pp-info-fg);
      opacity: 1;
      animation: pulseSweep 1.3s linear infinite;
    }

    .brand-pulse.is-paused {
      opacity: 0.45;
    }

    @keyframes pulseSweep {
      0% { stroke-dashoffset: 12; opacity: 0.2; }
      18% { opacity: 1; }
      82% { opacity: 1; }
      100% { stroke-dashoffset: -42; opacity: 0; }
    }

    .pulse-line {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      font-size: 11px;
      line-height: 1.35;
      color: var(--pp-fg-muted);
      font-variant-numeric: tabular-nums;
      margin-top: 2px;
      min-width: 0;
    }

    .pulse-running {
      color: var(--pp-info-fg);
      font-weight: 500;
      flex-wrap: nowrap;
      white-space: nowrap;
      overflow: hidden;
    }

    .pulse-running > span:last-child { overflow: hidden; text-overflow: ellipsis; }

    .pulse-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--pp-info-fg);
      flex: 0 0 auto;
      animation: livePulse 1.4s ease-in-out infinite;
    }

    .ps-ok { color: var(--pp-ok-fg); font-weight: 500; }
    .ps-warn { color: var(--pp-warn-fg); font-weight: 500; }
    .ps-info { color: var(--pp-info-fg); font-weight: 500; }
    .ps-err { color: var(--pp-err-fg); font-weight: 600; }
    .ps-muted { color: var(--pp-fg-soft); }
    .ps-sep { color: var(--pp-fg-soft); opacity: 0.7; }

    .ps-branch {
      color: var(--pp-fg-muted);
      text-decoration: underline dotted transparent;
      text-underline-offset: 2px;
      transition: text-decoration-color 0.12s ease, color 0.12s ease;
    }

    .ps-branch:hover { color: var(--pp-fg); text-decoration-color: var(--pp-fg-soft); }

    .health-bar {
      margin: 1px -14px 0;
      height: 2.5px;
      display: flex;
      gap: 0;
      background: var(--pp-border-soft);
      overflow: hidden;
    }

    .hb-seg {
      min-width: 0;
      transition: flex-grow 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .hb-danger { background: #dc2626; }
    .hb-dirty { background: #f5b014; }
    .hb-sync { background: #0379b8; }
    .hb-clean { background: #0d9488; opacity: 0.82; }

    :root[data-theme="dark"] .hb-danger { background: #f87171; }
    :root[data-theme="dark"] .hb-dirty { background: #fbbf24; }
    :root[data-theme="dark"] .hb-sync { background: #38bdf8; }
    :root[data-theme="dark"] .hb-clean { background: #2dd4bf; opacity: 0.82; }

    .icon-btn {
      width: 26px;
      height: 26px;
      border-radius: 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--pp-fg-muted);
      transition: background 0.12s ease, color 0.12s ease;
    }

    .icon-btn:hover, .icon-btn.is-active-icon {
      background: var(--pp-bg-hover);
      color: var(--pp-fg);
    }

    .refresh-btn.is-spinning svg { animation: spin 0.8s linear infinite; }
    .icon-btn.is-busy-pulse { animation: livePulse 1.1s ease-in-out infinite; }

    .search-row {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .search-input {
      flex: 1 1 auto;
      min-width: 0;
      padding: 5px 8px;
      border-radius: 7px;
      border: 1px solid var(--pp-border);
      background: var(--pp-bg-sub);
      color: var(--pp-fg);
      font: inherit;
      font-size: 12px;
    }

    .search-input:focus { outline: none; border-color: var(--pp-info-fg); }
    .search-clear-btn { width: 24px; height: 24px; flex: 0 0 auto; }

    .head-actions { display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto; }

    .live-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 500;
      padding: 3px 8px;
      border-radius: 999px;
      border: 1px solid var(--pp-border);
      background: var(--pp-bg-sub);
      color: var(--pp-fg-muted);
      box-shadow: var(--pp-card-shadow);
      transition: background 0.12s ease, color 0.12s ease;
    }

    .live-btn:hover { background: var(--pp-bg-hover); color: var(--pp-fg); }

    .live-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--pp-fg-soft);
      flex: 0 0 auto;
    }

    .live-btn.is-on { color: var(--pp-fg); }
    .live-btn.is-on .live-dot { background: #0d9488; animation: livePulse 2.4s ease-in-out infinite; }
    :root[data-theme="dark"] .live-btn.is-on .live-dot { background: #2dd4bf; }
    .live-btn.is-off { color: var(--pp-fg-soft); }

    @keyframes livePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    .filter-row { display: flex; gap: 4px; flex-wrap: nowrap; container-type: inline-size; }
    .filter-row .pill { white-space: nowrap; flex-shrink: 0; }

    @container (max-width: 345px) {
      .filter-row .pill span { display: none; }
    }

    @container (max-width: 265px) {
      .filter-row { gap: 2px; }
      .filter-row .pill { padding: 3px 6px; font-size: 11px; }
    }

    .pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11.5px;
      font-weight: 500;
      padding: 3px 8px;
      border-radius: 999px;
      color: var(--pp-fg-muted);
      background: transparent;
      border: 1px solid transparent;
      font-variant-numeric: tabular-nums;
      transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
    }

    .pill-sm { font-size: 11px; padding: 2px 7px; }
    .pill:hover { background: var(--pp-bg-hover); color: var(--pp-fg); }
    .pill.is-active { background: var(--pp-bg-sub); color: var(--pp-fg); border-color: var(--pp-border); box-shadow: var(--pp-card-shadow); }
    .pill span { color: var(--pp-fg-soft); font-size: 11px; }
    .pill.is-active span { color: var(--pp-fg-muted); }

    .settings-panel {
      border: 1px solid var(--pp-border);
      border-radius: 9px;
      background: var(--pp-bg-sub);
      padding: 9px 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: var(--pp-card-shadow);
    }

    .settings-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }

    .settings-col { display: flex; flex-direction: column; gap: 4px; }

    .settings-label {
      font-size: 10.5px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--pp-fg-soft);
    }

    .lang-pills { display: flex; gap: 3px; flex-wrap: wrap; }

    .dirs-input {
      width: 100%;
      resize: vertical;
      min-height: 44px;
      padding: 6px 8px;
      border-radius: 6px;
      border: 1px solid var(--pp-border);
      background: var(--pp-bg);
      color: var(--pp-fg);
      font-family: var(--pp-mono);
      font-size: 11px;
      line-height: 1.4;
    }

    .dirs-input:focus { outline: none; border-color: var(--pp-info-fg); }
    .settings-hint { font-size: 10.5px; color: var(--pp-fg-soft); }

    .settings-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }

    .settings-btns { display: inline-flex; gap: 5px; }

    .sidebar-body {
      padding: 10px 12px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .group { display: flex; flex-direction: column; gap: 5px; }

    .group-head {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 0 4px;
      font-size: 10.5px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.055em;
      color: var(--pp-fg-soft);
      text-align: left;
    }

    .group-head.is-clickable:hover { color: var(--pp-fg-muted); }
    .group-caret svg { width: 11px; height: 11px; }
    .group-count { font-variant-numeric: tabular-nums; opacity: 0.8; }

    .group-list {
      border: 1px solid var(--pp-border);
      border-radius: 10px;
      background: var(--pp-bg-sub);
      overflow: hidden;
      box-shadow: var(--pp-card-shadow);
    }

    .repo-entry + .repo-entry { border-top: 1px solid var(--pp-border-soft); }

    .repo-row {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 10px;
      cursor: pointer;
      transition: background 0.1s ease;
    }

    .repo-row:hover { background: var(--pp-bg-hover); }
    .repo-entry.is-selected > .repo-row { background: var(--pp-info-bg); }
    .repo-entry.is-open > .repo-row { background: var(--pp-bg-hover); }

    .repo-lead {
      position: relative;
      width: 20px;
      height: 20px;
      margin-left: -4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
    }

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      flex: 0 0 auto;
      transition: opacity 0.12s ease, transform 0.12s ease;
    }

    .dot-clean { background: #0d9488; opacity: 0.9; }
    .dot-dirty { background: #f5b014; }
    .dot-sync { background: #0379b8; }
    .dot-danger { background: #dc2626; }

    :root[data-theme="dark"] .dot-clean { background: #2dd4bf; opacity: 0.9; }
    :root[data-theme="dark"] .dot-dirty { background: #fbbf24; }
    :root[data-theme="dark"] .dot-sync { background: #38bdf8; }
    :root[data-theme="dark"] .dot-danger { background: #f87171; }

    .repo-main { min-width: 0; flex: 1 1 auto; }
    .repo-line1 { display: flex; align-items: center; gap: 6px; min-width: 0; }

    .repo-name {
      font-weight: 600;
      font-size: 12.5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .repo-line2 {
      font-size: 11px;
      color: var(--pp-fg-soft);
      font-variant-numeric: tabular-nums;
      margin-top: 1px;
    }

    .branch {
      font-family: var(--pp-mono);
      font-size: 10.5px;
      padding: 1px 5px;
      border-radius: 5px;
      background: var(--pp-bg-hover);
      color: var(--pp-fg-muted);
      max-width: 140px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      flex: 0 1 auto;
    }

    .branch.branch-feature { background: var(--pp-info-bg); color: var(--pp-info-fg); }

    .branch-btn {
      cursor: pointer;
      border: 1px solid transparent;
      max-width: 220px;
      transition: background 0.12s ease, border-color 0.12s ease;
    }

    .branch-btn:hover {
      border-color: var(--pp-border);
      background: var(--pp-bg-sub);
      color: var(--pp-fg);
    }

    .inline-branch-head {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .branch-menu {
      border: 1px solid var(--pp-border);
      border-radius: 8px;
      background: var(--pp-bg-sub);
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      max-width: 320px;
      box-shadow: var(--pp-card-shadow);
    }

    .branch-menu-title {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--pp-fg-soft);
      padding: 0 4px;
    }

    .branch-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
      max-height: 150px;
      overflow-y: auto;
    }

    .branch-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 4px 6px;
      border-radius: 5px;
      text-align: left;
      font-size: 11.5px;
      color: var(--pp-fg-muted);
    }

    .branch-item code {
      font-family: var(--pp-mono);
      font-size: 11px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .branch-item:hover { background: var(--pp-bg-hover); color: var(--pp-fg); }
    .branch-item.is-current { background: var(--pp-info-bg); color: var(--pp-info-fg); font-weight: 600; }
    .branch-check { font-size: 11px; flex: 0 0 auto; }

    .branch-create {
      display: flex;
      align-items: center;
      gap: 5px;
      padding-top: 4px;
      border-top: 1px solid var(--pp-border-soft);
    }

    .branch-input {
      flex: 1 1 auto;
      min-width: 0;
      padding: 4px 6px;
      border-radius: 5px;
      border: 1px solid var(--pp-border);
      background: var(--pp-bg);
      color: var(--pp-fg);
      font-family: var(--pp-mono);
      font-size: 11px;
    }

    .branch-input:focus { outline: none; border-color: var(--pp-info-fg); }

    .repo-right { display: flex; align-items: center; gap: 4px; flex: 0 0 auto; }

    .sig {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-size: 11px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: 999px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .sig svg { width: 11px; height: 11px; }
    .sig-dirty { background: var(--pp-warn-bg); color: var(--pp-warn-fg); }
    .sig-ahead { background: var(--pp-info-bg); color: var(--pp-info-fg); }
    .sig-behind { background: var(--pp-warn-bg); color: var(--pp-warn-fg); }
    .sig-danger { background: var(--pp-err-bg); color: var(--pp-err-fg); }
    .sig-stash { background: var(--pp-bg-hover); color: var(--pp-fg-muted); font-weight: 500; }
    .sig-push-run { background: var(--pp-info-bg); color: var(--pp-info-fg); }
    .sig-push-err { background: var(--pp-err-bg); color: var(--pp-err-fg); }

    .time-muted {
      font-size: 11px;
      color: var(--pp-fg-soft);
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }

    .pin-btn {
      width: 20px;
      height: 20px;
      transition: opacity 0.12s ease, background 0.12s ease, color 0.12s ease;
    }

    .pin-btn svg { width: 12px; height: 12px; }

    .repo-lead .pin-btn {
      position: absolute;
      inset: 0;
      opacity: 0;
      pointer-events: none;
    }

    .repo-row:hover .repo-lead .dot,
    .repo-lead:focus-within .dot {
      opacity: 0;
      transform: scale(0.6);
    }

    .repo-row:hover .repo-lead .pin-btn,
    .repo-lead:focus-within .pin-btn {
      opacity: 1;
      pointer-events: auto;
    }

    .pane-title-row .pin-btn { opacity: 1; }
    .pin-btn.is-pinned { color: var(--pp-info-fg); }

    .details { display: flex; flex-direction: column; gap: 12px; }

    .details-inline {
      padding: 10px 11px 12px;
      border-top: 1px solid var(--pp-border-soft);
      background: var(--pp-bg);
    }

    .details-pane { padding: 18px 22px 28px; max-width: 920px; }

    .pane-head { display: flex; flex-direction: column; gap: 8px; padding-bottom: 4px; }
    .pane-title-row { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
    .pane-title { margin: 0; font-size: 19px; font-weight: 650; letter-spacing: -0.015em; }
    .chip-row { display: flex; flex-wrap: wrap; gap: 5px; }

    .chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      font-weight: 500;
      padding: 2px 7px;
      border-radius: 6px;
      font-variant-numeric: tabular-nums;
    }

    .chip svg { width: 11px; height: 11px; }
    .chip-info { background: var(--pp-info-bg); color: var(--pp-info-fg); }
    .chip-warn { background: var(--pp-warn-bg); color: var(--pp-warn-fg); }
    .chip-danger { background: var(--pp-err-bg); color: var(--pp-err-fg); }
    .chip-neutral { background: var(--pp-bg-hover); color: var(--pp-fg-muted); }

    .action-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
    }

    .action-buttons { display: flex; flex-wrap: wrap; gap: 5px; }

    .act-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11.5px;
      font-weight: 500;
      padding: 4px 8px;
      border-radius: 6px;
      border: 1px solid var(--pp-border);
      background: var(--pp-bg-sub);
      color: var(--pp-fg);
      transition: background 0.12s ease;
    }

    .act-btn:hover { background: var(--pp-bg-hover); }
    .act-btn svg { width: 12px; height: 12px; color: var(--pp-fg-muted); }

    .act-btn-push {
      border-color: color-mix(in srgb, var(--pp-info-fg) 35%, var(--pp-border));
      background: var(--pp-info-bg);
      color: var(--pp-info-fg);
    }

    .act-btn-push svg { color: var(--pp-info-fg); }

    .act-btn-pull {
      border-color: color-mix(in srgb, var(--pp-warn-fg) 35%, var(--pp-border));
      background: var(--pp-warn-bg);
      color: var(--pp-warn-fg);
    }

    .act-btn-pull svg { color: var(--pp-warn-fg); }

    .commit-bar {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .commit-input {
      flex: 1 1 auto;
      min-width: 0;
      padding: 5px 8px;
      border-radius: 6px;
      border: 1px solid var(--pp-border);
      background: var(--pp-bg-sub);
      color: var(--pp-fg);
      font: inherit;
      font-size: 12px;
    }

    .commit-input:focus { outline: none; border-color: var(--pp-info-fg); }

    .act-btn-confirm {
      border-color: color-mix(in srgb, var(--pp-warn-fg) 45%, var(--pp-border));
      background: var(--pp-warn-bg);
      color: var(--pp-warn-fg);
      font-weight: 600;
    }

    .act-btn-confirm svg { color: var(--pp-warn-fg); }

    .push-banner {
      border: 1px solid var(--pp-border);
      border-radius: 8px;
      background: var(--pp-bg-sub);
      overflow: hidden;
      box-shadow: var(--pp-card-shadow);
    }

    .push-banner.is-running { border-color: color-mix(in srgb, var(--pp-info-fg) 38%, var(--pp-border)); }
    .push-banner.is-success { border-color: color-mix(in srgb, var(--pp-ok-fg) 38%, var(--pp-border)); }
    .push-banner.is-failed { border-color: color-mix(in srgb, var(--pp-err-fg) 42%, var(--pp-border)); }

    .push-banner-head {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 9px;
      min-width: 0;
    }

    .push-status-dot { width: 7px; height: 7px; border-radius: 999px; flex: 0 0 auto; }
    .push-banner.is-running .push-status-dot { background: var(--pp-info-fg); animation: livePulse 1.4s ease-in-out infinite; }
    .push-banner.is-success .push-status-dot { background: var(--pp-ok-fg); }
    .push-banner.is-failed .push-status-dot { background: var(--pp-err-fg); }

    .push-banner-text { min-width: 0; flex: 1 1 auto; }
    .push-banner-title { font-size: 11.5px; font-weight: 600; color: var(--pp-fg); }

    .push-last-line {
      font-family: var(--pp-mono);
      font-size: 10.5px;
      color: var(--pp-fg-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 1px;
    }

    .push-banner-actions { display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto; }

    .push-mini-btn {
      font-size: 10.5px;
      font-weight: 500;
      padding: 2px 6px;
      border-radius: 5px;
      border: 1px solid var(--pp-border);
      background: var(--pp-bg);
      color: var(--pp-fg-muted);
    }

    .push-mini-btn:hover { background: var(--pp-bg-hover); color: var(--pp-fg); }

    .push-mini-btn.is-info {
      border-color: color-mix(in srgb, var(--pp-info-fg) 38%, var(--pp-border));
      background: var(--pp-info-bg);
      color: var(--pp-info-fg);
    }

    .push-mini-btn.is-accent {
      border-color: color-mix(in srgb, var(--pp-err-fg) 38%, var(--pp-border));
      background: var(--pp-err-bg);
      color: var(--pp-err-fg);
    }

    .push-dismiss-btn { width: 20px; height: 20px; }
    .push-dismiss-btn svg { width: 11px; height: 11px; }

    .push-log {
      margin: 0;
      padding: 8px 10px;
      max-height: 200px;
      overflow: auto;
      border-top: 1px solid var(--pp-border-soft);
      background: var(--pp-bg);
      font-family: var(--pp-mono);
      font-size: 10.5px;
      line-height: 1.4;
      color: var(--pp-fg-muted);
      white-space: pre-wrap;
      word-break: break-word;
    }

    .push-banner.is-running .push-banner-head {
      position: relative;
      overflow: hidden;
    }

    .push-banner.is-running .push-banner-head::after {
      content: "";
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: linear-gradient(
        105deg,
        transparent 30%,
        color-mix(in srgb, var(--pp-info-fg) 14%, transparent) 50%,
        transparent 70%
      );
      transform: translateX(-100%);
      animation: pushShimmer 2.2s ease-in-out infinite;
    }

    .push-check {
      width: 14px;
      height: 14px;
      color: var(--pp-ok-fg);
      flex: 0 0 auto;
    }

    .push-check path {
      stroke-dasharray: 22;
      stroke-dashoffset: 0;
      animation: checkDraw 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes pushShimmer {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(100%); }
    }

    @keyframes checkDraw {
      from { stroke-dashoffset: 22; }
      to { stroke-dashoffset: 0; }
    }

    .flash {
      font-size: 11px;
      font-weight: 500;
      padding: 2px 7px;
      border-radius: 999px;
      animation: flashIn 0.16s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes flashIn {
      from { opacity: 0; transform: translateY(-2px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    .repo-entry.is-just-changed > .repo-row {
      animation: rowGlow 1.15s ease-out;
    }

    .repo-entry.is-just-changed .sig {
      animation: pillPop 0.24s cubic-bezier(0.22, 1.35, 0.36, 1);
    }

    @keyframes rowGlow {
      0% { background: color-mix(in srgb, #0d9488 18%, transparent); }
      100% { background: transparent; }
    }

    @keyframes pillPop {
      0% { transform: scale(0.84); opacity: 0.7; }
      100% { transform: scale(1); opacity: 1; }
    }

    .anim-reveal {
      animation: revealIn 0.16s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    @keyframes revealIn {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .anim-stagger {
      animation: staggerIn 0.18s cubic-bezier(0.22, 1, 0.36, 1) both;
      animation-delay: calc(min(var(--stagger-i, 0), 8) * 14ms);
    }

    @keyframes staggerIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .pin-btn.is-just-pinned {
      animation: pinPop 0.26s cubic-bezier(0.22, 1.45, 0.36, 1);
    }

    @keyframes pinPop {
      0% { transform: scale(0.72) rotate(-14deg); }
      100% { transform: scale(1) rotate(0deg); }
    }

    .act-btn:active:not(:disabled),
    .pill:active:not(:disabled),
    .icon-btn:active:not(:disabled),
    .live-btn:active:not(:disabled) {
      transform: scale(0.96);
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
      }
    }
    .flash-ok { background: var(--pp-ok-bg); color: var(--pp-ok-fg); }
    .flash-err { background: var(--pp-err-bg); color: var(--pp-err-fg); }

    .detail-section { display: flex; flex-direction: column; gap: 5px; }

    .section-head-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .section-action {
      font-size: 10.5px;
      font-weight: 500;
      color: var(--pp-fg-muted);
      padding: 1px 6px;
      border-radius: 5px;
      transition: background 0.12s ease, color 0.12s ease;
    }

    .section-action:hover {
      background: var(--pp-bg-hover);
      color: var(--pp-fg);
    }

    .section-head {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.055em;
      color: var(--pp-fg-soft);
    }

    .section-head.section-ok { color: var(--pp-ok-fg); }
    .section-head.section-danger { color: var(--pp-err-fg); }
    .section-count { font-variant-numeric: tabular-nums; opacity: 0.85; }

    .file-list, .commit-list {
      border: 1px solid var(--pp-border);
      border-radius: 8px;
      background: var(--pp-bg-sub);
      overflow: hidden;
    }

    .file-item + .file-item, .commit-item + .commit-item { border-top: 1px solid var(--pp-border-soft); }

    .file-row { display: flex; align-items: center; gap: 6px; padding: 5.5px 8px; min-height: 30px; }
    .file-row.is-clickable { cursor: pointer; }
    .file-row.is-clickable:hover { background: var(--pp-bg-hover); }

    .file-caret {
      width: 12px;
      height: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--pp-fg-soft);
      flex: 0 0 auto;
    }

    .file-caret svg { width: 11px; height: 11px; }

    .f-code {
      font-family: var(--pp-mono);
      font-size: 10.5px;
      font-weight: 700;
      min-width: 18px;
      text-align: center;
      padding: 1px 4px;
      border-radius: 4px;
      flex: 0 0 auto;
    }

    .fc-mod { color: var(--pp-warn-fg); background: var(--pp-warn-bg); }
    .fc-add { color: var(--pp-ok-fg); background: var(--pp-ok-bg); }
    .fc-del { color: var(--pp-err-fg); background: var(--pp-err-bg); }
    .fc-ren { color: var(--pp-info-fg); background: var(--pp-info-bg); }
    .fc-conflict { color: #fff; background: #dc2626; }

    .f-path {
      font-family: var(--pp-mono);
      font-size: 11.5px;
      min-width: 0;
      flex: 1 1 auto;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .f-dir { color: var(--pp-fg-muted); }
    .f-base { font-weight: 600; color: var(--pp-fg); }

    .f-stats {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-family: var(--pp-mono);
      font-size: 10.5px;
      font-variant-numeric: tabular-nums;
      flex: 0 0 auto;
    }

    .stat-add { color: var(--pp-ok-fg); }
    .stat-del { color: var(--pp-err-fg); }
    .stat-bin, .stat-new { color: var(--pp-fg-soft); }
    .stat-img { color: var(--pp-info-fg); font-weight: 500; }

    .file-actions {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      flex: 0 0 auto;
    }

    .file-act-btn, .file-open-btn { width: 22px; height: 22px; opacity: 0; transition: opacity 0.12s ease, background 0.12s ease, color 0.12s ease; }
    .file-act-btn svg, .file-open-btn svg { width: 12px; height: 12px; }
    .file-row:hover .file-act-btn,
    .file-row:hover .file-open-btn,
    .file-item.is-open .file-open-btn,
    .stash-row:hover .file-act-btn,
    .file-act-btn.file-act-danger { opacity: 1; }

    .file-act-btn.file-act-danger {
      background: var(--pp-err-bg);
      color: var(--pp-err-fg);
    }

    .stash-actions {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      flex: 0 0 auto;
    }

    .diff-box {
      max-height: 280px;
      overflow: auto;
      border-top: 1px solid var(--pp-border-soft);
      background: var(--pp-bg);
      font-family: var(--pp-mono);
      font-size: 11px;
      line-height: 1.45;
      padding: 4px 0;
    }

    .d-line { padding: 0 10px; white-space: pre-wrap; word-break: break-word; }
    .d-add { background: var(--pp-diff-add-bg); color: var(--pp-ok-fg); }
    .d-del { background: var(--pp-diff-del-bg); color: var(--pp-err-fg); }
    .d-hunk { background: var(--pp-diff-hunk-bg); color: var(--pp-info-fg); font-size: 10.5px; padding: 2px 10px; }
    .d-ctx { color: var(--pp-fg-muted); }
    .d-sep { color: var(--pp-fg-soft); font-style: italic; padding-top: 3px; }

    .img-diff-box {
      border-top: 1px solid var(--pp-border-soft);
      background: var(--pp-bg);
      padding: 8px 10px 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .img-diff-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
    }

    .img-diff-meta {
      font-size: 11px;
      color: var(--pp-fg-muted);
      font-variant-numeric: tabular-nums;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .img-diff-controls {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .img-seg {
      display: inline-flex;
      border: 1px solid var(--pp-border);
      border-radius: 6px;
      background: var(--pp-bg-sub);
      overflow: hidden;
    }

    .img-seg-btn {
      font-size: 10.5px;
      font-weight: 500;
      padding: 2px 7px;
      color: var(--pp-fg-muted);
      transition: background 0.12s ease, color 0.12s ease;
    }

    .img-seg-btn + .img-seg-btn { border-left: 1px solid var(--pp-border-soft); }
    .img-seg-btn:hover { background: var(--pp-bg-hover); color: var(--pp-fg); }
    .img-seg-btn.is-active { background: var(--pp-info-bg); color: var(--pp-info-fg); font-weight: 600; }

    .img-side-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }

    .img-side-grid.is-single { grid-template-columns: minmax(0, 1fr); }

    .img-card {
      border: 1px solid var(--pp-border);
      border-radius: 7px;
      overflow: hidden;
      background: var(--pp-bg-sub);
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .img-card.is-before { border-color: color-mix(in srgb, var(--pp-err-fg) 30%, var(--pp-border)); }
    .img-card.is-after { border-color: color-mix(in srgb, var(--pp-ok-fg) 32%, var(--pp-border)); }

    .img-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 4px 8px;
      font-size: 10.5px;
      border-bottom: 1px solid var(--pp-border-soft);
    }

    .img-card.is-before .img-card-head { background: var(--pp-err-bg); color: var(--pp-err-fg); }
    .img-card.is-after .img-card-head { background: var(--pp-ok-bg); color: var(--pp-ok-fg); }
    .img-card-label { font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }

    .img-card-meta {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: var(--pp-mono);
      font-size: 10px;
      opacity: 0.88;
      font-variant-numeric: tabular-nums;
    }

    .img-stage, .img-swipe-wrap {
      background-image:
        linear-gradient(45deg, color-mix(in srgb, var(--pp-fg) 6%, transparent) 25%, transparent 25%),
        linear-gradient(-45deg, color-mix(in srgb, var(--pp-fg) 6%, transparent) 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, color-mix(in srgb, var(--pp-fg) 6%, transparent) 75%),
        linear-gradient(-45deg, transparent 75%, color-mix(in srgb, var(--pp-fg) 6%, transparent) 75%);
      background-size: 12px 12px;
      background-position: 0 0, 0 6px, 6px -6px, -6px 0;
    }

    .img-stage {
      padding: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 64px;
    }

    .img-preview {
      display: block;
      max-width: 100%;
      max-height: 240px;
      width: auto;
      height: auto;
      object-fit: contain;
      margin: 0 auto;
    }

    .img-too-large {
      padding: 14px 10px;
      text-align: center;
      font-size: 11px;
      color: var(--pp-fg-muted);
    }

    .img-swipe-wrap {
      border: 1px solid var(--pp-border);
      border-radius: 7px;
      padding: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .img-swipe-stage {
      position: relative;
      display: inline-block;
      max-width: 100%;
      line-height: 0;
      user-select: none;
      --pos: 50%;
    }

    .img-swipe-after {
      display: block;
      max-width: 100%;
      max-height: 280px;
      width: auto;
      height: auto;
    }

    .img-swipe-before {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      clip-path: inset(0 calc(100% - var(--pos, 50%)) 0 0);
      pointer-events: none;
    }

    .img-swipe-divider {
      position: absolute;
      top: 0;
      bottom: 0;
      left: var(--pos, 50%);
      width: 2px;
      background: var(--pp-info-fg);
      transform: translateX(-50%);
      pointer-events: none;
      z-index: 2;
      box-shadow: 0 0 4px rgba(0, 0, 0, 0.35);
    }

    .img-swipe-handle {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 20px;
      height: 20px;
      border-radius: 999px;
      background: var(--pp-bg-sub);
      border: 1.5px solid var(--pp-info-fg);
      color: var(--pp-info-fg);
      font-size: 10px;
      font-weight: 700;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
    }

    .img-swipe-tag {
      position: absolute;
      top: 6px;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 9.5px;
      font-weight: 600;
      line-height: 1.2;
      color: #fafafa;
      background: rgba(15, 23, 42, 0.72);
      pointer-events: none;
      z-index: 2;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .img-swipe-tag-before { left: 6px; }
    .img-swipe-tag-after { right: 6px; }

    .img-swipe-range {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: ew-resize;
      margin: 0;
      z-index: 3;
    }

    .simple-list { display: flex; flex-direction: column; gap: 4px; }
    .commit-row, .stash-row { display: flex; align-items: center; gap: 7px; font-size: 12px; min-width: 0; }
    .commit-row.is-clickable { padding: 6px 8px; cursor: pointer; transition: background 0.1s ease; }
    .commit-row.is-clickable:hover, .commit-item.is-open > .commit-row { background: var(--pp-bg-hover); }
    .commit-detail { border-top: 1px solid var(--pp-border-soft); background: var(--pp-bg); }
    .commit-detail-head { padding: 8px 10px 7px; display: flex; flex-direction: column; gap: 4px; border-bottom: 1px solid var(--pp-border-soft); }
    .commit-detail-subject { font-size: 12px; font-weight: 600; color: var(--pp-fg); word-break: break-word; }
    .commit-detail-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 11px; color: var(--pp-fg-muted); font-variant-numeric: tabular-nums; }
    .commit-body { margin: 4px 0 0; padding: 6px 8px; border-radius: 6px; background: var(--pp-bg-sub); font-family: var(--pp-mono); font-size: 11px; line-height: 1.4; color: var(--pp-fg-muted); white-space: pre-wrap; word-break: break-word; }
    .commit-files .file-item + .file-item { border-top: 1px solid var(--pp-border-soft); }
    .commit-files .file-row { padding: 5px 10px; }

    .commit-hash { font-family: var(--pp-mono); font-size: 11px; color: var(--pp-info-fg); flex: 0 0 auto; }
    .commit-subject, .stash-msg { min-width: 0; flex: 1 1 auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--pp-fg); }

    .clean-note, .muted { font-size: 12px; color: var(--pp-fg-muted); }
    .pad-sm { padding: 4px 2px; }

    .empty, .pane-empty {
      padding: 28px 16px;
      text-align: center;
      color: var(--pp-fg-soft);
      font-size: 12.5px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .empty-btn { padding: 5px 10px; }

    .file-viewer {
      display: flex;
      flex-direction: column;
      min-height: 100%;
      background: var(--pp-bg);
    }

    .fv-head {
      position: sticky;
      top: 0;
      z-index: 12;
      padding: 10px 12px 9px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      background: color-mix(in srgb, var(--pp-bg) 84%, transparent);
      backdrop-filter: blur(14px) saturate(140%);
      -webkit-backdrop-filter: blur(14px) saturate(140%);
      border-bottom: 1px solid var(--pp-border);
    }

    .fv-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .fv-back-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 9px 4px 7px;
      border-radius: 7px;
      border: 1px solid var(--pp-border);
      background: var(--pp-bg-sub);
      color: var(--pp-fg);
      font-size: 12px;
      font-weight: 550;
      box-shadow: var(--pp-card-shadow);
      transition: background 0.12s ease, color 0.12s ease;
    }

    .fv-back-btn:hover { background: var(--pp-bg-hover); }
    .fv-back-btn svg { width: 13px; height: 13px; }

    .fv-actions {
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }

    .fv-path-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
      flex-wrap: wrap;
    }

    .fv-path {
      font-family: var(--pp-mono);
      font-size: 11.5px;
      min-width: 0;
      word-break: break-all;
    }

    .fv-repo {
      font-family: var(--pp-font);
      font-weight: 600;
      color: var(--pp-fg-muted);
    }

    .fv-meta {
      font-size: 10.5px;
      color: var(--pp-fg-soft);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      flex: 0 0 auto;
    }

    .fv-body {
      flex: 1 1 auto;
      padding: 10px 10px 24px;
      overflow-x: auto;
    }

    .fv-code {
      border: 1px solid var(--pp-border);
      border-radius: 8px;
      background: var(--pp-bg-sub);
      overflow-x: auto;
      font-family: var(--pp-mono);
      font-size: 11.5px;
      line-height: 1.5;
      padding: 6px 0;
      box-shadow: var(--pp-card-shadow);
    }

    .fv-line {
      display: flex;
      align-items: flex-start;
      padding: 0 10px 0 0;
    }

    .fv-ln {
      flex: 0 0 auto;
      min-width: 38px;
      padding: 0 10px 0 8px;
      text-align: right;
      color: var(--pp-fg-soft);
      user-select: none;
      font-variant-numeric: tabular-nums;
      font-size: 10.5px;
      line-height: 1.64;
    }

    .fv-txt {
      flex: 1 1 auto;
      min-width: 0;
      white-space: pre;
      color: var(--pp-fg);
    }

    .fv-code.is-wrapped .fv-txt {
      white-space: pre-wrap;
      word-break: break-word;
    }

    .fv-diff-box {
      border: 1px solid var(--pp-border);
      border-radius: 8px;
      background: var(--pp-bg-sub);
      overflow-x: auto;
      font-family: var(--pp-mono);
      font-size: 11.5px;
      line-height: 1.5;
      padding: 6px 0;
      box-shadow: var(--pp-card-shadow);
    }

    .fv-diff-box .d-line { white-space: pre; }
    .fv-diff-box.is-wrapped .d-line { white-space: pre-wrap; word-break: break-word; }

    .fv-img-diff .img-diff-box {
      border: 1px solid var(--pp-border);
      border-radius: 8px;
      background: var(--pp-bg-sub);
      box-shadow: var(--pp-card-shadow);
    }

    .fv-truncated {
      margin-top: 8px;
      font-size: 11px;
      color: var(--pp-fg-muted);
      text-align: center;
    }

    .fv-notice {
      border: 1px solid var(--pp-border);
      border-radius: 8px;
      background: var(--pp-bg-sub);
      padding: 20px 14px;
      text-align: center;
      font-size: 12px;
      color: var(--pp-fg-muted);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .fv-img-wrap {
      border: 1px solid var(--pp-border);
      border-radius: 8px;
      overflow: hidden;
      background: var(--pp-bg-sub);
    }

    .fv-img {
      display: block;
      max-width: 100%;
      max-height: 70vh;
      width: auto;
      height: auto;
      object-fit: contain;
      margin: 0 auto;
    }

    .shell.is-viewing-file .file-viewer {
      height: 100vh;
      overflow: hidden;
    }

    .shell.is-viewing-file .fv-body {
      overflow-y: auto;
    }

    .tooltip {
      position: fixed;
      z-index: 9999;
      pointer-events: none;
      max-width: 250px;
      padding: 5px 8px;
      border-radius: 6px;
      background: #18181b;
      color: #f4f4f5;
      font-size: 11px;
      font-weight: 500;
      line-height: 1.35;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
      opacity: 0;
      transform: translateY(2px);
      transition: opacity 0.12s ease, transform 0.12s ease;
    }

    :root[data-theme="dark"] .tooltip {
      background: #27272a;
      color: #fafafa;
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.5);
    }

    .tooltip.is-visible { opacity: 1; transform: translateY(0); }

    .wide-only { display: none; }
    .narrow-only { display: block; }

    @media (min-width: 720px) {
      .shell {
        display: grid;
        grid-template-columns: minmax(275px, 340px) 1fr;
        height: 100vh;
        overflow: hidden;
      }
      .sidebar { height: 100vh; overflow-y: auto; border-right: 1px solid var(--pp-border); }
      .detail-pane { height: 100vh; overflow-y: auto; background: var(--pp-bg); }
      .diff-box { max-height: 420px; }
      .wide-only { display: block; }
      .narrow-only { display: none; }
    }
  </style>
</head>
<body>
  <div id="app"></div>
  <div id="tooltip" class="tooltip" role="tooltip" aria-hidden="true"></div>
  <script>${js}</script>
</body>
</html>
`;

fs.writeFileSync(path.join(outDir, "app.html"), html, "utf8");
console.log(`Built ${path.join(outDir, "app.html")} (${html.length} bytes)`);

// 2. Bundle MCP Server (zero-install, no node_modules required at runtime)
await esbuild.build({
  entryPoints: [path.join(__dirname, "src", "server.mjs")],
  outfile: path.join(outDir, "server.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: ["node20"],
  minify: false,
  banner: {
    js: 'import { createRequire as __ppCreateRequire } from "node:module"; const require = __ppCreateRequire(import.meta.url);',
  },
});

const serverStat = fs.statSync(path.join(outDir, "server.mjs"));
console.log(`Built ${path.join(outDir, "server.mjs")} (${serverStat.size} bytes)`);
