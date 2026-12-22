/*
 * Core logic for the HMA-OSS Preset Editor.
 *
 * No DOM, no network. Loadable in the browser as window.HMACore or in Node
 * via require(). Everything works on a plain JsonConfig-shaped object.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.HMACore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var KNOWN_CONFIG_VERSION = 95;
  var DEFAULT_MARKER_NAME = "__hma_preset_targets__";
  var DEFAULT_PLACEHOLDER = "com.hma.preset.targets.placeholder";

  var APP_PRESETS = [
    {
      id: "detector_apps",
      zh: "检测器应用",
      en: "Detector apps",
      desc: "检测 Root、Zygisk、应用列表的检测器与完整性检查工具。",
      descEn: "Detects Root, Zygisk and the app list; also integrity checkers."
    },
    {
      id: "root_apps",
      zh: "Root 管理器 / Root 应用",
      en: "Root apps",
      desc: "Magisk、KernelSU、Root 管理器、内核调校等。",
      descEn: "Magisk, KernelSU, root managers, kernel tweakers and similar."
    },
    {
      id: "xposed",
      zh: "LSPosed / Xposed 模块",
      en: "Xposed modules",
      desc: "LSPosed、LSPatch 以及各类 Xposed 模块（含 HMA-OSS 自身）。",
      descEn: "LSPosed, LSPatch and Xposed modules (including HMA-OSS itself)."
    },
    {
      id: "sus_apps",
      zh: "可疑应用",
      en: "Suspicious apps",
      desc: "终端、文件管理器、远程控制、抓包等可能被风控关注的应用。",
      descEn: "Terminals, file managers, remote-control and packet-capture apps that may attract risk checks."
    },
    {
      id: "shizuku_dhizuku",
      zh: "Shizuku / Dhizuku",
      en: "Shizuku apps",
      desc: "Shizuku、Dhizuku 以及使用它们提权的应用。",
      descEn: "Shizuku, Dhizuku and apps that use them for elevated access."
    },
    {
      id: "custom_rom",
      zh: "自定义 ROM 应用",
      en: "Custom ROM apps",
      desc: "LineageOS、CalyxOS、AOSPA 等 ROM 自带应用与覆盖层。",
      descEn: "Apps and overlays shipped by LineageOS, CalyxOS, AOSPA and similar ROMs."
    },
    {
      id: "accessibility_apps",
      zh: "无障碍应用",
      en: "Accessibility apps",
      desc: "声明了无障碍服务的应用（由 HMA-OSS 动态识别）。",
      descEn: "Apps that declare an accessibility service (detected dynamically by HMA-OSS)."
    }
  ];

  var SETTINGS_PRESETS = [
    {
      id: "dev_options",
      zh: "开发者选项",
      en: "Developer options",
      desc: "伪装 ADB、开发者选项、无线调试等设置项为关闭。",
      descEn: "Spoofs ADB, developer options and wireless debugging as off."
    },
    {
      id: "accessibility",
      zh: "无障碍功能",
      en: "Accessibility",
      desc: "伪装无障碍总开关与已启用服务列表。",
      descEn: "Spoofs the accessibility toggle and enabled-service list."
    },
    {
      id: "input_method",
      zh: "输入法",
      en: "Input method",
      desc: "伪装默认输入法与 TTS 为 Google 组件，并清空输入法列表。",
      descEn: "Spoofs the default input method and TTS as Google components and clears the IME list."
    }
  ];

  var LIST_FIELDS = [
    "applyPresets",
    "applySettingsPresets",
    "applyTemplates",
    "applySettingTemplates",
    "extraAppList",
    "extraOppositeAppList"
  ];

  var DATABASES = ["global", "secure", "system"];

  function isObj(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function uniq(list) {
    var seen = new Set();
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (seen.has(item)) continue;
      seen.add(item);
      out.push(item);
    }
    return out;
  }

  function sameArray(a, b) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  function presetMeta(id) {
    for (var i = 0; i < APP_PRESETS.length; i++) {
      if (APP_PRESETS[i].id === id) return APP_PRESETS[i];
    }
    return null;
  }

  function settingsPresetMeta(id) {
    for (var i = 0; i < SETTINGS_PRESETS.length; i++) {
      if (SETTINGS_PRESETS[i].id === id) return SETTINGS_PRESETS[i];
    }
    return null;
  }

  function getExtraSettings(appConfig) {
    if (!isObj(appConfig) || !isObj(appConfig.extraSettings)) return [];
    var list = appConfig.extraSettings.settingsList;
    if (!Array.isArray(list)) return [];
    return list.filter(isObj);
  }

  function ensureExtraSettings(appConfig) {
    if (!isObj(appConfig.extraSettings)) {
      appConfig.extraSettings = { settingsList: [] };
    }
    if (!Array.isArray(appConfig.extraSettings.settingsList)) {
      appConfig.extraSettings.settingsList = [];
    }
    return appConfig.extraSettings;
  }

  function normalizeSetting(item) {
    var database = item && DATABASES.indexOf(item.database) >= 0 ? item.database : "global";
    return {
      name: item && item.name != null ? String(item.name).trim() : "",
      value: item && item.value !== undefined ? item.value : null,
      database: database,
      connectToHook: !!(item && item.connectToHook)
    };
  }

  function settingKey(item) {
    var norm = normalizeSetting(item);
    return norm.name + "\u0000" + norm.database;
  }

  function sameSetting(a, b) {
    var na = normalizeSetting(a);
    var nb = normalizeSetting(b);
    return (
      na.name === nb.name &&
      na.value === nb.value &&
      na.database === nb.database &&
      na.connectToHook === nb.connectToHook
    );
  }

  function sameSettingList(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (!sameSetting(a[i], b[i])) return false;
    }
    return true;
  }

  function extraFieldFor(appConfig, visible) {
    var isWhitelist = !!(appConfig && appConfig.useWhitelist);
    if (visible) return isWhitelist ? "extraAppList" : "extraOppositeAppList";
    return isWhitelist ? "extraOppositeAppList" : "extraAppList";
  }

  function getApps(cfg) {
    var scope = isObj(cfg) && isObj(cfg.scope) ? cfg.scope : {};
    return Object.keys(scope).map(function (pkg) {
      var ac = scope[pkg];
      return {
        package: pkg,
        useWhitelist: !!ac.useWhitelist,
        mode: ac.useWhitelist ? "whitelist" : "blacklist",
        presets: uniq(asArray(ac.applyPresets)),
        settingsPresets: uniq(asArray(ac.applySettingsPresets)),
        templates: uniq(asArray(ac.applyTemplates)),
        extraAppList: uniq(asArray(ac.extraAppList)),
        extraOppositeAppList: uniq(asArray(ac.extraOppositeAppList)),
        extraSettings: getExtraSettings(ac)
      };
    });
  }

  var MESSAGES = {
    zh: {
      "err.root": "根节点不是 JSON 对象",
      "err.scope": "缺少 scope 对象，这不像 HMA-OSS 配置",
      "warn.versionType": "configVersion 不是数字；HMA-OSS 可能会拒绝或迁移失败",
      "warn.version": "配置版本为 {version}，本工具按 {known} 测试；结构可能略有差异",
      "warn.emptyScope": "scope 为空：没有已启用隐藏的应用",
      "err.appNotObject": "scope[{pkg}] 不是对象",
      "err.fieldNotArray": "scope[{pkg}].{field} 不是数组",
      "err.extraNotObject": "scope[{pkg}].extraSettings 不是对象",
      "err.extraListNotArray": "scope[{pkg}].extraSettings.settingsList 不是数组",
      "warn.dupPresets": "scope[{pkg}].applyPresets 有重复项：{id}",
      "warn.unknownPreset": "scope[{pkg}] 使用了未知应用预设 {id}；HMA-OSS 保存时可能会丢弃",
      "warn.dupSettingsPresets": "scope[{pkg}].applySettingsPresets 有重复项：{id}",
      "warn.unknownSettingsPreset": "scope[{pkg}] 使用了未知设置预设 {id}；HMA-OSS 保存时可能会丢弃",
      "warn.dupField": "scope[{pkg}].{field} 有重复项",
      "warn.missingTemplate": "scope[{pkg}] 引用了不存在的应用模板 {name}；HMA-OSS 会移除这个引用",
      "warn.templateMode": "scope[{pkg}] 应用了模式不匹配的模板 {name}（黑/白名单不一致）",
      "warn.missingSettingsTemplate": "scope[{pkg}] 引用了不存在的设置模板 {name}",
      "err.templateNotObject": "templates[{name}] 不是对象",
      "err.templateList": "templates[{name}].appList 不是数组",
      "warn.emptyTemplate": "应用模板 {name} 的 appList 为空；HMA-OSS 导出/保存时会自动删除空模板",
      "warn.dupTemplate": "应用模板 {name} 的 appList 有重复项",
      "err.settingsTemplateNotObject": "settingsTemplates[{name}] 不是对象",
      "err.settingsTemplateList": "settingsTemplates[{name}].settingsList 不是数组",
      "warn.emptySettingsTemplate": "设置模板 {name} 的 settingsList 为空；HMA-OSS 导出/保存时会自动删除",
      "err.defaultConfig": "defaultConfig 不是对象或 null",
      "err.ignored": "ignoredPackagesForPresets 不是数组",
      "err.jsonParse": "JSON 解析失败：{msg}",
      "mode.whitelist": "白名单",
      "mode.blacklist": "黑名单",
      "mode.arrow": "{before} → {after}"
    },
    en: {
      "err.root": "Root is not a JSON object",
      "err.scope": "Missing scope object; this does not look like an HMA-OSS config",
      "warn.versionType": "configVersion is not a number; HMA-OSS may reject or fail to migrate it",
      "warn.version": "Config version is {version}; this tool is tested with {known}. The structure may differ slightly",
      "warn.emptyScope": "scope is empty: no apps have hiding enabled",
      "err.appNotObject": "scope[{pkg}] is not an object",
      "err.fieldNotArray": "scope[{pkg}].{field} is not an array",
      "err.extraNotObject": "scope[{pkg}].extraSettings is not an object",
      "err.extraListNotArray": "scope[{pkg}].extraSettings.settingsList is not an array",
      "warn.dupPresets": "scope[{pkg}].applyPresets has a duplicate: {id}",
      "warn.unknownPreset": "scope[{pkg}] uses unknown app preset {id}; HMA-OSS may drop it on save",
      "warn.dupSettingsPresets": "scope[{pkg}].applySettingsPresets has a duplicate: {id}",
      "warn.unknownSettingsPreset": "scope[{pkg}] uses unknown settings preset {id}; HMA-OSS may drop it on save",
      "warn.dupField": "scope[{pkg}].{field} has duplicates",
      "warn.missingTemplate": "scope[{pkg}] references missing app template {name}; HMA-OSS will remove the reference",
      "warn.templateMode": "scope[{pkg}] applies template {name} with a mismatched mode (blacklist/whitelist)",
      "warn.missingSettingsTemplate": "scope[{pkg}] references missing settings template {name}",
      "err.templateNotObject": "templates[{name}] is not an object",
      "err.templateList": "templates[{name}].appList is not an array",
      "warn.emptyTemplate": "App template {name} has an empty appList; HMA-OSS removes empty templates on export/save",
      "warn.dupTemplate": "App template {name} has a duplicate appList entry",
      "err.settingsTemplateNotObject": "settingsTemplates[{name}] is not an object",
      "err.settingsTemplateList": "settingsTemplates[{name}].settingsList is not an array",
      "warn.emptySettingsTemplate": "Settings template {name} has an empty settingsList; HMA-OSS removes it on export/save",
      "err.defaultConfig": "defaultConfig is not an object or null",
      "err.ignored": "ignoredPackagesForPresets is not an array",
      "err.jsonParse": "JSON parse failed: {msg}",
      "mode.whitelist": "whitelist",
      "mode.blacklist": "blacklist",
      "mode.arrow": "{before} → {after}"
    }
  };

  function makeT(lang) {
    var table = MESSAGES[lang] || MESSAGES.zh;
    return function (key, vars) {
      var text = table[key] !== undefined ? table[key] : MESSAGES.zh[key];
      if (text === undefined) text = key;
      if (vars) {
        Object.keys(vars).forEach(function (name) {
          text = text.split("{" + name + "}").join(String(vars[name]));
        });
      }
      return text;
    };
  }

  function validateConfig(cfg, lang) {
    var t = makeT(lang || "zh");
    var errors = [];
    var warnings = [];

    if (!isObj(cfg)) {
      return { errors: [t("err.root")], warnings: warnings };
    }
    if (!isObj(cfg.scope)) {
      errors.push(t("err.scope"));
    }
    if (typeof cfg.configVersion !== "number") {
      warnings.push(t("warn.versionType"));
    } else if (cfg.configVersion !== KNOWN_CONFIG_VERSION) {
      warnings.push(
        t("warn.version", { version: cfg.configVersion, known: KNOWN_CONFIG_VERSION })
      );
    }

    var templates = isObj(cfg.templates) ? cfg.templates : {};
    var settingsTemplates = isObj(cfg.settingsTemplates) ? cfg.settingsTemplates : {};
    var scope = isObj(cfg.scope) ? cfg.scope : {};
    var pkgNames = Object.keys(scope);

    if (!pkgNames.length) {
      warnings.push(t("warn.emptyScope"));
    }

    pkgNames.forEach(function (pkg) {
      var ac = scope[pkg];
      if (!isObj(ac)) {
        errors.push(t("err.appNotObject", { pkg: pkg }));
        return;
      }
      LIST_FIELDS.forEach(function (field) {
        if (ac[field] !== undefined && !Array.isArray(ac[field])) {
          errors.push(t("err.fieldNotArray", { pkg: pkg, field: field }));
        }
      });
      if (ac.extraSettings !== undefined) {
        if (!isObj(ac.extraSettings)) {
          errors.push(t("err.extraNotObject", { pkg: pkg }));
        } else if (
          ac.extraSettings.settingsList !== undefined &&
          !Array.isArray(ac.extraSettings.settingsList)
        ) {
          errors.push(t("err.extraListNotArray", { pkg: pkg }));
        }
      }

      var presets = asArray(ac.applyPresets);
      var seen = new Set();
      presets.forEach(function (id) {
        if (seen.has(id)) warnings.push(t("warn.dupPresets", { pkg: pkg, id: id }));
        seen.add(id);
        if (!presetMeta(id)) {
          warnings.push(t("warn.unknownPreset", { pkg: pkg, id: id }));
        }
      });

      var settingsPresets = asArray(ac.applySettingsPresets);
      var seenSettings = new Set();
      settingsPresets.forEach(function (id) {
        if (seenSettings.has(id)) {
          warnings.push(t("warn.dupSettingsPresets", { pkg: pkg, id: id }));
        }
        seenSettings.add(id);
        if (!settingsPresetMeta(id)) {
          warnings.push(t("warn.unknownSettingsPreset", { pkg: pkg, id: id }));
        }
      });

      ["applyTemplates", "extraAppList", "extraOppositeAppList"].forEach(function (field) {
        var values = asArray(ac[field]);
        if (uniq(values).length !== values.length) {
          warnings.push(t("warn.dupField", { pkg: pkg, field: field }));
        }
      });

      asArray(ac.applyTemplates).forEach(function (name) {
        if (!isObj(templates[name])) {
          warnings.push(t("warn.missingTemplate", { pkg: pkg, name: name }));
        } else if (!!templates[name].isWhitelist !== !!ac.useWhitelist) {
          warnings.push(t("warn.templateMode", { pkg: pkg, name: name }));
        }
      });

      asArray(ac.applySettingTemplates).forEach(function (name) {
        if (!isObj(settingsTemplates[name])) {
          warnings.push(t("warn.missingSettingsTemplate", { pkg: pkg, name: name }));
        }
      });
    });

    Object.keys(templates).forEach(function (name) {
      var template = templates[name];
      if (!isObj(template)) {
        errors.push(t("err.templateNotObject", { name: name }));
        return;
      }
      if (!Array.isArray(template.appList)) {
        errors.push(t("err.templateList", { name: name }));
        return;
      }
      if (!template.appList.length) {
        warnings.push(t("warn.emptyTemplate", { name: name }));
      }
      if (uniq(template.appList).length !== template.appList.length) {
        warnings.push(t("warn.dupTemplate", { name: name }));
      }
    });

    Object.keys(settingsTemplates).forEach(function (name) {
      var template = settingsTemplates[name];
      if (!isObj(template)) {
        errors.push(t("err.settingsTemplateNotObject", { name: name }));
      } else if (!Array.isArray(template.settingsList)) {
        errors.push(t("err.settingsTemplateList", { name: name }));
      } else if (!template.settingsList.length) {
        warnings.push(t("warn.emptySettingsTemplate", { name: name }));
      }
    });

    if (cfg.defaultConfig !== undefined && cfg.defaultConfig !== null && !isObj(cfg.defaultConfig)) {
      errors.push(t("err.defaultConfig"));
    }
    if (
      cfg.ignoredPackagesForPresets !== undefined &&
      !Array.isArray(cfg.ignoredPackagesForPresets)
    ) {
      errors.push(t("err.ignored"));
    }

    return { errors: errors, warnings: warnings };
  }

  function parseConfig(text, lang) {
    var t = makeT(lang || "zh");
    var cfg;
    try {
      cfg = JSON.parse(text);
    } catch (cause) {
      return { cfg: null, errors: [t("err.jsonParse", { msg: cause.message })], warnings: [] };
    }
    var result = validateConfig(cfg, lang);
    return { cfg: result.errors.length ? null : cfg, errors: result.errors, warnings: result.warnings };
  }

  function createEmptyConfig() {
    return {
      configVersion: KNOWN_CONFIG_VERSION,
      detailLog: false,
      errorOnlyLog: false,
      maxLogSize: 512,
      forceMountData: true,
      disableActivityLaunchProtection: false,
      altAppDataIsolation: false,
      altVoldAppDataIsolation: false,
      skipSystemAppDataIsolation: true,
      defaultConfig: null,
      ignoredPackagesForPresets: [],
      templates: {},
      settingsTemplates: {},
      disabledHooks: [],
      scope: {}
    };
  }

  function createAppConfig(useWhitelist) {
    return {
      useWhitelist: !!useWhitelist,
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
    };
  }

  function isValidPackageName(name) {
    return /^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+$/.test(name);
  }

  function addApp(cfg, packageName, useWhitelist) {
    if (!isObj(cfg) || !isObj(cfg.scope)) {
      return { ok: false, error: "config" };
    }
    var pkg = packageName == null ? "" : String(packageName).trim();
    if (!pkg) return { ok: false, error: "empty" };
    if (!isValidPackageName(pkg)) return { ok: false, error: "invalid" };
    if (Object.prototype.hasOwnProperty.call(cfg.scope, pkg)) {
      return { ok: false, error: "exists" };
    }
    cfg.scope[pkg] = createAppConfig(useWhitelist);
    return { ok: true, changed: true, name: pkg };
  }

  function addApps(cfg, packageNames, useWhitelist) {
    var result = { ok: true, changed: 0, added: [], skipped: [], invalid: [] };
    if (!isObj(cfg) || !isObj(cfg.scope)) {
      result.ok = false;
      result.error = "config";
      return result;
    }
    var seen = new Set();
    asArray(packageNames).forEach(function (value) {
      var pkg = value == null ? "" : String(value).trim();
      if (!pkg || seen.has(pkg)) return;
      seen.add(pkg);
      if (!isValidPackageName(pkg)) {
        result.invalid.push(pkg);
        return;
      }
      if (Object.prototype.hasOwnProperty.call(cfg.scope, pkg)) {
        result.skipped.push(pkg);
        return;
      }
      cfg.scope[pkg] = createAppConfig(useWhitelist);
      result.added.push(pkg);
    });
    result.changed = result.added.length;
    return result;
  }

  function removeApp(cfg, packageName) {
    if (!isObj(cfg) || !isObj(cfg.scope)) {
      return { ok: false, error: "config" };
    }
    var pkg = packageName == null ? "" : String(packageName).trim();
    if (!pkg || !Object.prototype.hasOwnProperty.call(cfg.scope, pkg)) {
      return { ok: false, error: "missing" };
    }
    delete cfg.scope[pkg];
    return { ok: true, changed: true, name: pkg };
  }

  function setPreset(cfg, packages, presetId, action, field) {
    var targetField = field || "applyPresets";
    var changed = 0;
    packages.forEach(function (pkg) {
      var ac = isObj(cfg.scope) ? cfg.scope[pkg] : null;
      if (!isObj(ac)) return;
      var before = uniq(asArray(ac[targetField]));
      var after;
      if (action === "add") {
        after = uniq(before.concat([presetId]));
      } else if (action === "remove") {
        after = before.filter(function (id) {
          return id !== presetId;
        });
      } else if (action === "set") {
        after = [presetId];
      } else {
        return;
      }
      if (!sameArray(before, after)) {
        ac[targetField] = after;
        changed++;
      }
    });
    return changed;
  }

  function setSettingsPreset(cfg, packages, presetId, action) {
    return setPreset(cfg, packages, presetId, action, "applySettingsPresets");
  }

  function clearPresets(cfg, packages, field) {
    var targetField = field || "applyPresets";
    var changed = 0;
    packages.forEach(function (pkg) {
      var ac = isObj(cfg.scope) ? cfg.scope[pkg] : null;
      if (!isObj(ac)) return;
      if (asArray(ac[targetField]).length) {
        ac[targetField] = [];
        changed++;
      }
    });
    return changed;
  }

  function addExtraSetting(cfg, packages, item) {
    var norm = normalizeSetting(item);
    if (!norm.name) return 0;
    var changed = 0;
    packages.forEach(function (pkg) {
      var ac = isObj(cfg.scope) ? cfg.scope[pkg] : null;
      if (!isObj(ac)) return;
      var current = getExtraSettings(ac);
      var after;
      if (current.some(function (x) {
        return sameSetting(x, norm);
      })) {
        after = current;
      } else {
        after = current.filter(function (x) {
          var n = normalizeSetting(x);
          return !(n.name === norm.name && n.database === norm.database);
        });
        after.push(clone(norm));
      }
      if (!sameSettingList(current, after)) {
        ensureExtraSettings(ac).settingsList = after;
        changed++;
      }
    });
    return changed;
  }

  function removeExtraSetting(cfg, packages, name, database) {
    var changed = 0;
    packages.forEach(function (pkg) {
      var ac = isObj(cfg.scope) ? cfg.scope[pkg] : null;
      if (!isObj(ac)) return;
      var current = getExtraSettings(ac);
      var after = current.filter(function (x) {
        var norm = normalizeSetting(x);
        if (norm.name !== name) return true;
        if (database != null && norm.database !== database) return true;
        return false;
      });
      if (!sameSettingList(current, after)) {
        ensureExtraSettings(ac).settingsList = after;
        changed++;
      }
    });
    return changed;
  }

  function clearExtraSettings(cfg, packages) {
    var changed = 0;
    packages.forEach(function (pkg) {
      var ac = isObj(cfg.scope) ? cfg.scope[pkg] : null;
      if (!isObj(ac)) return;
      if (getExtraSettings(ac).length) {
        ensureExtraSettings(ac).settingsList = [];
        changed++;
      }
    });
    return changed;
  }

  function setExtraApp(cfg, packages, target, visible, action) {
    var changed = 0;
    packages.forEach(function (pkg) {
      var ac = isObj(cfg.scope) ? cfg.scope[pkg] : null;
      if (!isObj(ac)) return;
      var field = extraFieldFor(ac, visible);
      var before = uniq(asArray(ac[field]));
      var after;
      if (action === "add") {
        after = uniq(before.concat([target]));
      } else if (action === "remove") {
        after = before.filter(function (x) {
          return x !== target;
        });
      } else {
        return;
      }
      if (!sameArray(before, after)) {
        ac[field] = after;
        changed++;
      }
    });
    return changed;
  }

  function clearExtraApps(cfg, packages) {
    var changed = 0;
    packages.forEach(function (pkg) {
      var ac = isObj(cfg.scope) ? cfg.scope[pkg] : null;
      if (!isObj(ac)) return;
      if (asArray(ac.extraAppList).length || asArray(ac.extraOppositeAppList).length) {
        ac.extraAppList = [];
        ac.extraOppositeAppList = [];
        changed++;
      }
    });
    return changed;
  }

  function createMarker(cfg, name, placeholder) {
    var markerName = (name || "").trim() || DEFAULT_MARKER_NAME;
    var markerPlaceholder = (placeholder || "").trim() || DEFAULT_PLACEHOLDER;
    if (!isObj(cfg.templates)) cfg.templates = {};

    var existing = cfg.templates[markerName];
    if (isObj(existing)) {
      if (existing.isWhitelist) {
        return {
          status: "existing-whitelist",
          changed: false,
          name: markerName,
          placeholder: markerPlaceholder,
          template: existing
        };
      }
      if (!Array.isArray(existing.appList) || existing.appList.length === 0) {
        existing.appList = [markerPlaceholder];
        return {
          status: "filled",
          changed: true,
          name: markerName,
          placeholder: markerPlaceholder,
          template: existing
        };
      }
      return {
        status: "existing",
        changed: false,
        name: markerName,
        placeholder: markerPlaceholder,
        template: existing
      };
    }

    cfg.templates[markerName] = {
      isWhitelist: false,
      appList: [markerPlaceholder]
    };
    return {
      status: "created",
      changed: true,
      name: markerName,
      placeholder: markerPlaceholder,
      template: cfg.templates[markerName]
    };
  }

  function findMarkerApps(cfg, name) {
    var scope = isObj(cfg) && isObj(cfg.scope) ? cfg.scope : {};
    return Object.keys(scope).filter(function (pkg) {
      return asArray(scope[pkg].applyTemplates).indexOf(name) >= 0;
    });
  }

  function removeMarker(cfg, name, placeholder) {
    var ph = (placeholder || "").trim() || DEFAULT_PLACEHOLDER;
    var scope = isObj(cfg) && isObj(cfg.scope) ? cfg.scope : {};
    var removedRefs = 0;
    Object.keys(scope).forEach(function (pkg) {
      var ac = scope[pkg];
      var before = asArray(ac.applyTemplates);
      var after = before.filter(function (value) {
        return value !== name;
      });
      if (!sameArray(before, after)) {
        ac.applyTemplates = after;
        removedRefs++;
      }
    });

    var deletedTemplate = false;
    if (isObj(cfg.templates) && isObj(cfg.templates[name])) {
      var appList = asArray(cfg.templates[name].appList);
      var onlyPlaceholder = appList.length === 0 || (appList.length === 1 && appList[0] === ph);
      if (onlyPlaceholder) {
        delete cfg.templates[name];
        deletedTemplate = true;
      }
    }
    return { removedRefs: removedRefs, deletedTemplate: deletedTemplate };
  }

  function templateOptions(cfg) {
    var templates = isObj(cfg) && isObj(cfg.templates) ? cfg.templates : {};
    var scope = isObj(cfg) && isObj(cfg.scope) ? cfg.scope : {};
    return Object.keys(templates).map(function (name) {
      var applied = Object.keys(scope).filter(function (pkg) {
        return asArray(scope[pkg].applyTemplates).indexOf(name) >= 0;
      }).length;
      return {
        name: name,
        isWhitelist: !!templates[name].isWhitelist,
        appList: asArray(templates[name].appList),
        applied: applied
      };
    });
  }

  function ensureTemplates(cfg) {
    if (!isObj(cfg.templates)) cfg.templates = {};
    return cfg.templates;
  }

  function ensureSettingsTemplates(cfg) {
    if (!isObj(cfg.settingsTemplates)) cfg.settingsTemplates = {};
    return cfg.settingsTemplates;
  }

  function listAppTemplates(cfg) {
    var templates = isObj(cfg) && isObj(cfg.templates) ? cfg.templates : {};
    var scope = isObj(cfg) && isObj(cfg.scope) ? cfg.scope : {};
    return Object.keys(templates)
      .map(function (name) {
        var template = isObj(templates[name]) ? templates[name] : {};
        var appList = uniq(asArray(template.appList));
        var applied = 0;
        var mismatched = 0;
        Object.keys(scope).forEach(function (pkg) {
          var ac = scope[pkg];
          if (asArray(ac.applyTemplates).indexOf(name) >= 0) {
            applied++;
            if (!!ac.useWhitelist !== !!template.isWhitelist) mismatched++;
          }
        });
        return {
          name: name,
          isWhitelist: !!template.isWhitelist,
          appList: appList,
          applied: applied,
          mismatched: mismatched
        };
      })
      .sort(function (a, b) {
        return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
      });
  }

  function listSettingsTemplates(cfg) {
    var templates = isObj(cfg) && isObj(cfg.settingsTemplates) ? cfg.settingsTemplates : {};
    var scope = isObj(cfg) && isObj(cfg.scope) ? cfg.scope : {};
    return Object.keys(templates)
      .map(function (name) {
        var template = isObj(templates[name]) ? templates[name] : {};
        var items = asArray(template.settingsList).filter(isObj);
        var applied = Object.keys(scope).filter(function (pkg) {
          return asArray(scope[pkg].applySettingTemplates).indexOf(name) >= 0;
        }).length;
        return { name: name, items: items, applied: applied };
      })
      .sort(function (a, b) {
        return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
      });
  }

  function createAppTemplate(cfg, name, isWhitelist) {
    var next = String(name || "").trim();
    if (!next) return { ok: false, error: "empty" };
    var templates = ensureTemplates(cfg);
    if (templates[next]) return { ok: false, error: "exists" };
    templates[next] = { isWhitelist: !!isWhitelist, appList: [] };
    return { ok: true, name: next };
  }

  function createSettingsTemplate(cfg, name) {
    var next = String(name || "").trim();
    if (!next) return { ok: false, error: "empty" };
    var templates = ensureSettingsTemplates(cfg);
    if (templates[next]) return { ok: false, error: "exists" };
    templates[next] = { settingsList: [] };
    return { ok: true, name: next };
  }

  function renameAppTemplate(cfg, oldName, newName) {
    var next = String(newName || "").trim();
    if (!next) return { ok: false, error: "empty" };
    var templates = isObj(cfg.templates) ? cfg.templates : {};
    if (!isObj(templates[oldName])) return { ok: false, error: "missing" };
    if (next !== oldName && templates[next]) return { ok: false, error: "exists" };
    if (next === oldName) return { ok: true, changed: false, refs: 0 };

    templates[next] = templates[oldName];
    delete templates[oldName];
    var refs = 0;
    var scope = isObj(cfg.scope) ? cfg.scope : {};
    Object.keys(scope).forEach(function (pkg) {
      var ac = scope[pkg];
      var before = asArray(ac.applyTemplates);
      var after = before.map(function (value) {
        return value === oldName ? next : value;
      });
      if (!sameArray(before, after)) {
        ac.applyTemplates = uniq(after);
        refs++;
      }
    });
    return { ok: true, changed: true, refs: refs };
  }

  function renameSettingsTemplate(cfg, oldName, newName) {
    var next = String(newName || "").trim();
    if (!next) return { ok: false, error: "empty" };
    var templates = isObj(cfg.settingsTemplates) ? cfg.settingsTemplates : {};
    if (!isObj(templates[oldName])) return { ok: false, error: "missing" };
    if (next !== oldName && templates[next]) return { ok: false, error: "exists" };
    if (next === oldName) return { ok: true, changed: false, refs: 0 };

    templates[next] = templates[oldName];
    delete templates[oldName];
    var refs = 0;
    var scope = isObj(cfg.scope) ? cfg.scope : {};
    Object.keys(scope).forEach(function (pkg) {
      var ac = scope[pkg];
      var before = asArray(ac.applySettingTemplates);
      var after = before.map(function (value) {
        return value === oldName ? next : value;
      });
      if (!sameArray(before, after)) {
        ac.applySettingTemplates = uniq(after);
        refs++;
      }
    });
    return { ok: true, changed: true, refs: refs };
  }

  function setAppTemplateMode(cfg, name, isWhitelist) {
    var templates = isObj(cfg.templates) ? cfg.templates : {};
    var template = templates[name];
    if (!isObj(template)) return { ok: false, error: "missing" };
    var changed = !!template.isWhitelist !== !!isWhitelist;
    template.isWhitelist = !!isWhitelist;
    var removed = 0;
    if (changed) {
      var scope = isObj(cfg.scope) ? cfg.scope : {};
      Object.keys(scope).forEach(function (pkg) {
        var ac = scope[pkg];
        if (
          !!ac.useWhitelist !== !!isWhitelist &&
          asArray(ac.applyTemplates).indexOf(name) >= 0
        ) {
          ac.applyTemplates = asArray(ac.applyTemplates).filter(function (value) {
            return value !== name;
          });
          removed++;
        }
      });
    }
    return { ok: true, changed: changed, removed: removed };
  }

  function deleteAppTemplate(cfg, name) {
    var templates = isObj(cfg.templates) ? cfg.templates : {};
    if (!isObj(templates[name])) return { ok: false, error: "missing" };
    var refs = 0;
    var scope = isObj(cfg.scope) ? cfg.scope : {};
    Object.keys(scope).forEach(function (pkg) {
      var ac = scope[pkg];
      var before = asArray(ac.applyTemplates);
      var after = before.filter(function (value) {
        return value !== name;
      });
      if (!sameArray(before, after)) {
        ac.applyTemplates = after;
        refs++;
      }
    });
    delete templates[name];
    return { ok: true, refs: refs };
  }

  function deleteSettingsTemplate(cfg, name) {
    var templates = isObj(cfg.settingsTemplates) ? cfg.settingsTemplates : {};
    if (!isObj(templates[name])) return { ok: false, error: "missing" };
    var refs = 0;
    var scope = isObj(cfg.scope) ? cfg.scope : {};
    Object.keys(scope).forEach(function (pkg) {
      var ac = scope[pkg];
      var before = asArray(ac.applySettingTemplates);
      var after = before.filter(function (value) {
        return value !== name;
      });
      if (!sameArray(before, after)) {
        ac.applySettingTemplates = after;
        refs++;
      }
    });
    delete templates[name];
    return { ok: true, refs: refs };
  }

  function addAppTemplatePackages(cfg, name, packages) {
    var templates = isObj(cfg.templates) ? cfg.templates : {};
    var template = templates[name];
    if (!isObj(template)) return { ok: false, error: "missing" };
    var before = uniq(asArray(template.appList));
    var after = before.slice();
    asArray(packages).forEach(function (value) {
      var pkg = String(value || "").trim();
      if (pkg && after.indexOf(pkg) < 0) after.push(pkg);
    });
    template.appList = after;
    return { ok: true, changed: after.length - before.length, total: after.length };
  }

  function removeAppTemplatePackage(cfg, name, pkg) {
    var templates = isObj(cfg.templates) ? cfg.templates : {};
    var template = templates[name];
    if (!isObj(template)) return { ok: false, error: "missing" };
    var before = uniq(asArray(template.appList));
    var after = before.filter(function (value) {
      return value !== pkg;
    });
    template.appList = after;
    return { ok: true, changed: before.length !== after.length };
  }

  function applyAppTemplate(cfg, packages, name, action) {
    var templates = isObj(cfg.templates) ? cfg.templates : {};
    var template = templates[name];
    if (!isObj(template)) return { changed: 0, skipped: 0, missing: true };
    var scope = isObj(cfg.scope) ? cfg.scope : {};
    var changed = 0;
    var skipped = 0;
    packages.forEach(function (pkg) {
      var ac = scope[pkg];
      if (!isObj(ac)) return;
      if (!!ac.useWhitelist !== !!template.isWhitelist) {
        skipped++;
        return;
      }
      var before = uniq(asArray(ac.applyTemplates));
      var after;
      if (action === "add") {
        after = before.indexOf(name) >= 0 ? before : before.concat([name]);
      } else {
        after = before.filter(function (value) {
          return value !== name;
        });
      }
      if (!sameArray(before, after)) {
        ac.applyTemplates = after;
        changed++;
      }
    });
    return { changed: changed, skipped: skipped, missing: false };
  }

  function applySettingsTemplate(cfg, packages, name, action) {
    var templates = isObj(cfg.settingsTemplates) ? cfg.settingsTemplates : {};
    if (!isObj(templates[name])) return { changed: 0, skipped: 0, missing: true };
    var scope = isObj(cfg.scope) ? cfg.scope : {};
    var changed = 0;
    packages.forEach(function (pkg) {
      var ac = scope[pkg];
      if (!isObj(ac)) return;
      var before = uniq(asArray(ac.applySettingTemplates));
      var after;
      if (action === "add") {
        after = before.indexOf(name) >= 0 ? before : before.concat([name]);
      } else {
        after = before.filter(function (value) {
          return value !== name;
        });
      }
      if (!sameArray(before, after)) {
        ac.applySettingTemplates = after;
        changed++;
      }
    });
    return { changed: changed, skipped: 0, missing: false };
  }

  function addSettingsTemplateItem(cfg, name, item) {
    var templates = isObj(cfg.settingsTemplates) ? cfg.settingsTemplates : {};
    var template = templates[name];
    if (!isObj(template)) return { ok: false, error: "missing" };
    var norm = normalizeSetting(item);
    if (!norm.name) return { ok: false, error: "empty" };
    var before = asArray(template.settingsList).filter(isObj);
    var after;
    if (
      before.some(function (x) {
        return sameSetting(x, norm);
      })
    ) {
      after = before;
    } else {
      after = before.filter(function (x) {
        var current = normalizeSetting(x);
        return !(current.name === norm.name && current.database === norm.database);
      });
      after.push(clone(norm));
    }
    if (sameSettingList(before, after)) {
      return { ok: true, changed: false };
    }
    template.settingsList = after;
    return { ok: true, changed: true };
  }

  function removeSettingsTemplateItem(cfg, name, itemName, database) {
    var templates = isObj(cfg.settingsTemplates) ? cfg.settingsTemplates : {};
    var template = templates[name];
    if (!isObj(template)) return { ok: false, error: "missing" };
    var before = asArray(template.settingsList).filter(isObj);
    var after = before.filter(function (x) {
      var norm = normalizeSetting(x);
      if (norm.name !== itemName) return true;
      if (database != null && norm.database !== database) return true;
      return false;
    });
    if (sameSettingList(before, after)) {
      return { ok: true, changed: false };
    }
    template.settingsList = after;
    return { ok: true, changed: true };
  }

  function presetUsage(cfg) {
    var usage = {};
    var unknown = {};
    getApps(cfg).forEach(function (app) {
      app.presets.forEach(function (id) {
        usage[id] = (usage[id] || 0) + 1;
        if (!presetMeta(id)) unknown[id] = true;
      });
    });
    return { usage: usage, unknown: Object.keys(unknown) };
  }

  function settingsPresetUsage(cfg) {
    var usage = {};
    var unknown = {};
    getApps(cfg).forEach(function (app) {
      app.settingsPresets.forEach(function (id) {
        usage[id] = (usage[id] || 0) + 1;
        if (!settingsPresetMeta(id)) unknown[id] = true;
      });
    });
    return { usage: usage, unknown: Object.keys(unknown) };
  }

  function diffConfigs(original, current) {
    var beforeScope = isObj(original) && isObj(original.scope) ? original.scope : {};
    var afterScope = isObj(current) && isObj(current.scope) ? current.scope : {};
    var packages = Object.keys(beforeScope);
    Object.keys(afterScope).forEach(function (pkg) {
      if (packages.indexOf(pkg) < 0) packages.push(pkg);
    });

    var fields = [
      "useWhitelist",
      "applyPresets",
      "applySettingsPresets",
      "applyTemplates",
      "applySettingTemplates",
      "extraAppList",
      "extraOppositeAppList",
      "extraSettings"
    ];

    var apps = [];
    packages.forEach(function (pkg) {
      var a = beforeScope[pkg];
      var b = afterScope[pkg];
      if (!a || !b) {
        apps.push({
          package: pkg,
          kind: a ? "removed" : "added",
          fields: {}
        });
        return;
      }
      var changed = {};
      fields.forEach(function (field) {
        if (JSON.stringify(a[field]) !== JSON.stringify(b[field])) {
          changed[field] = { before: a[field], after: b[field] };
        }
      });
      if (Object.keys(changed).length) {
        apps.push({ package: pkg, kind: "modified", fields: changed });
      }
    });

    var topLevel = [];
    ["templates", "settingsTemplates", "defaultConfig", "configVersion", "ignoredPackagesForPresets"].forEach(
      function (key) {
        if (JSON.stringify(original[key]) !== JSON.stringify(current[key])) {
          topLevel.push(key);
        }
      }
    );

    var changeCount = topLevel.length;
    apps.forEach(function (row) {
      changeCount += Object.keys(row.fields).length;
    });

    return {
      apps: apps,
      topLevel: topLevel,
      changedApps: apps.length,
      changeCount: changeCount
    };
  }

  function deltaList(before, after) {
    var b = asArray(before);
    var a = asArray(after);
    var added = a.filter(function (x) {
      return b.indexOf(x) < 0;
    });
    var removed = b.filter(function (x) {
      return a.indexOf(x) < 0;
    });
    return { added: added, removed: removed };
  }

  function describeFieldChange(field, before, after, lang) {
    var t = makeT(lang || "zh");
    var out = [];
    if (field === "useWhitelist") {
      out.push(
        "~" +
          t("mode.arrow", {
            before: before ? t("mode.whitelist") : t("mode.blacklist"),
            after: after ? t("mode.whitelist") : t("mode.blacklist")
          })
      );
      return out;
    }
    if (
      field === "applyPresets" ||
      field === "applySettingsPresets" ||
      field === "applyTemplates" ||
      field === "applySettingTemplates"
    ) {
      var d = deltaList(before, after);
      d.added.forEach(function (id) {
        out.push("+" + id);
      });
      d.removed.forEach(function (id) {
        out.push("-" + id);
      });
      return out;
    }
    if (field === "extraAppList" || field === "extraOppositeAppList") {
      var e = deltaList(before, after);
      e.added.forEach(function (id) {
        out.push("+" + id);
      });
      e.removed.forEach(function (id) {
        out.push("-" + id);
      });
      return out;
    }
    if (field === "extraSettings") {
      var beforeMap = {};
      var afterMap = {};
      getExtraSettings({ extraSettings: before }).forEach(function (item) {
        beforeMap[settingKey(item)] = item;
      });
      getExtraSettings({ extraSettings: after }).forEach(function (item) {
        afterMap[settingKey(item)] = item;
      });
      Object.keys(afterMap).forEach(function (key) {
        var item = afterMap[key];
        if (!beforeMap[key] || !sameSetting(beforeMap[key], item)) {
          out.push("+" + item.name + " @" + normalizeSetting(item).database);
        }
      });
      Object.keys(beforeMap).forEach(function (key) {
        if (!afterMap[key]) {
          out.push("-" + beforeMap[key].name + " @" + normalizeSetting(beforeMap[key]).database);
        }
      });
      return out;
    }
    out.push("~" + field);
    return out;
  }

  function serialize(cfg, pretty) {
    return JSON.stringify(cfg, null, pretty ? 2 : 0) + "\n";
  }

  function buildExportName(fileName) {
    var base = String(fileName || "config.json").replace(/\.json$/i, "");
    return base + ".edited.json";
  }

  function buildMarkerName(fileName) {
    var base = String(fileName || "config.json").replace(/\.json$/i, "");
    return base + ".marker.json";
  }

  return {
    KNOWN_CONFIG_VERSION: KNOWN_CONFIG_VERSION,
    DEFAULT_MARKER_NAME: DEFAULT_MARKER_NAME,
    DEFAULT_PLACEHOLDER: DEFAULT_PLACEHOLDER,
    APP_PRESETS: APP_PRESETS,
    SETTINGS_PRESETS: SETTINGS_PRESETS,
    DATABASES: DATABASES,
    clone: clone,
    asArray: asArray,
    uniq: uniq,
    isObj: isObj,
    presetMeta: presetMeta,
    settingsPresetMeta: settingsPresetMeta,
    getApps: getApps,
    getExtraSettings: getExtraSettings,
    extraFieldFor: extraFieldFor,
    validateConfig: validateConfig,
    parseConfig: parseConfig,
    createEmptyConfig: createEmptyConfig,
    createAppConfig: createAppConfig,
    isValidPackageName: isValidPackageName,
    addApp: addApp,
    addApps: addApps,
    removeApp: removeApp,
    setPreset: setPreset,
    setSettingsPreset: setSettingsPreset,
    clearPresets: clearPresets,
    addExtraSetting: addExtraSetting,
    clearExtraSettings: clearExtraSettings,
    removeExtraSetting: removeExtraSetting,
    setExtraApp: setExtraApp,
    clearExtraApps: clearExtraApps,
    createMarker: createMarker,
    findMarkerApps: findMarkerApps,
    removeMarker: removeMarker,
    templateOptions: templateOptions,
    listAppTemplates: listAppTemplates,
    listSettingsTemplates: listSettingsTemplates,
    createAppTemplate: createAppTemplate,
    createSettingsTemplate: createSettingsTemplate,
    renameAppTemplate: renameAppTemplate,
    renameSettingsTemplate: renameSettingsTemplate,
    setAppTemplateMode: setAppTemplateMode,
    deleteAppTemplate: deleteAppTemplate,
    deleteSettingsTemplate: deleteSettingsTemplate,
    addAppTemplatePackages: addAppTemplatePackages,
    removeAppTemplatePackage: removeAppTemplatePackage,
    applyAppTemplate: applyAppTemplate,
    applySettingsTemplate: applySettingsTemplate,
    addSettingsTemplateItem: addSettingsTemplateItem,
    removeSettingsTemplateItem: removeSettingsTemplateItem,
    presetUsage: presetUsage,
    settingsPresetUsage: settingsPresetUsage,
    diffConfigs: diffConfigs,
    describeFieldChange: describeFieldChange,
    normalizeSetting: normalizeSetting,
    settingKey: settingKey,
    sameSetting: sameSetting,
    serialize: serialize,
    buildExportName: buildExportName,
    buildMarkerName: buildMarkerName
  };
});
