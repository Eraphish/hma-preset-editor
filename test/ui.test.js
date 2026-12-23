"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").replace(
  /<script\b[^>]*><\/script>/gi,
  ""
);
const I18N = fs.readFileSync(path.join(ROOT, "js", "i18n.js"), "utf8");
const CORE = fs.readFileSync(path.join(ROOT, "js", "core.js"), "utf8");
const CATALOG = fs.readFileSync(path.join(ROOT, "js", "catalog.js"), "utf8");
const APP = fs.readFileSync(path.join(ROOT, "js", "app.js"), "utf8");
const SAMPLE = JSON.parse(
  fs.readFileSync(path.join(ROOT, "sample", "sample-config.json"), "utf8")
);

function boot(lang = "zh", navLang) {
  const url = lang ? "http://localhost/?lang=" + lang : "http://localhost/";
  const dom = new JSDOM(HTML, {
    url,
    runScripts: "outside-only",
    pretendToBeVisual: true
  });
  const w = dom.window;
  if (navLang) {
    Object.defineProperty(w.navigator, "language", { value: navLang });
    Object.defineProperty(w.navigator, "languages", { value: [navLang] });
  }
  w.confirm = () => true;
  w.URL.createObjectURL = () => "blob:test";
  w.URL.revokeObjectURL = () => {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.eval(I18N);
  w.eval(CORE);
  w.eval(CATALOG);
  w.eval(APP);
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  return dom;
}

function tick(ms = 0) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(predicate, label, timeout = 1500) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (predicate()) return;
    await tick(20);
  }
  throw new Error("等待超时: " + label);
}

async function loadConfig(dom, cfg, name = "test.json") {
  const w = dom.window;
  const file = new w.File([JSON.stringify(cfg)], name, {
    type: "application/json"
  });
  const event = new w.Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { files: [file] } });
  w.document.getElementById("dropzone").dispatchEvent(event);
  await waitFor(() => !w.document.getElementById("workspace").hidden, "workspace");
  await waitFor(
    () => w.document.getElementById("fileName").textContent === name,
    "file name"
  );
  await waitFor(
    () => w.document.querySelectorAll(".app-row").length === 5,
    "app rows"
  );
}

function cardByTitle(doc, title) {
  return Array.from(doc.querySelectorAll(".preset-card")).find(
    (card) => card.querySelector("h3").textContent === title
  );
}

function click(dom, selector) {
  const node = dom.window.document.querySelector(selector);
  assert.ok(node, "找不到元素 " + selector);
  node.click();
}

test("页面启动、拖入配置并渲染应用列表", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;

  assert.equal(doc.getElementById("workspace").hidden, true);
  assert.equal(doc.querySelectorAll(".tab").length, 0);
  assert.equal(doc.querySelector(".tabs"), null);
  assert.ok(doc.getElementById("presetGrid"));
  assert.ok(doc.getElementById("settingsPresetGrid"));
  assert.equal(doc.getElementById("extraSettingsPanel").open, false);
  assert.equal(doc.getElementById("extraAppsPanel").open, false);
  assert.equal(doc.getElementById("templatesPanel").open, false);
  assert.equal(doc.getElementById("markerPanel").open, false);
  assert.ok(doc.getElementById("reviewExport"));

  await loadConfig(dom, SAMPLE);

  assert.equal(doc.getElementById("fileName").textContent, "test.json");
  assert.equal(doc.querySelectorAll(".app-row").length, 5);
  assert.equal(doc.querySelectorAll("#presetGrid .preset-card").length, 7);
  assert.match(doc.getElementById("selectionSummary").textContent, /5 \/ 5/);
  assert.equal(doc.getElementById("dirtyBadge").hidden, true);

  const chat = Array.from(doc.querySelectorAll(".app-row")).find(
    (row) => row.dataset.pkg === "com.example.chat"
  );
  assert.ok(chat);
  assert.match(chat.textContent, /黑名单/);
});

