"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const C = require("../js/core.js");

const SAMPLE_PATH = path.join(__dirname, "..", "sample", "sample-config.json");

function sample() {
  return JSON.parse(fs.readFileSync(SAMPLE_PATH, "utf8"));
}

test("示例配置通过校验", () => {
  const cfg = sample();
  const result = C.validateConfig(cfg);
  assert.deepEqual(result.errors, []);
  assert.equal(cfg.scope["com.example.chat"].applyPresets.includes("root_apps"), true);
});

test("parseConfig 拒绝非法 JSON 和缺少 scope 的 JSON", () => {
  const bad = C.parseConfig("{not json");
  assert.equal(bad.cfg, null);
  assert.match(bad.errors[0], /JSON 解析失败/);

  const noScope = C.parseConfig(JSON.stringify({ configVersion: 95 }));
  assert.equal(noScope.cfg, null);
  assert.match(noScope.errors[0], /scope/);
});

test("从零创建空配置并添加/移除应用", () => {
  const cfg = C.createEmptyConfig();
  assert.equal(cfg.configVersion, 95);
  assert.deepEqual(cfg.scope, {});
  assert.deepEqual(cfg.templates, {});
  assert.deepEqual(cfg.settingsTemplates, {});

  const validation = C.validateConfig(cfg);
  assert.deepEqual(validation.errors, []);
  assert.match(validation.warnings.join("\n"), /scope 为空/);
  assert.ok(C.parseConfig(JSON.stringify(cfg)).cfg);

  assert.deepEqual(C.addApp(cfg, "  ", false), { ok: false, error: "empty" });
  assert.deepEqual(C.addApp(cfg, "single", false), { ok: false, error: "invalid" });
  assert.deepEqual(C.addApp(cfg, "com.example.fresh", false), {
    ok: true,
    changed: true,
    name: "com.example.fresh"
  });
  assert.deepEqual(cfg.scope["com.example.fresh"], {
    useWhitelist: false,
    excludeSystemApps: true,
    hideInstallationSource: false,
    hideSystemInstallationSource: false,
    excludeTargetInstallationSource: false,
    invertActivityLaunchProtection: false,
    excludeVoldIsolation: false,
    restrictedZygotePermissions: [],
    applyTemplates: [],
    applyPresets: [],
    applySettingTemplates: [],
    applySettingsPresets: [],
    extraSettings: { settingsList: [] },
    extraAppList: [],
    extraOppositeAppList: []
  });
  assert.equal(C.addApp(cfg, "com.example.fresh", true).error, "exists");
  assert.equal(C.addApp(cfg, " com.example.white ", true).name, "com.example.white");
  assert.equal(cfg.scope["com.example.white"].useWhitelist, true);
  assert.equal(
    C.validateConfig(cfg).warnings.some((item) => /scope 为空/.test(item)),
    false
  );
  assert.equal(C.setPreset(cfg, ["com.example.fresh"], "detector_apps", "add"), 1);
  assert.deepEqual(C.removeApp(cfg, "com.example.fresh"), {
    ok: true,
    changed: true,
    name: "com.example.fresh"
  });
  assert.equal(cfg.scope["com.example.fresh"], undefined);
  assert.equal(C.removeApp(cfg, "com.example.fresh").error, "missing");

  const another = C.createEmptyConfig();
  another.scope["com.example.isolated"] = {};
  assert.deepEqual(cfg.scope["com.example.isolated"], undefined);
});

