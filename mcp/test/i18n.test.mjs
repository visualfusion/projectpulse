import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const i18nEntry = path.join(__dirname, "..", "src", "i18n.ts");

async function loadI18nModule() {
  const built = await esbuild.build({
    entryPoints: [i18nEntry],
    bundle: true,
    format: "esm",
    platform: "node",
    target: ["node20"],
    write: false,
  });
  const code = built.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, "utf8").toString("base64")}`;
  return import(dataUrl);
}

const ERROR_CODES = [
  "err_git_state",
  "err_no_upstream",
  "err_behind",
  "err_nothing_to_push",
  "err_push_timeout",
  "err_dirty_pull",
  "err_pull_failed",
  "err_empty_commit_msg",
  "err_nothing_staged",
  "err_commit_failed",
  "err_invalid_branch",
  "err_untracked_discard",
];

function evaluateCatalogEntry(key, value) {
  if (typeof value === "string") {
    return [value];
  }
  switch (key) {
    case "liveTipOn":
    case "liveTipOff":
    case "refreshTip":
      return [value("12:00")];
    case "invalidDirsWarn":
      return [value(["~/Missing"])];
    case "stateTip":
    case "featureBranchesTip":
    case "contextLabel":
    case "contextHeader":
    case "flashBranchSwitched":
      return [value("feature/auth")];
    case "pushRunningTip":
    case "pushTitleRunning":
    case "pushStarting":
      return [value(true), value(false)];
    case "pushTitleFailed":
      return [value(1), value(null)];
    case "promptReview":
    case "promptCommit":
      return [value("projectpulse", "~/Projects/projectpulse", "main")];
    case "promptPushError":
      return [
        value("projectpulse", "main", 1, "error: failed to push"),
        value("projectpulse", undefined, null, "error: failed to push"),
      ];
    case "gitStateLabel":
      return ["rebase", "merge", "cherry-pick", "revert"].map((s) => value(s));
    case "errorByCode":
      return ERROR_CODES.map((c) => value(c, ""));
    case "pulsePushRunning":
      return [value(true, "projectpulse"), value(false, "projectpulse")];
    case "flashFetchAllOk":
      return [value(4, 0), value(3, 1)];
    case "commitActionBtn":
      return [value(0), value(3)];
    case "imageTooLarge":
      return [value("5MB")];
    case "fileTooLargeNote":
      return [value("512KB")];
    case "fileTruncatedNote":
      return [value(200, 500)];
    default:
      return [value(1), value(3)];
  }
}

const BAD_PERCENT_SPACING = /\d\s%/u;
const BAD_EURO_SPACING = /\s€/u;
const UK_SPELLING = /\b[Cc]ancell(?:ed|ing)\b/u;

const JA_MISSING_LONG_VOWEL = /(?:フォルダ|エディタ|ブラウザ|フィルタ|サーバ|ユーザ|コネクタ|プレーヤ)(?!ー)/u;
const JA_NON_APPLE_WINDOW = /ウィンドウ/u;
const JA_HALFWIDTH_PUNCT =
  /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々ー]\s*[():?!]|[():][\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々ー]/u;
const JA_UNNATURAL_SPACING =
  /(?:[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々ー] [A-Za-z0-9%]|[A-Za-z0-9%] [\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々ー]|[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々ー] [\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々ー])/u;
const JA_FORBIDDEN_TERMS =
  /純正|遅延|先行|サインイン|サインアウト|2要素認証|２要素認証|ウェブ|Diff|(?<!git )diff|Pushゲート|Pull\s*↓|Push\s*↑|Push…|Push\s*✗|^Pop$/u;

function assertCleanJapanese(text, context) {
  const withoutCodeFence = text.replace(/```[\s\S]*?```/gu, "");
  assert.equal(
    JA_MISSING_LONG_VOWEL.test(withoutCodeFence),
    false,
    `Missing Katakana 'ー' in ${context}: ${withoutCodeFence}`
  );
  assert.equal(
    JA_NON_APPLE_WINDOW.test(withoutCodeFence),
    false,
    `Use Apple 'ウインドウ' in ${context}: ${withoutCodeFence}`
  );
  assert.equal(
    JA_HALFWIDTH_PUNCT.test(withoutCodeFence),
    false,
    `Half-width punctuation near Japanese in ${context}: ${withoutCodeFence}`
  );
  assert.equal(
    JA_UNNATURAL_SPACING.test(withoutCodeFence),
    false,
    `Unnatural ASCII space near Japanese in ${context}: ${withoutCodeFence}`
  );
  assert.equal(
    JA_FORBIDDEN_TERMS.test(withoutCodeFence),
    false,
    `Forbidden glossary term in ${context}: ${withoutCodeFence}`
  );
}

test("translations catalog covers en, de, and ja with clean typography and glossary compliance", async () => {
  const { translations, resolveLang, formatRelativeTime, formatUpdatedLabel } = await loadI18nModule();

  assert.equal(resolveLang("auto", "ja-JP"), "ja");
  assert.equal(resolveLang("auto", "de-DE"), "de");
  assert.equal(resolveLang("auto", "fr-FR"), "en");
  assert.equal(resolveLang("ja", "en-US"), "ja");

  const enKeys = Object.keys(translations.en).sort();
  assert.deepEqual(Object.keys(translations.de).sort(), enKeys);
  assert.deepEqual(Object.keys(translations.ja).sort(), enKeys);

  assert.deepEqual(
    ["rebase", "merge", "cherry-pick", "revert"].map((s) => translations.ja.gitStateLabel(s)),
    ["リベース", "マージ", "チェリーピック", "リバート"]
  );
  assert.equal(translations.ja.stashPopBtn, "適用");

  for (const lang of ["en", "de", "ja"]) {
    const catalog = translations[lang];
    for (const key of enKeys) {
      const samples = evaluateCatalogEntry(key, catalog[key]);
      for (const sample of samples) {
        assert.equal(typeof sample, "string", `Non-string output for ${lang}.${key}`);
        assert.ok(sample.length > 0, `Empty output for ${lang}.${key}`);
        assert.equal(BAD_PERCENT_SPACING.test(sample), false, `Space before '%' in ${lang}.${key}: ${sample}`);
        assert.equal(BAD_EURO_SPACING.test(sample), false, `Space before '€' in ${lang}.${key}: ${sample}`);

        if (lang === "en") {
          assert.equal(UK_SPELLING.test(sample), false, `Use US English in en.${key}: ${sample}`);
        }
        if (lang === "ja") {
          assertCleanJapanese(sample, `ja.${key}`);
        }
      }
    }
  }

  const nowSec = Math.floor(Date.now() / 1000);
  for (const offsetSec of [10, 300, 7200, 172800, 5184000, 63072000]) {
    const rel = formatRelativeTime(nowSec - offsetSec, "ja");
    assert.ok(rel.length > 0);
    assertCleanJapanese(rel, `formatRelativeTime(${offsetSec})`);
  }

  const nowMs = Date.now();
  for (const offsetMs of [10_000, 300_000, 7_200_000]) {
    const updated = formatUpdatedLabel(nowMs - offsetMs, "ja");
    assert.ok(updated.length > 0);
    assertCleanJapanese(updated, `formatUpdatedLabel(${offsetMs})`);
  }
});