test("从零创建空白配置、添加应用并移除", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;

  click(dom, "#newBlankBtn");
  assert.equal(doc.getElementById("workspace").hidden, false);
  assert.equal(doc.getElementById("fileName").textContent, "new-config.json");
  assert.equal(doc.querySelectorAll(".app-row").length, 0);
  assert.match(doc.getElementById("fileMeta").textContent, /0 个已启用应用/);

  doc.getElementById("newAppPkg").value = "com.example.fresh";
  doc.getElementById("newAppMode").value = "whitelist";
  doc.getElementById("addAppBtn").click();
  assert.equal(doc.querySelectorAll(".app-row").length, 1);
  assert.match(doc.querySelector(".app-row").textContent, /com\.example\.fresh/);
  assert.match(doc.querySelector(".app-row").textContent, /白名单/);
  assert.match(doc.getElementById("toast").textContent, /已添加应用/);
  assert.equal(doc.getElementById("dirtyBadge").hidden, false);

  assert.match(doc.getElementById("diffList").textContent, /com\.example\.fresh/);

  doc.querySelector(".app-row").click();
  assert.equal(doc.querySelectorAll(".app-row.selected").length, 1);
  assert.match(doc.getElementById("toast").textContent, /只选中了 com\.example\.fresh/);
  doc.getElementById("removeAppsBtn").click();
  assert.equal(doc.querySelectorAll(".app-row").length, 0);
  assert.match(doc.getElementById("toast").textContent, /已从配置移除 1 个应用/);
});

test("内置名单可快速添加银行金融应用并显示离线名称", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;
  click(dom, "#newBlankBtn");

  const finance = w.HMA_CATALOG.lists.find((list) => list.id === "finance");
  assert.ok(finance);
  assert.ok(finance.packages.includes("com.icbc"));
  assert.ok(w.HMA_CATALOG.lists.find((list) => list.id === "china_apps").packages.includes("com.tencent.mm"));

  doc.getElementById("quickAddCategory").value = "finance";
  doc.getElementById("quickAddBtn").click();
  await tick();
  assert.equal(doc.querySelectorAll(".app-row").length, finance.packages.length);
  assert.equal(doc.querySelectorAll(".app-row.selected").length, finance.packages.length);

  const icbc = Array.from(doc.querySelectorAll(".app-row")).find(
    (row) => row.dataset.pkg === "com.icbc"
  );
  assert.ok(icbc);
  assert.match(icbc.textContent, /中国工商银行/);
  assert.equal(icbc.querySelector(".app-icon-fallback").textContent, "中");

  doc.getElementById("searchInput").value = "工商";
  doc.getElementById("searchInput").dispatchEvent(new w.Event("input", { bubbles: true }));
  assert.equal(doc.querySelectorAll(".app-row").length, 1);

  doc.getElementById("undoBtn").click();
  await tick();
  assert.equal(doc.querySelectorAll(".app-row").length, 0);
});

test("开启联网补全后查询缺失应用名并加载图标地址", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;
  click(dom, "#newBlankBtn");
  doc.getElementById("newAppPkg").value = "com.example.fresh";
  doc.getElementById("addAppBtn").click();

  w.fetch = async (url) => {
    assert.match(String(url), /\/appInfo\?q=com\.example\.fresh/);
    return {
      ok: true,
      json: async () => ({
        items: [
          { packageName: "com.example.other", appName: "Other" },
          { packageName: "com.example.fresh", appName: "示例应用" }
        ]
      })
    };
  };
  doc.getElementById("onlineMetaToggle").checked = true;
  doc.getElementById("onlineMetaToggle").dispatchEvent(new w.Event("change", { bubbles: true }));
  await waitFor(
    () => doc.querySelector(".app-row .app-name")?.textContent === "示例应用",
    "online app name"
  );
  const img = doc.querySelector(".app-row img");
  assert.ok(img);
  assert.match(img.getAttribute("src"), /appIcon\?packageName=com\.example\.fresh/);
});

test("批量添加预设、导出摘要、撤销", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;
  await loadConfig(dom, SAMPLE);

  const detector = cardByTitle(doc, "检测器应用");
  assert.match(detector.textContent, /2 \/ 5/);
  const add = detector.querySelector('button[data-action="add"]');
  add.click();
  await tick();

  assert.match(cardByTitle(doc, "检测器应用").textContent, /5 \/ 5/);
  assert.match(doc.getElementById("toast").textContent, /已更新 3 个应用/);
  assert.equal(doc.getElementById("dirtyBadge").hidden, false);

  assert.equal(doc.querySelectorAll("#diffList .diff-row").length, 3);
  const chips = Array.from(doc.querySelectorAll("#diffList .chip")).map(
    (chip) => chip.textContent
  );
  assert.ok(chips.includes("+detector_apps"));
  const metrics = Array.from(doc.querySelectorAll("#diffSummary .metric strong")).map(
    (node) => node.textContent
  );
  assert.deepEqual(metrics, ["3", "3", "5", "5"]);

  doc.getElementById("undoBtn").click();
  await tick();
  assert.match(cardByTitle(doc, "检测器应用").textContent, /2 \/ 5/);
  assert.equal(doc.getElementById("dirtyBadge").hidden, true);
});