test("批量添加应用会去重、跳过已有并报告无效包名", () => {
  const cfg = C.createEmptyConfig();
  const result = C.addApps(
    cfg,
    ["com.example.a", "com.example.a", "bad name", "com.example.b", " com.example.a "],
    false
  );
  assert.equal(result.ok, true);
  assert.equal(result.changed, 2);
  assert.deepEqual(result.added, ["com.example.a", "com.example.b"]);
  assert.deepEqual(result.invalid, ["bad name"]);
  assert.deepEqual(result.skipped, []);
  assert.equal(cfg.scope["com.example.a"].useWhitelist, false);

  const again = C.addApps(cfg, ["com.example.a", "com.example.c"], true);
  assert.deepEqual(again.added, ["com.example.c"]);
  assert.deepEqual(again.skipped, ["com.example.a"]);
  assert.equal(cfg.scope["com.example.c"].useWhitelist, true);

  const broken = C.addApps({}, ["com.example.a"]);
  assert.equal(broken.ok, false);
  assert.equal(broken.error, "config");
});

test("给全部应用添加 detector_apps 且可重复执行", () => {
  const cfg = sample();
  const apps = Object.keys(cfg.scope);
  const missing = apps.filter(
    (pkg) => !cfg.scope[pkg].applyPresets.includes("detector_apps")
  );
  assert.equal(missing.length, 3);
  const changed = C.setPreset(cfg, apps, "detector_apps", "add");
  assert.equal(changed, missing.length);

  apps.forEach((pkg) => {
    assert.equal(cfg.scope[pkg].applyPresets.includes("detector_apps"), true);
  });

  const again = C.setPreset(cfg, apps, "detector_apps", "add");
  assert.equal(again, 0);
});

test("删除预设后只移除目标 ID，其它预设保留", () => {
  const cfg = sample();
  const apps = Object.keys(cfg.scope);
  C.setPreset(cfg, apps, "detector_apps", "add");
  const changed = C.setPreset(cfg, apps, "detector_apps", "remove");
  assert.equal(changed, apps.length);
  apps.forEach((pkg) => {
    assert.equal(cfg.scope[pkg].applyPresets.includes("detector_apps"), false);
  });
  assert.deepEqual(cfg.scope["com.example.chat"].applyPresets, ["root_apps", "xposed"]);
});

test("设置预设增删", () => {
  const cfg = sample();
  const apps = Object.keys(cfg.scope);
  assert.equal(C.setSettingsPreset(cfg, apps, "dev_options", "add"), 4);
  assert.equal(C.setSettingsPreset(cfg, apps, "dev_options", "add"), 0);
  assert.equal(C.setSettingsPreset(cfg, apps, "dev_options", "remove"), apps.length);
  assert.deepEqual(cfg.scope["com.example.reader"].applySettingsPresets, []);
});

test("清空应用预设、设置预设和额外设置", () => {
  const cfg = sample();
  const apps = Object.keys(cfg.scope);
  assert.equal(C.clearPresets(cfg, apps, "applyPresets"), 4);
  apps.forEach((pkg) => assert.deepEqual(cfg.scope[pkg].applyPresets, []));
  assert.equal(C.clearPresets(cfg, apps, "applyPresets"), 0);

  C.setSettingsPreset(cfg, apps, "input_method", "add");
  assert.equal(C.clearPresets(cfg, apps, "applySettingsPresets"), apps.length);
  apps.forEach((pkg) => assert.deepEqual(cfg.scope[pkg].applySettingsPresets, []));

  assert.equal(C.clearExtraSettings(cfg, ["com.example.bank"]), 1);
  assert.deepEqual(C.getExtraSettings(cfg.scope["com.example.bank"]), []);
});

