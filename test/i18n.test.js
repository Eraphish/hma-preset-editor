"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const I = require("../js/i18n.js");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const APP = fs.readFileSync(path.join(ROOT, "js", "app.js"), "utf8");

test("中英词典键完全一致", () => {
  const zh = Object.keys(I.DICT.zh).sort();
  const en = Object.keys(I.DICT.en).sort();
  assert.deepEqual(en, zh);
});

test("HTML 和 app.js 用到的键都有中英翻译", () => {
  const used = new Set();
  for (const match of APP.matchAll(/\bT\("([^"]+)"/g)) used.add(match[1]);
  for (const match of HTML.matchAll(
    /data-i18n(?:-html|-placeholder|-title|-aria-label)?="([^"]+)"/g
  )) {
    used.add(match[1]);
  }
  const missing = Array.from(used).filter(
    (key) => I.DICT.zh[key] === undefined || I.DICT.en[key] === undefined
  );
  assert.deepEqual(missing, []);
});

test("英文单复数占位符", () => {
  I.setLang("en");
  assert.equal(I.t("toast.loadedApps", { n: 1 }), "Loaded 1 enabled app");
  assert.equal(I.t("toast.loadedApps", { n: 5 }), "Loaded 5 enabled apps");
  assert.equal(I.t("toast.presetUpdated", { name: "Detector apps", n: 1 }), "Detector apps: updated 1 app");
  I.setLang("zh");
  assert.match(I.t("toast.loadedApps", { n: 1 }), /已载入 1 个已启用应用/);
});