test("白名单应用添加预设会先确认，清空按钮可用", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;
  await loadConfig(dom, SAMPLE);

  const detector = () => cardByTitle(doc, "检测器应用");
  w.confirm = () => false;
  detector().querySelector('button[data-action="add"]').click();
  await tick();
  assert.match(detector().textContent, /2 \/ 5/);

  w.confirm = () => true;
  detector().querySelector('button[data-action="add"]').click();
  await tick();
  assert.match(detector().textContent, /5 \/ 5/);

  doc.getElementById("clearPresetsBtn").click();
  await tick();
  assert.match(detector().textContent, /0 \/ 5/);
});

test("额外设置与额外可见应用可以写入并展示", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;
  await loadConfig(dom, SAMPLE);

  doc.getElementById("extraSettingsPanel").open = true;
  doc.getElementById("esName").value = "adb_enabled";
  doc.getElementById("esValue").value = "0";
  doc.getElementById("esAddBtn").click();
  await tick();
  assert.match(doc.getElementById("extraSettingsTable").textContent, /adb_enabled/);
  assert.match(doc.getElementById("extraSettingsTable").textContent, /5/);

  doc.getElementById("extraAppsPanel").open = true;
  doc.getElementById("eaPackages").value = "com.example.spy";
  doc.getElementById("eaAddBtn").click();
  await tick();
  const text = doc.getElementById("extraAppsTable").textContent;
  assert.match(text, /com\.example\.spy/);
  assert.match(text, /1/);
});

test("标记模板下载与按标记选择应用", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;
  await loadConfig(dom, SAMPLE);

  let downloaded = null;
  w.HTMLAnchorElement.prototype.click = function () {
    downloaded = this.download;
  };

  const nameInput = doc.getElementById("markerName");
  nameInput.value = "__test_marker__";
  nameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  doc.getElementById("makeMarkerBtn").click();
  await tick();
  assert.equal(downloaded, "test.marker.json");
  assert.match(doc.getElementById("toast").textContent, /已生成标记配置/);

  const cfg = JSON.parse(JSON.stringify(SAMPLE));
  cfg.templates["__test_marker__"] = {
    isWhitelist: false,
    appList: ["com.test.placeholder"]
  };
  cfg.scope["com.example.chat"].applyTemplates.push("__test_marker__");
  cfg.scope["com.example.bank"].applyTemplates.push("__test_marker__");

  await loadConfig(dom, cfg, "marked.json");
  nameInput.value = "__test_marker__";
  nameInput.dispatchEvent(new w.Event("input", { bubbles: true }));
  doc.getElementById("selectMarkerBtn").click();
  await tick();

  assert.match(doc.getElementById("selectionSummary").textContent, /2 \/ 5/);
  assert.match(doc.getElementById("toast").textContent, /已按标记选中 2 个应用/);
});

test("模板：新建、编辑、应用到选中和删除", async () => {
  const dom = boot();
  const doc = dom.window.document;
  await loadConfig(dom, SAMPLE);

  doc.getElementById("templatesPanel").open = true;
  doc.getElementById("newAppTemplateName").value = "测试模板";
  doc.getElementById("newAppTemplateMode").value = "blacklist";
  doc.getElementById("createAppTemplateBtn").click();
  await tick();

  assert.match(doc.getElementById("appTemplateList").textContent, /测试模板/);
  assert.ok(doc.querySelector("#tplName"));

  doc.querySelector("#tplNewPackage").value = "com.example.hidden";
  doc.querySelector("#tplAddPackageBtn").click();
  await tick();
  assert.match(doc.getElementById("templateEditorBody").textContent, /com\.example\.hidden/);

  doc.querySelector("#tplApplyBtn").click();
  await tick();
  assert.match(doc.getElementById("toast").textContent, /4/);

  const chat = Array.from(doc.querySelectorAll(".app-row")).find(
    (row) => row.dataset.pkg === "com.example.chat"
  );
  assert.match(chat.textContent, /模板：2/);
  assert.equal(doc.querySelectorAll(".app-row.selected").length, 5);

  doc.getElementById("newSettingsTemplateName").value = "测试设置";
  doc.getElementById("createSettingsTemplateBtn").click();
  await tick();
  doc.querySelector("#tplSettingName").value = "adb_enabled";
  doc.querySelector("#tplSettingValue").value = "0";
  doc.querySelector("#tplSettingAddBtn").click();
  await tick();
  assert.match(doc.getElementById("templateEditorBody").textContent, /adb_enabled/);

  doc.querySelector("#tplApplyBtn").click();
  await tick();
  assert.match(doc.getElementById("toast").textContent, /5/);

  doc.querySelector("#tplDeleteBtn").click();
  await tick();
  assert.doesNotMatch(doc.getElementById("settingsTemplateList").textContent, /测试设置/);
});