test("额外设置：添加、替换同名同库、删除、null/空字符串", () => {
  const cfg = sample();
  const pkgs = ["com.example.chat"];

  assert.equal(
    C.addExtraSetting(cfg, pkgs, {
      name: "adb_enabled",
      value: "0",
      database: "global"
    }),
    1
  );
  assert.equal(
    C.addExtraSetting(cfg, pkgs, {
      name: "adb_enabled",
      value: "0",
      database: "global"
    }),
    0
  );
  assert.equal(
    C.addExtraSetting(cfg, pkgs, {
      name: "adb_enabled",
      value: "1",
      database: "global"
    }),
    1
  );
  assert.equal(
    C.addExtraSetting(cfg, pkgs, {
      name: "enabled_accessibility_services",
      value: null,
      database: "secure"
    }),
    1
  );
  assert.equal(
    C.addExtraSetting(cfg, pkgs, {
      name: "empty_value",
      value: "",
      database: "global"
    }),
    1
  );

  const settings = C.getExtraSettings(cfg.scope["com.example.chat"]);
  assert.equal(settings.length, 3);
  assert.equal(settings.find((x) => x.name === "adb_enabled").value, "1");
  assert.equal(settings.find((x) => x.name === "enabled_accessibility_services").value, null);
  assert.equal(settings.find((x) => x.name === "empty_value").value, "");

  assert.equal(C.removeExtraSetting(cfg, pkgs, "adb_enabled", "global"), 1);
  assert.equal(C.removeExtraSetting(cfg, pkgs, "adb_enabled", "global"), 0);
  assert.equal(C.getExtraSettings(cfg.scope["com.example.chat"]).length, 2);
});

test("额外应用：黑名单 / 白名单的可见和不可见字段映射", () => {
  const cfg = sample();

  // 黑名单的额外可见 -> extraOppositeAppList
  C.setExtraApp(cfg, ["com.example.chat"], "com.example.visible2", true, "add");
  assert.equal(
    cfg.scope["com.example.chat"].extraOppositeAppList.includes("com.example.visible2"),
    true
  );
  assert.equal(cfg.scope["com.example.chat"].extraAppList.includes("com.example.visible2"), false);

  // 黑名单的额外不可见 -> extraAppList
  C.setExtraApp(cfg, ["com.example.chat"], "com.example.hidden", false, "add");
  assert.equal(cfg.scope["com.example.chat"].extraAppList.includes("com.example.hidden"), true);

  // 白名单的额外可见 -> extraAppList
  C.setExtraApp(cfg, ["com.example.reader"], "com.example.visible3", true, "add");
  assert.equal(cfg.scope["com.example.reader"].extraAppList.includes("com.example.visible3"), true);

  // 白名单的额外不可见 -> extraOppositeAppList
  C.setExtraApp(cfg, ["com.example.reader"], "com.example.hidden2", false, "add");
  assert.equal(
    cfg.scope["com.example.reader"].extraOppositeAppList.includes("com.example.hidden2"),
    true
  );

  assert.equal(C.clearExtraApps(cfg, ["com.example.chat"]), 1);
  assert.deepEqual(cfg.scope["com.example.chat"].extraAppList, []);
  assert.deepEqual(cfg.scope["com.example.chat"].extraOppositeAppList, []);
});

test("标记模板：创建、查找、移除", () => {
  const cfg = sample();
  const created = C.createMarker(cfg, "__test_marker__", "com.test.placeholder");
  assert.equal(created.status, "created");
  assert.equal(cfg.templates["__test_marker__"].isWhitelist, false);
  assert.deepEqual(cfg.templates["__test_marker__"].appList, ["com.test.placeholder"]);

  cfg.scope["com.example.chat"].applyTemplates.push("__test_marker__");
  cfg.scope["com.example.bank"].applyTemplates.push("__test_marker__");
  assert.deepEqual(C.findMarkerApps(cfg, "__test_marker__"), [
    "com.example.chat",
    "com.example.bank"
  ]);

  const removed = C.removeMarker(cfg, "__test_marker__", "com.test.placeholder");
  assert.equal(removed.removedRefs, 2);
  assert.equal(removed.deletedTemplate, true);
  assert.equal(cfg.templates["__test_marker__"], undefined);
  assert.deepEqual(cfg.scope["com.example.chat"].applyTemplates, ["工作模板"]);
});

test("已存在的同名模板不会被覆盖", () => {
  const cfg = sample();
  const result = C.createMarker(cfg, "工作模板", "com.test.placeholder");
  assert.equal(result.status, "existing");
  assert.equal(result.changed, false);
  assert.deepEqual(cfg.templates["工作模板"].appList, ["com.example.tool", "com.example.spy"]);
});

test("同名白名单模板会被拒绝", () => {
  const cfg = sample();
  cfg.templates["白名单"] = { isWhitelist: true, appList: ["com.example.chat"] };
  const result = C.createMarker(cfg, "白名单", "com.test.placeholder");
  assert.equal(result.status, "existing-whitelist");
  assert.equal(result.changed, false);
  assert.equal(cfg.templates["白名单"].isWhitelist, true);
});

test("应用模板：创建、编辑、应用、改名、改模式、删除", () => {
  const cfg = sample();
  assert.equal(C.createAppTemplate(cfg, "测试模板", false).ok, true);
  assert.equal(C.createAppTemplate(cfg, "测试模板", false).error, "exists");
  assert.equal(C.createAppTemplate(cfg, "  ", false).error, "empty");

  assert.equal(
    C.addAppTemplatePackages(cfg, "测试模板", ["com.example.a", "com.example.b", "com.example.a"]).changed,
    2
  );
  assert.deepEqual(cfg.templates["测试模板"].appList, ["com.example.a", "com.example.b"]);
  assert.equal(C.removeAppTemplatePackage(cfg, "测试模板", "com.example.a").changed, true);
  assert.deepEqual(cfg.templates["测试模板"].appList, ["com.example.b"]);

  const applied = C.applyAppTemplate(cfg, Object.keys(cfg.scope), "测试模板", "add");
  assert.equal(applied.changed, 4);
  assert.equal(applied.skipped, 1);
  assert.equal(cfg.scope["com.example.chat"].applyTemplates.includes("测试模板"), true);
  assert.equal(cfg.scope["com.example.reader"].applyTemplates.includes("测试模板"), false);

  assert.equal(
    C.applyAppTemplate(cfg, Object.keys(cfg.scope), "测试模板", "remove").changed,
    4
  );

  C.applyAppTemplate(cfg, ["com.example.chat"], "测试模板", "add");
  const renamed = C.renameAppTemplate(cfg, "测试模板", "改名模板");
  assert.equal(renamed.ok, true);
  assert.equal(renamed.refs, 1);
  assert.equal(cfg.scope["com.example.chat"].applyTemplates.includes("改名模板"), true);
  assert.equal(cfg.templates["测试模板"], undefined);

  const mode = C.setAppTemplateMode(cfg, "改名模板", true);
  assert.equal(mode.removed, 1);
  assert.equal(cfg.scope["com.example.chat"].applyTemplates.includes("改名模板"), false);

  C.applyAppTemplate(cfg, ["com.example.reader"], "改名模板", "add");
  const deleted = C.deleteAppTemplate(cfg, "改名模板");
  assert.equal(deleted.refs, 1);
  assert.equal(cfg.templates["改名模板"], undefined);
});

test("设置模板：创建、编辑设置项、应用、改名、删除", () => {
  const cfg = sample();
  assert.equal(C.createSettingsTemplate(cfg, "测试设置").ok, true);
  assert.equal(C.createSettingsTemplate(cfg, "测试设置").error, "exists");

  assert.equal(
    C.addSettingsTemplateItem(cfg, "测试设置", {
      name: "adb_enabled",
      value: "0",
      database: "global"
    }).changed,
    true
  );
  assert.equal(
    C.addSettingsTemplateItem(cfg, "测试设置", {
      name: "adb_enabled",
      value: "1",
      database: "global"
    }).changed,
    true
  );
  assert.equal(C.listSettingsTemplates(cfg).find((x) => x.name === "测试设置").items[0].value, "1");

  const applied = C.applySettingsTemplate(cfg, Object.keys(cfg.scope), "测试设置", "add");
  assert.equal(applied.changed, Object.keys(cfg.scope).length);
  assert.equal(
    cfg.scope["com.example.reader"].applySettingTemplates.includes("测试设置"),
    true
  );

  const renamed = C.renameSettingsTemplate(cfg, "测试设置", "改名设置");
  assert.equal(renamed.refs, Object.keys(cfg.scope).length);
  assert.equal(
    cfg.scope["com.example.reader"].applySettingTemplates.includes("改名设置"),
    true
  );

  assert.equal(C.removeSettingsTemplateItem(cfg, "改名设置", "adb_enabled", "global").changed, true);
  assert.deepEqual(cfg.settingsTemplates["改名设置"].settingsList, []);

  const deleted = C.deleteSettingsTemplate(cfg, "改名设置");
  assert.equal(deleted.refs, Object.keys(cfg.scope).length);
  assert.equal(cfg.settingsTemplates["改名设置"], undefined);
});