test("应用页合并应用与设置预设，点击行只选中单个应用", async () => {
  const dom = boot();
  const doc = dom.window.document;
  await loadConfig(dom, SAMPLE);

  assert.equal(doc.querySelectorAll(".tab").length, 0);
  assert.ok(doc.getElementById("presetGrid"));
  assert.ok(doc.getElementById("settingsPresetGrid"));
  assert.equal(doc.getElementById("extraSettingsPanel").open, false);
  assert.equal(doc.getElementById("templatesPanel").open, false);

  const settingsCard = cardByTitle(doc, "开发者选项");
  assert.ok(settingsCard);
  assert.match(settingsCard.textContent, /全部 1/);
  assert.match(settingsCard.textContent, /已选 1/);
  settingsCard.querySelector('button[data-action="add"]').click();
  await tick();
  assert.match(cardByTitle(doc, "开发者选项").textContent, /5 \/ 5/);
  assert.match(doc.getElementById("toast").textContent, /已更新 4 个应用/);

  doc.getElementById("undoBtn").click();
  await tick();
  assert.match(cardByTitle(doc, "开发者选项").textContent, /1 \/ 5/);

  const reader = Array.from(doc.querySelectorAll(".app-row")).find(
    (row) => row.dataset.pkg === "com.example.reader"
  );
  assert.ok(reader);
  reader.click();
  await tick();
  const selectedRows = doc.querySelectorAll(".app-row.selected");
  assert.equal(selectedRows.length, 1);
  assert.equal(selectedRows[0].dataset.pkg, "com.example.reader");
  assert.match(doc.getElementById("selectionSummary").textContent, /1 \/ 5/);
  assert.match(cardByTitle(doc, "检测器应用").textContent, /已选 0/);
});

test("英文界面、手动语言切换和浏览器语言自动检测", async () => {
  const en = boot("en");
  const enDoc = en.window.document;
  await loadConfig(en, SAMPLE);
  assert.equal(enDoc.querySelector(".app-picker h2").textContent, "Target apps");
  assert.match(enDoc.getElementById("selectionSummary").textContent, /Selected 5 \/ 5 enabled apps/);
  const enCard = cardByTitle(enDoc, "Detector apps");
  assert.ok(enCard);
  assert.match(enDoc.getElementById("langBtn").textContent, /中文/);

  enDoc.getElementById("langBtn").click();
  await tick();
  assert.equal(enDoc.querySelector(".app-picker h2").textContent, "目标应用");
  assert.equal(enDoc.documentElement.lang, "zh-CN");
  assert.match(enDoc.getElementById("langBtn").textContent, /EN/);

  const auto = boot(null, "en-US");
  await loadConfig(auto, SAMPLE);
  assert.equal(auto.window.document.querySelector(".app-picker h2").textContent, "Target apps");
});

test("非法 JSON 会显示错误且不进入编辑器", async () => {
  const dom = boot();
  const w = dom.window;
  const doc = w.document;
  const file = new w.File(["{not json"], "bad.json", { type: "application/json" });
  const event = new w.Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { files: [file] } });
  doc.getElementById("dropzone").dispatchEvent(event);
  await waitFor(() => !doc.getElementById("loadError").hidden, "load error");
  assert.match(doc.getElementById("loadError").textContent, /JSON 解析失败/);
  assert.equal(doc.getElementById("workspace").hidden, true);
});