test("templateOptions 统计应用数量", () => {
  const cfg = sample();
  const options = C.templateOptions(cfg);
  const work = options.find((x) => x.name === "工作模板");
  assert.equal(work.isWhitelist, false);
  assert.equal(work.applied, 1);
});

test("diff 能识别预设变化并生成变更标签", () => {
  const original = sample();
  const current = C.clone(original);
  C.setPreset(current, ["com.example.chat"], "detector_apps", "add");
  C.setPreset(current, ["com.example.bank"], "root_apps", "remove");

  const diff = C.diffConfigs(original, current);
  assert.equal(diff.changedApps, 2);
  const chat = diff.apps.find((x) => x.package === "com.example.chat");
  assert.deepEqual(
    C.describeFieldChange(
      "applyPresets",
      chat.fields.applyPresets.before,
      chat.fields.applyPresets.after
    ),
    ["+detector_apps"]
  );
  const bank = diff.apps.find((x) => x.package === "com.example.bank");
  assert.deepEqual(
    C.describeFieldChange(
      "applyPresets",
      bank.fields.applyPresets.before,
      bank.fields.applyPresets.after
    ),
    ["-root_apps"]
  );
});

test("导出文件名与格式化 JSON 往返", () => {
  const cfg = sample();
  assert.equal(C.buildExportName("HMA-OSS_config_2026-12-12_01.41.25.json"), "HMA-OSS_config_2026-12-12_01.41.25.edited.json");
  assert.equal(C.buildMarkerName("config.json"), "config.marker.json");

  const text = C.serialize(cfg, false);
  assert.equal(text.includes("\n"), true);
  const roundtrip = JSON.parse(text);
  assert.deepEqual(roundtrip, cfg);

  const pretty = C.serialize(cfg, true);
  assert.equal(pretty.includes("\n  \"configVersion\""), true);
});

test("英文校验消息和模式变更标签", () => {
  const empty = C.validateConfig({ configVersion: 95, scope: {} }, "en");
  assert.equal(empty.warnings[0], "scope is empty: no apps have hiding enabled");

  const cfg = sample();
  cfg.configVersion = 90;
  const result = C.validateConfig(cfg, "en");
  assert.equal(
    result.warnings.some((w) => w.includes("Config version is 90")),
    true
  );
  assert.deepEqual(C.describeFieldChange("useWhitelist", false, true, "en"), [
    "~blacklist → whitelist"
  ]);
});

test("校验会提示未知预设、空模板和重复项", () => {
  const cfg = sample();
  cfg.scope["com.example.chat"].applyPresets.push("new_future_preset");
  cfg.templates["空模板"] = { isWhitelist: false, appList: [] };
  cfg.scope["com.example.chat"].extraAppList = ["a", "a"];

  const result = C.validateConfig(cfg);
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.some((w) => w.includes("未知应用预设")), true);
  assert.equal(result.warnings.some((w) => w.includes("appList 为空")), true);
  assert.equal(result.warnings.some((w) => w.includes("重复项")), true);
});
