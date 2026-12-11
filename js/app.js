(function () {
  "use strict";

  var C = window.HMACore;
  var I18N = window.HMAI18N;

  function T(key, vars) {
    return I18N.t(key, vars);
  }

  function lang() {
    return I18N.getLang();
  }

  function presetLabel(meta) {
    if (!meta) return "";
    return lang() === "en" && meta.en ? meta.en : meta.zh;
  }

  function updateLangButton() {
    if (!els.langBtn) return;
    els.langBtn.textContent = lang() === "zh" ? "EN" : "中文";
    els.langBtn.setAttribute("aria-label", T("action.langAria"));
    els.langBtn.setAttribute("title", T("action.langTitle"));
  }

  var state = {
    originalCfg: null,
    cfg: null,
    fileName: "",
    selected: new Set(),
    search: "",
    modeFilter: "all",
    templateFilter: "",
    detailPkg: null,
    activeTab: "apps",
    pretty: false,
    history: [],
    future: [],
    markerName: C.DEFAULT_MARKER_NAME,
    markerPlaceholder: C.DEFAULT_PLACEHOLDER
  };

  var els = {};
  var toastTimer = null;

  /* ------------------------------------------------------------------ */
  /* 小工具                                                              */
  /* ------------------------------------------------------------------ */

  function $(id) {
    return document.getElementById(id);
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function toast(message, kind) {
    els.toast.textContent = message;
    els.toast.className = "toast" + (kind ? " " + kind : "");
    els.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.hidden = true;
    }, 2800);
  }

  function allPackages() {
    return state.cfg && C.isObj(state.cfg.scope) ? Object.keys(state.cfg.scope) : [];
  }

  function selectedPackages() {
    if (!state.cfg) return [];
    return Array.from(state.selected).filter(function (pkg) {
      return C.isObj(state.cfg.scope[pkg]);
    });
  }

  function appData(pkg) {
    var apps = C.getApps(state.cfg);
    for (var i = 0; i < apps.length; i++) {
      if (apps[i].package === pkg) return apps[i];
    }
    return null;
  }

  function isDirty() {
    if (!state.cfg || !state.originalCfg) return false;
    return JSON.stringify(state.cfg) !== JSON.stringify(state.originalCfg);
  }

  function pushHistory(beforeText) {
    state.history.push(beforeText);
    if (state.history.length > 60) state.history.shift();
    state.future = [];
  }

  function mutate(fn, successMessage) {
    var before = JSON.stringify(state.cfg);
    var changed = fn();
    if (!changed) {
      toast(T("toast.noChange"));
      return 0;
    }
    pushHistory(before);
    renderAll();
    if (successMessage) {
      toast(successMessage.replace("{n}", String(changed)), "ok");
    }
    return changed;
  }

  function filteredApps() {
    var q = state.search.trim().toLowerCase();
    return C.getApps(state.cfg).filter(function (app) {
      if (state.modeFilter !== "all" && app.mode !== state.modeFilter) return false;
      if (state.templateFilter && app.templates.indexOf(state.templateFilter) < 0) return false;
      if (q && app.package.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function tag(text, className) {
    return el("span", "tag" + (className ? " " + className : ""), text);
  }

  function button(label, className) {
    var b = el("button", "btn " + (className || ""), label);
    b.type = "button";
    return b;
  }

  /* ------------------------------------------------------------------ */
  /* 载入 / 重置                                                         */
  /* ------------------------------------------------------------------ */

  function showLoadError(messages) {
    els.loadError.textContent = messages.join("\n");
    els.loadError.hidden = false;
    if (state.cfg) toast(T("toast.loadErrorPrefix", { msg: messages[0] }), "error");
  }

  function loadConfigText(text, name) {
    var parsed = C.parseConfig(text, lang());
    if (parsed.errors.length) {
      showLoadError(parsed.errors);
      return;
    }
    if (state.cfg && isDirty() && !window.confirm(T("confirm.discard"))) {
      return;
    }

    state.originalCfg = C.clone(parsed.cfg);
    state.cfg = C.clone(parsed.cfg);
    state.fileName = name || "config.json";
    state.selected = new Set(Object.keys(parsed.cfg.scope));
    state.history = [];
    state.future = [];
    state.detailPkg = null;
    state.search = "";
    state.modeFilter = "all";
    state.templateFilter = "";
    els.searchInput.value = "";
    els.modeFilter.value = "all";
    els.fileInput.value = "";
    els.dropzone.hidden = true;
    els.workspace.hidden = false;
    els.loadError.hidden = true;
    switchTab("apps");
    renderAll();
    if (parsed.warnings.length) {
      toast(T("toast.loadedWarnings", { n: parsed.warnings.length }), "");
    } else {
      toast(T("toast.loadedApps", { n: Object.keys(parsed.cfg.scope).length }), "ok");
    }
  }

  function readFile(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showLoadError([T("error.fileTooLarge")]);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      loadConfigText(String(reader.result).replace(/^\uFEFF/, ""), file.name);
    };
    reader.onerror = function () {
      showLoadError([T("error.readFile", { msg: reader.error && reader.error.message })]);
    };
    reader.readAsText(file, "utf-8");
  }

  function loadSample() {
    if (typeof fetch !== "function") {
      toast(T("error.fetchUnsupported"), "error");
      return;
    }
    fetch("sample/sample-config.json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then(function (text) {
        loadConfigText(text, "sample-config.json");
      })
      .catch(function () {
        toast(T("error.sampleFailed"), "error");
      });
  }

  function resetToOriginal() {
    if (!state.originalCfg) return;
    if (!window.confirm(T("confirm.reset"))) return;
    state.cfg = C.clone(state.originalCfg);
    state.history = [];
    state.future = [];
    state.detailPkg = null;
    if (state.cfg.scope) {
      state.selected = new Set(Object.keys(state.cfg.scope));
    }
    renderAll();
    toast(T("toast.resetDone"), "ok");
  }

  /* ------------------------------------------------------------------ */
  /* 渲染：文件栏 / 选择器 / 预设卡                                      */
  /* ------------------------------------------------------------------ */

  function renderFileBar() {
    var apps = C.getApps(state.cfg);
    var black = 0;
    var white = 0;
    apps.forEach(function (app) {
      if (app.useWhitelist) white++;
      else black++;
    });
    var version = state.cfg.configVersion != null ? state.cfg.configVersion : "?";
    els.fileName.textContent = state.fileName;
    els.fileMeta.textContent = T("file.meta", {
      version: version,
      count: apps.length,
      black: black,
      white: white
    });

    var validation = C.validateConfig(state.cfg, lang());
    if (validation.warnings.length) {
      els.warningBadge.textContent = T("badge.warnings", { n: validation.warnings.length });
      els.warningBadge.hidden = false;
    } else {
      els.warningBadge.hidden = true;
    }

    var dirty = isDirty();
    els.dirtyBadge.hidden = !dirty;
    els.exportTopBtn.disabled = !state.cfg;
    document.title = (dirty ? "● " : "") + T("app.title");
  }

  function renderTemplateFilter() {
    var previous = state.templateFilter;
    var options = C.templateOptions(state.cfg);
    clear(els.templateFilter);
    var all = el("option", null, T("templateFilter.all"));
    all.value = "";
    els.templateFilter.appendChild(all);
    options.forEach(function (option) {
      var node = el(
        "option",
        null,
        T("templateFilter.item", {
          name: option.name,
          mode: option.isWhitelist ? T("templateFilter.white") : T("templateFilter.black"),
          applied: option.applied
        })
      );
      node.value = option.name;
      els.templateFilter.appendChild(node);
    });
    var stillThere =
      previous &&
      options.some(function (option) {
        return option.name === previous;
      });
    state.templateFilter = stillThere ? previous : "";
    els.templateFilter.value = state.templateFilter;
  }

  function renderAppList() {
    var apps = filteredApps();
    var scrollTop = els.appList.scrollTop;
    els.filteredCount.textContent = apps.length + " / " + allPackages().length;
    clear(els.appList);

    if (!apps.length) {
      els.appList.appendChild(el("div", "empty", T("appList.empty")));
      return;
    }

    apps.forEach(function (app) {
      var row = el("div", "app-row");
      row.dataset.pkg = app.package;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", state.selected.has(app.package) ? "true" : "false");
      if (state.selected.has(app.package)) row.classList.add("selected");
      if (state.detailPkg === app.package) row.classList.add("current");

      var checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = state.selected.has(app.package);
      checkbox.dataset.pkg = app.package;
      checkbox.setAttribute("aria-label", T("appList.selectAria", { pkg: app.package }));

      var main = el("div", "app-main");
      main.appendChild(el("div", "app-package", app.package));
      var sub = el("div", "app-sub");
      sub.appendChild(
        tag(
          app.useWhitelist ? T("appList.modeWhitelist") : T("appList.modeBlacklist"),
          app.useWhitelist ? "mode-whitelist" : "mode-blacklist"
        )
      );
      if (app.presets.length) sub.appendChild(tag(T("appList.tagPresets", { n: app.presets.length })));
      if (app.templates.length) sub.appendChild(tag(T("appList.tagTemplates", { n: app.templates.length })));
      var extraApps = app.extraAppList.length + app.extraOppositeAppList.length;
      if (extraApps) sub.appendChild(tag(T("appList.tagExtraApps", { n: extraApps })));
      if (app.extraSettings.length) sub.appendChild(tag(T("appList.tagExtraSettings", { n: app.extraSettings.length })));
      main.appendChild(sub);

      row.appendChild(checkbox);
      row.appendChild(main);
      els.appList.appendChild(row);
    });

    els.appList.scrollTop = scrollTop;
  }

  function renderSelection() {
    var total = allPackages().length;
    var selected = selectedPackages().length;
    els.selectionSummary.textContent = T("apps.selectedSummary", { selected: selected, total: total });
    els.presetSelectedCount.textContent = T("apps.presetSelectedBadge", { n: selected });
    els.settingsPresetSelectedCount.textContent = T("apps.presetSelectedBadge", { n: selected });
    els.extraSettingsSelectedCount.textContent = T("apps.presetSelectedBadge", { n: selected });
    els.extraAppsSelectedCount.textContent = T("apps.presetSelectedBadge", { n: selected });
  }

  function presetCard(meta, usageCount, selectedCount, selectedTotal, totalApps) {
    var card = el("div", "preset-card");
    var head = el("div", "preset-card-head");
    head.appendChild(el("h3", null, presetLabel(meta)));
    head.appendChild(el("span", "badge", usageCount + " / " + totalApps));
    card.appendChild(head);
    card.appendChild(el("p", "preset-desc", lang() === "en" && meta.descEn ? meta.descEn : meta.desc));

    var counts = el("div", "preset-counts");
    counts.appendChild(el("span", null, T("preset.all", { n: usageCount })));
    counts.appendChild(el("span", null, T("preset.selected", { n: selectedCount })));
    card.appendChild(counts);

    var actions = el("div", "preset-actions");
    var add = button(T("preset.add"), "primary small");
    add.dataset.preset = meta.id;
    add.dataset.action = "add";
    add.disabled = selectedTotal === 0 || selectedCount === selectedTotal;
    var remove = button(T("preset.remove"), "ghost small");
    remove.dataset.preset = meta.id;
    remove.dataset.action = "remove";
    remove.disabled = selectedTotal === 0 || selectedCount === 0;
    actions.appendChild(add);
    actions.appendChild(remove);
    card.appendChild(actions);
    return card;
  }

  function renderPresetGrid() {
    var apps = C.getApps(state.cfg);
    var selected = selectedPackages();
    clear(els.presetGrid);

    C.APP_PRESETS.forEach(function (meta) {
      var all = 0;
      var sel = 0;
      apps.forEach(function (app) {
        if (app.presets.indexOf(meta.id) >= 0) all++;
      });
      selected.forEach(function (pkg) {
        if (C.asArray(state.cfg.scope[pkg].applyPresets).indexOf(meta.id) >= 0) sel++;
      });
      els.presetGrid.appendChild(presetCard(meta, all, sel, selected.length, apps.length));
    });

    var unknown = C.presetUsage(state.cfg).unknown;
    if (unknown.length) {
      els.presetGrid.appendChild(
        el(
          "div",
          "note",
          T("preset.unknownNote", { names: unknown.join(", ") })
        )
      );
    }
  }

  function renderSettingsGrid() {
    var apps = C.getApps(state.cfg);
    var selected = selectedPackages();
    clear(els.settingsPresetGrid);
    C.SETTINGS_PRESETS.forEach(function (meta) {
      var all = 0;
      var sel = 0;
      apps.forEach(function (app) {
        if (app.settingsPresets.indexOf(meta.id) >= 0) all++;
      });
      selected.forEach(function (pkg) {
        if (
          C.asArray(state.cfg.scope[pkg].applySettingsPresets).indexOf(meta.id) >= 0
        ) {
          sel++;
        }
      });
      els.settingsPresetGrid.appendChild(
        presetCard(meta, all, sel, selected.length, apps.length)
      );
    });
    var unknown = C.settingsPresetUsage(state.cfg).unknown;
    if (unknown.length) {
      els.settingsPresetGrid.appendChild(
        el("div", "note", T("preset.unknownNote", { names: unknown.join(", ") }))
      );
    }
  }

  /* ------------------------------------------------------------------ */
  /* 渲染：标记 / 应用详情                                               */
  /* ------------------------------------------------------------------ */

  function renderMarkerStatus() {
    if (!state.cfg) return;
    var name = state.markerName.trim();
    var placeholder = state.markerPlaceholder.trim();
    var templates = C.isObj(state.cfg.templates) ? state.cfg.templates : {};
    var template = templates[name];
    var markerApps = name ? C.findMarkerApps(state.cfg, name) : [];
    var parts = [];
    if (!name) {
      parts.push(T("marker.statusNeedName"));
    } else if (!C.isObj(template)) {
      parts.push(T("marker.statusMissing", { name: name }));
    } else {
      var appList = C.asArray(template.appList);
      parts.push(
        T("marker.statusExists", {
          name: name,
          mode: template.isWhitelist ? T("mode.whitelist") : T("mode.blacklist"),
          count: appList.length,
          applied: markerApps.length
        })
      );
      if (placeholder && appList.indexOf(placeholder) >= 0) {
        parts.push(T("marker.statusPlaceholder", { placeholder: placeholder }));
      }
      if (template.isWhitelist) {
        parts.push(T("marker.statusWhitelist"));
      }
    }
    els.markerStatus.textContent = parts.join(" · ");
  }

  function detailSection(title) {
    var section = el("div", "detail-section");
    section.appendChild(el("h3", null, title));
    return section;
  }

  function renderDetail() {
    var pkg = state.detailPkg;
    var app = pkg ? appData(pkg) : null;
    if (!app) {
      els.appDetailPanel.hidden = true;
      return;
    }
    els.appDetailPanel.hidden = false;
    els.detailTitle.textContent = pkg;
    clear(els.detailMeta);
    els.detailMeta.appendChild(
      tag(
        app.useWhitelist ? T("mode.whitelist") : T("mode.blacklist"),
        app.useWhitelist ? "mode-whitelist" : "mode-blacklist"
      )
    );
    els.detailMeta.appendChild(
      el("span", null, T("detail.metaPresets", { n: app.presets.length }))
    );
    if (app.templates.length) {
      els.detailMeta.appendChild(
        el("span", null, T("detail.metaTemplates", { names: app.templates.join(", ") }))
      );
    }

    clear(els.detailBody);

    var presetSection = detailSection(T("detail.presets"));
    if (app.useWhitelist) {
      presetSection.appendChild(
        el(
          "p",
          "note warn-text",
          T("detail.whitelistWarning")
        )
      );
    }
    var presetGrid = el("div", "toggle-grid");
    C.APP_PRESETS.forEach(function (meta) {
      var label = el("label", "toggle");
      var checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = app.presets.indexOf(meta.id) >= 0;
      checkbox.dataset.detailPreset = meta.id;
      var text = el("span", null, presetLabel(meta));
      text.appendChild(
        el("small", null, lang() === "en" && meta.descEn ? meta.descEn : meta.desc)
      );
      label.appendChild(checkbox);
      label.appendChild(text);
      presetGrid.appendChild(label);
    });
    presetSection.appendChild(presetGrid);
    els.detailBody.appendChild(presetSection);

    var settingsSection = detailSection(T("detail.settings"));
    var settingsGrid = el("div", "toggle-grid");
    C.SETTINGS_PRESETS.forEach(function (meta) {
      var label = el("label", "toggle");
      var checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = app.settingsPresets.indexOf(meta.id) >= 0;
      checkbox.dataset.detailSettingsPreset = meta.id;
      var text = el("span", null, presetLabel(meta));
      text.appendChild(
        el("small", null, lang() === "en" && meta.descEn ? meta.descEn : meta.desc)
      );
      label.appendChild(checkbox);
      label.appendChild(text);
      settingsGrid.appendChild(label);
    });
    settingsSection.appendChild(settingsGrid);
    els.detailBody.appendChild(settingsSection);

    var extraSettingsSection = detailSection(T("detail.extraSettings"));
    if (!app.extraSettings.length) {
      extraSettingsSection.appendChild(el("p", "muted small", T("detail.none")));
    } else {
      var wrap = el("div", "table-wrap");
      var table = el("table");
      var thead = el("thead");
      var hr = el("tr");
      ["detail.settingName", "detail.value", "detail.database", ""].forEach(function (key) {
        var title = key ? T(key) : "";
        hr.appendChild(el("th", null, title));
      });
      thead.appendChild(hr);
      table.appendChild(thead);
      var tbody = el("tbody");
      app.extraSettings.forEach(function (item) {
        var norm = C.normalizeSetting(item);
        var tr = el("tr");
        tr.appendChild(el("td", "mono", norm.name));
        tr.appendChild(el("td", "mono", displayValue(norm.value)));
        tr.appendChild(el("td", null, norm.database));
        var td = el("td");
        var remove = button(T("detail.remove"), "danger-ghost small");
        remove.dataset.detailSettingName = norm.name;
        remove.dataset.detailSettingDb = norm.database;
        td.appendChild(remove);
        tr.appendChild(td);
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      wrap.appendChild(table);
      extraSettingsSection.appendChild(wrap);
    }
    els.detailBody.appendChild(extraSettingsSection);

    var extraAppsSection = detailSection(T("detail.extraApps"));
    var visible = app.useWhitelist ? app.extraAppList : app.extraOppositeAppList;
    var hidden = app.useWhitelist ? app.extraOppositeAppList : app.extraAppList;
    appendPillGroup(extraAppsSection, T("detail.visible"), visible, true);
    appendPillGroup(extraAppsSection, T("detail.hidden"), hidden, false);
    els.detailBody.appendChild(extraAppsSection);

    var templatesSection = detailSection(T("detail.templates"));
    if (!app.templates.length) {
      templatesSection.appendChild(el("p", "muted small", T("detail.none")));
    } else {
      var pills = el("div", "pill-list");
      app.templates.forEach(function (name) {
        pills.appendChild(el("span", "pill", name));
      });
      templatesSection.appendChild(pills);
    }
    els.detailBody.appendChild(templatesSection);
  }

  function appendPillGroup(parent, title, values, visible) {
    var p = el("p", "muted small", title);
    parent.appendChild(p);
    if (!values.length) {
      parent.appendChild(el("p", "muted small", T("detail.none")));
      return;
    }
    var pills = el("div", "pill-list");
    values.forEach(function (target) {
      var pill = el("span", "pill", target);
      var remove = el("button", null, "×");
      remove.type = "button";
      remove.dataset.detailApp = target;
      remove.dataset.detailAppVisible = visible ? "1" : "0";
      remove.setAttribute("aria-label", T("detail.removeAria", { name: target }));
      pill.appendChild(remove);
      pills.appendChild(pill);
    });
    parent.appendChild(pills);
  }

  function displayValue(value) {
    if (value === null) return "null";
    if (value === "") return '""';
    return String(value);
  }

  /* ------------------------------------------------------------------ */
  /* 渲染：额外设置 / 额外应用                                           */
  /* ------------------------------------------------------------------ */

  function unionExtraSettings(packages) {
    var map = new Map();
    packages.forEach(function (pkg) {
      var seen = new Set();
      C.getExtraSettings(state.cfg.scope[pkg]).forEach(function (item) {
        var norm = C.normalizeSetting(item);
        var key = norm.name + "\u0000" + norm.database;
        if (seen.has(key)) return;
        seen.add(key);
        var entry = map.get(key);
        if (!entry) {
          entry = {
            name: norm.name,
            database: norm.database,
            values: new Set(),
            count: 0,
            hook: false
          };
          map.set(key, entry);
        }
        entry.count++;
        entry.values.add(JSON.stringify(norm.value));
        entry.hook = entry.hook || norm.connectToHook;
      });
    });
    return Array.from(map.values()).sort(function (a, b) {
      if (a.name !== b.name) return a.name < b.name ? -1 : 1;
      return a.database < b.database ? -1 : 1;
    });
  }

  function renderExtraSettings() {
    var packages = selectedPackages();
    clear(els.extraSettingsTable);
    if (!packages.length) {
      els.extraSettingsTable.appendChild(
        el("div", "empty", T("extraSettings.emptySelect"))
      );
      return;
    }
    var rows = unionExtraSettings(packages);
    if (!rows.length) {
      els.extraSettingsTable.appendChild(el("div", "empty", T("extraSettings.empty")));
      return;
    }
    var table = el("table");
    var thead = el("thead");
    var hr = el("tr");
    ["extraSettings.tableName", "extraSettings.tableValue", "extraSettings.tableDb", "extraSettings.tableCount", ""].forEach(function (key) {
      var title = key ? T(key) : "";
      hr.appendChild(el("th", null, title));
    });
    thead.appendChild(hr);
    table.appendChild(thead);
    var tbody = el("tbody");
    rows.forEach(function (row) {
      var tr = el("tr");
      tr.appendChild(el("td", "mono", row.name));
      var valueText =
        row.values.size === 1
          ? displayValue(JSON.parse(Array.from(row.values)[0]))
          : T("extraSettings.multipleValues");
      tr.appendChild(el("td", "mono", valueText));
      tr.appendChild(el("td", null, row.database));
      tr.appendChild(el("td", null, String(row.count)));
      var td = el("td");
      var remove = button(T("extraSettings.removeRow"), "danger-ghost small");
      remove.dataset.extraSettingName = row.name;
      remove.dataset.extraSettingDb = row.database;
      td.appendChild(remove);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    els.extraSettingsTable.appendChild(table);
  }

  function unionExtraApps(packages) {
    var map = new Map();
    function add(target, kind) {
      var entry = map.get(target);
      if (!entry) {
        entry = { target: target, visible: 0, hidden: 0 };
        map.set(target, entry);
      }
      entry[kind]++;
    }
    packages.forEach(function (pkg) {
      var ac = state.cfg.scope[pkg];
      var whitelist = !!ac.useWhitelist;
      C.uniq(C.asArray(ac.extraAppList)).forEach(function (target) {
        add(target, whitelist ? "visible" : "hidden");
      });
      C.uniq(C.asArray(ac.extraOppositeAppList)).forEach(function (target) {
        add(target, whitelist ? "hidden" : "visible");
      });
    });
    return Array.from(map.values()).sort(function (a, b) {
      return a.target < b.target ? -1 : 1;
    });
  }

  function renderExtraApps() {
    var packages = selectedPackages();
    clear(els.extraAppsTable);
    if (!packages.length) {
      els.extraAppsTable.appendChild(
        el("div", "empty", T("extraApps.emptySelect"))
      );
      return;
    }
    var rows = unionExtraApps(packages);
    if (!rows.length) {
      els.extraAppsTable.appendChild(el("div", "empty", T("extraApps.empty")));
      return;
    }
    var table = el("table");
    var thead = el("thead");
    var hr = el("tr");
    ["extraApps.tablePackage", "extraApps.tableVisible", "extraApps.tableHidden", ""].forEach(function (key) {
      var title = key ? T(key) : "";
      hr.appendChild(el("th", null, title));
    });
    thead.appendChild(hr);
    table.appendChild(thead);
    var tbody = el("tbody");
    rows.forEach(function (row) {
      var tr = el("tr");
      tr.appendChild(el("td", "mono", row.target));
      tr.appendChild(el("td", null, String(row.visible)));
      tr.appendChild(el("td", null, String(row.hidden)));
      var td = el("td");
      var actions = el("div", "table-actions");
      if (row.visible) {
        var removeVisible = button(T("extraApps.removeVisible"), "ghost small");
        removeVisible.dataset.extraApp = row.target;
        removeVisible.dataset.extraAppVisible = "1";
        actions.appendChild(removeVisible);
      }
      if (row.hidden) {
        var removeHidden = button(T("extraApps.removeHidden"), "ghost small");
        removeHidden.dataset.extraApp = row.target;
        removeHidden.dataset.extraAppVisible = "0";
        actions.appendChild(removeHidden);
      }
      td.appendChild(actions);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    els.extraAppsTable.appendChild(table);
  }

  /* ------------------------------------------------------------------ */
  /* 渲染：导出 / 撤销重做                                               */
  /* ------------------------------------------------------------------ */

  function renderExport() {
    var validation = C.validateConfig(state.cfg, lang());
    var diff = C.diffConfigs(state.originalCfg, state.cfg);
    var errors = validation.errors;
    var warnings = validation.warnings;

    els.validationBadge.className = "badge";
    if (errors.length) {
      els.validationBadge.textContent = T("export.validationErrors", { n: errors.length });
      els.validationBadge.classList.add("warn");
    } else if (warnings.length) {
      els.validationBadge.textContent = T("export.validationWarnings", { n: warnings.length });
      els.validationBadge.classList.add("warn");
    } else {
      els.validationBadge.textContent = T("export.validationPass");
      els.validationBadge.classList.add("ok");
    }

    clear(els.validationBox);
    var list = el("ul", "validation-list");
    errors.forEach(function (message) {
      var li = el("li", "error", message);
      list.appendChild(li);
    });
    warnings.forEach(function (message) {
      list.appendChild(el("li", null, message));
    });
    if (!errors.length && !warnings.length) {
      list.appendChild(el("li", "ok", T("export.validationOk")));
    }
    if (errors.length) {
      list.appendChild(
        el("li", "error", T("export.validationBlocked"))
      );
    }
    els.validationBox.appendChild(list);

    clear(els.diffSummary);
    var metrics = el("div", "metric-grid");
    metrics.appendChild(metric(diff.changedApps, T("export.metricChangedApps")));
    metrics.appendChild(metric(diff.changeCount, T("export.metricChangePoints")));
    metrics.appendChild(metric(selectedPackages().length, T("export.metricSelected")));
    metrics.appendChild(metric(allPackages().length, T("export.metricTotal")));
    els.diffSummary.appendChild(metrics);

    clear(els.diffList);
    if (!diff.apps.length && !diff.topLevel.length) {
      els.diffList.appendChild(el("div", "empty", T("export.noChanges")));
    } else {
      diff.apps.forEach(function (row) {
        var box = el("div", "diff-row");
        var head = el("div", "mono", row.package);
        if (row.kind === "added") head.textContent += T("export.addedApp");
        if (row.kind === "removed") head.textContent += T("export.removedApp");
        box.appendChild(head);
        var chips = el("div", "chips");
        Object.keys(row.fields).forEach(function (field) {
          var change = row.fields[field];
          C.describeFieldChange(field, change.before, change.after, lang()).forEach(function (text) {
            var kind = text.charAt(0) === "+" ? "add" : text.charAt(0) === "-" ? "remove" : "change";
            chips.appendChild(el("span", "chip " + kind, text));
          });
        });
        box.appendChild(chips);
        els.diffList.appendChild(box);
      });
      if (diff.topLevel.length) {
        var box = el("div", "diff-row");
        box.appendChild(el("div", "mono", T("export.topLevel")));
        var chips = el("div", "chips");
        diff.topLevel.forEach(function (key) {
          chips.appendChild(el("span", "chip change", "~" + key));
        });
        box.appendChild(chips);
        els.diffList.appendChild(box);
      }
    }

    var outputName = C.buildExportName(state.fileName);
    var pretty = els.prettyJson.checked;
    var size = C.serialize(state.cfg, pretty).length;
    els.exportFileName.textContent =
      outputName + " · " + T("export.approxKb", { n: Math.max(1, Math.round(size / 1024)) });
    els.downloadBtn.disabled = errors.length > 0;
  }

  function metric(value, label) {
    var box = el("div", "metric");
    box.appendChild(el("strong", null, String(value)));
    box.appendChild(el("span", null, label));
    return box;
  }

  function renderUndoRedo() {
    els.undoBtn.disabled = !state.history.length;
    els.redoBtn.disabled = !state.future.length;
  }

  function renderAll() {
    if (!state.cfg) return;
    renderFileBar();
    renderTemplateFilter();
    renderAppList();
    renderSelection();
    renderPresetGrid();
    renderSettingsGrid();
    renderMarkerStatus();
    renderDetail();
    renderExtraSettings();
    renderExtraApps();
    renderExport();
    renderUndoRedo();
  }

  /* ------------------------------------------------------------------ */
  /* 操作                                                               */
  /* ------------------------------------------------------------------ */

  function setSelection(packages) {
    state.selected = new Set(packages);
    renderAll();
  }

  function applyPreset(id, action) {
    var meta = C.presetMeta(id);
    var packages = selectedPackages();
    if (!packages.length) {
      toast(T("toast.selectAppsLeft"));
      return;
    }
    if (action === "add") {
      var whitelistCount = packages.filter(function (pkg) {
        return !!state.cfg.scope[pkg].useWhitelist;
      }).length;
      if (
        whitelistCount &&
        !window.confirm(
          T("confirm.whitelistPresets", {
            selected: packages.length,
            whitelist: whitelistCount
          })
        )
      ) {
        return;
      }
    }
    mutate(function () {
      return C.setPreset(state.cfg, packages, id, action);
    }, T("toast.presetUpdated", { name: meta ? presetLabel(meta) : id }));
  }

  function applySettingsPreset(id, action) {
    var meta = C.settingsPresetMeta(id);
    var packages = selectedPackages();
    if (!packages.length) {
      toast(T("toast.selectAppsLeft"));
      return;
    }
    mutate(function () {
      return C.setSettingsPreset(state.cfg, packages, id, action);
    }, T("toast.presetUpdated", { name: meta ? presetLabel(meta) : id }));
  }

  function addExtraSettingFromForm() {
    var packages = selectedPackages();
    if (!packages.length) {
      toast(T("toast.selectApps"));
      return;
    }
    var name = els.esName.value.trim();
    if (!name) {
      toast(T("toast.settingsNameEmpty"), "error");
      els.esName.focus();
      return;
    }
    var value = els.esNull.checked ? null : els.esValue.value;
    var item = {
      name: name,
      value: value,
      database: els.esDb.value,
      connectToHook: els.esHook.checked
    };
    mutate(function () {
      return C.addExtraSetting(state.cfg, packages, item);
    }, T("toast.extraSettingsAdded"));
  }

  function removeExtraSettingFromForm() {
    var packages = selectedPackages();
    if (!packages.length) {
      toast(T("toast.selectApps"));
      return;
    }
    var name = els.esName.value.trim();
    if (!name) {
      toast(T("toast.settingsRemoveNameEmpty"), "error");
      return;
    }
    mutate(function () {
      return C.removeExtraSetting(state.cfg, packages, name, els.esDb.value);
    }, T("toast.extraSettingsRemoved"));
  }

  function removeExtraSettingByRow(name, database) {
    var packages = selectedPackages();
    mutate(function () {
      return C.removeExtraSetting(state.cfg, packages, name, database);
    }, T("toast.extraSettingRowRemoved", { name: name }));
  }

  function parsePackageInput(text) {
    var seen = new Set();
    var out = [];
    String(text || "")
      .split(/[\s,;，；]+/)
      .forEach(function (value) {
        var pkg = value.trim();
        if (pkg && !seen.has(pkg)) {
          seen.add(pkg);
          out.push(pkg);
        }
      });
    return out;
  }

  function addOrRemoveExtraApps(action) {
    var packages = selectedPackages();
    if (!packages.length) {
      toast(T("toast.selectApps"));
      return;
    }
    var targets = parsePackageInput(els.eaPackages.value);
    if (!targets.length) {
      toast(T("toast.packagesEmpty"), "error");
      els.eaPackages.focus();
      return;
    }
    var visible = els.eaVisibility.value === "visible";
    mutate(function () {
      var total = 0;
      targets.forEach(function (target) {
        total += C.setExtraApp(state.cfg, packages, target, visible, action);
      });
      return total;
    }, action === "add" ? T("toast.extraAppsAdded") : T("toast.extraAppsRemoved"));
    if (action === "add") els.eaPackages.value = "";
  }

  function clearExtraAppsForSelection() {
    var packages = selectedPackages();
    if (!packages.length) {
      toast(T("toast.selectApps"));
      return;
    }
    if (!window.confirm(T("confirm.clearExtraApps"))) return;
    mutate(function () {
      return C.clearExtraApps(state.cfg, packages);
    }, T("toast.extraAppsCleared"));
  }

  function toggleDetailPreset(presetId, checked) {
    var pkg = state.detailPkg;
    if (!pkg) return;
    mutate(function () {
      return C.setPreset(state.cfg, [pkg], presetId, checked ? "add" : "remove");
    });
  }

  function toggleDetailSettingsPreset(presetId, checked) {
    var pkg = state.detailPkg;
    if (!pkg) return;
    mutate(function () {
      return C.setSettingsPreset(state.cfg, [pkg], presetId, checked ? "add" : "remove");
    });
  }

  function removeDetailSetting(name, database) {
    var pkg = state.detailPkg;
    if (!pkg) return;
    mutate(function () {
      return C.removeExtraSetting(state.cfg, [pkg], name, database);
    });
  }

  function removeDetailExtraApp(target, visible) {
    var pkg = state.detailPkg;
    if (!pkg) return;
    mutate(function () {
      return C.setExtraApp(state.cfg, [pkg], target, visible, "remove");
    });
  }

  /* ------------------------------------------------------------------ */
  /* 标记模板                                                           */
  /* ------------------------------------------------------------------ */

  function makeMarker() {
    if (!state.originalCfg) return;
    var name = state.markerName.trim();
    var placeholder = state.markerPlaceholder.trim();
    if (!name) {
      toast(T("toast.markerNameEmpty"), "error");
      els.markerName.focus();
      return;
    }
    if (!placeholder) {
      toast(T("toast.markerPlaceholderEmpty"), "error");
      els.markerPlaceholder.focus();
      return;
    }
    if (!/^[A-Za-z0-9_.]+$/.test(placeholder)) {
      toast(T("toast.markerInvalidPlaceholder"), "error");
      return;
    }

    var validation = C.validateConfig(state.cfg, lang());
    if (validation.errors.length) {
      toast(T("toast.markerConfigErrors"), "error");
      switchTab("export");
      return;
    }
    var base = C.clone(state.cfg);
    var result = C.createMarker(base, name, placeholder);
    if (result.status === "existing-whitelist") {
      toast(T("toast.markerWhiteName"), "error");
      renderMarkerStatus();
      return;
    }

    var text = C.serialize(base, false);
    downloadFile(C.buildMarkerName(state.fileName), text);

    var message;
    if (result.status === "created") {
      message = T("toast.markerCreated", { name: name, placeholder: placeholder });
    } else if (result.status === "filled") {
      message = T("toast.markerFilled", { name: name });
    } else {
      message = T("toast.markerExisting", {
        name: name,
        count: C.asArray(result.template.appList).length
      });
    }
    toast(message, "ok");
    renderMarkerStatus();
  }

  function selectByMarker() {
    var name = state.markerName.trim();
    if (!name) {
      toast(T("toast.markerNeedName"), "error");
      return;
    }
    var templates = C.isObj(state.cfg.templates) ? state.cfg.templates : {};
    if (!C.isObj(templates[name])) {
      toast(T("toast.markerNoTemplate", { name: name }), "error");
      return;
    }
    var packages = C.findMarkerApps(state.cfg, name);
    if (!packages.length) {
      toast(T("toast.markerNoApps"), "error");
      return;
    }
    state.search = "";
    state.modeFilter = "all";
    state.templateFilter = "";
    els.searchInput.value = "";
    els.modeFilter.value = "all";
    els.templateFilter.value = "";
    setSelection(packages);
    switchTab("apps");
    toast(T("toast.markerSelected", { n: packages.length }), "ok");
  }

  function removeMarker() {
    var name = state.markerName.trim();
    var placeholder = state.markerPlaceholder.trim();
    var templates = C.isObj(state.cfg.templates) ? state.cfg.templates : {};
    if (!name || !C.isObj(templates[name])) {
      toast(T("toast.markerMissingCurrent"));
      return;
    }
    if (
      !window.confirm(T("confirm.removeMarker", { name: name }))
    ) {
      return;
    }
    var before = JSON.stringify(state.cfg);
    var result = C.removeMarker(state.cfg, name, placeholder);
    if (!result.removedRefs && !result.deletedTemplate) {
      toast(T("toast.noChange"));
      return;
    }
    pushHistory(before);
    renderAll();
    toast(
      T("toast.markerRemoved", {
        n: result.removedRefs,
        refs: result.removedRefs,
        templateState: result.deletedTemplate
          ? T("toast.markerTemplateDeleted")
          : T("toast.markerTemplateKept")
      }),
      "ok"
    );
  }

  /* ------------------------------------------------------------------ */
  /* 导出 / 撤销                                                        */
  /* ------------------------------------------------------------------ */

  function downloadFile(filename, text) {
    var blob = new Blob([text], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function downloadConfig() {
    var validation = C.validateConfig(state.cfg, lang());
    if (validation.errors.length) {
      toast(T("toast.exportErrors"), "error");
      switchTab("export");
      return;
    }
    var text = C.serialize(state.cfg, els.prettyJson.checked);
    downloadFile(C.buildExportName(state.fileName), text);
    toast(T("toast.downloaded", { name: C.buildExportName(state.fileName) }), "ok");
  }

  function copyConfig() {
    var validation = C.validateConfig(state.cfg, lang());
    if (validation.errors.length) {
      toast(T("toast.exportErrors"), "error");
      switchTab("export");
      return;
    }
    var text = C.serialize(state.cfg, els.prettyJson.checked);
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () {
          toast(T("toast.copied"), "ok");
        },
        function () {
          fallbackCopy(text);
        }
      );
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      toast(T("toast.copied"), "ok");
    } catch (cause) {
      toast(T("toast.copyFailed"), "error");
    }
    area.remove();
  }

  function undo() {
    if (!state.history.length) return;
    state.future.push(JSON.stringify(state.cfg));
    state.cfg = JSON.parse(state.history.pop());
    if (state.detailPkg && !state.cfg.scope[state.detailPkg]) state.detailPkg = null;
    renderAll();
    toast(T("toast.undone"));
  }

  function redo() {
    if (!state.future.length) return;
    state.history.push(JSON.stringify(state.cfg));
    state.cfg = JSON.parse(state.future.pop());
    if (state.detailPkg && !state.cfg.scope[state.detailPkg]) state.detailPkg = null;
    renderAll();
    toast(T("toast.redone"));
  }

  /* ------------------------------------------------------------------ */
  /* 标签页                                                             */
  /* ------------------------------------------------------------------ */

  function switchTab(name) {
    state.activeTab = name;
    document.querySelectorAll(".tab").forEach(function (tab) {
      var active = tab.dataset.tab === name;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      panel.hidden = panel.id !== "tab-" + name;
    });
    if (name === "export") renderExport();
    if (name === "extra-settings") renderExtraSettings();
    if (name === "extra-apps") renderExtraApps();
  }

  /* ------------------------------------------------------------------ */
  /* 事件绑定                                                           */
  /* ------------------------------------------------------------------ */

  function bind() {
    els.dropzone = $("dropzone");
    els.workspace = $("workspace");
    els.loadError = $("loadError");
    els.fileInput = $("fileInput");
    els.fileName = $("fileName");
    els.fileMeta = $("fileMeta");
    els.warningBadge = $("warningBadge");
    els.dirtyBadge = $("dirtyBadge");
    els.langBtn = $("langBtn");
    els.exportTopBtn = $("exportTopBtn");
    els.undoBtn = $("undoBtn");
    els.redoBtn = $("redoBtn");
    els.newFileBtn = $("newFileBtn");
    els.searchInput = $("searchInput");
    els.modeFilter = $("modeFilter");
    els.templateFilter = $("templateFilter");
    els.selectionSummary = $("selectionSummary");
    els.filteredCount = $("filteredCount");
    els.appList = $("appList");
    els.presetGrid = $("presetGrid");
    els.presetSelectedCount = $("presetSelectedCount");
    els.settingsPresetGrid = $("settingsPresetGrid");
    els.settingsPresetSelectedCount = $("settingsPresetSelectedCount");
    els.markerName = $("markerName");
    els.markerPlaceholder = $("markerPlaceholder");
    els.markerStatus = $("markerStatus");
    els.appDetailPanel = $("appDetailPanel");
    els.detailTitle = $("detailTitle");
    els.detailMeta = $("detailMeta");
    els.detailBody = $("detailBody");
    els.detailClose = $("detailClose");
    els.detailSelectOnly = $("detailSelectOnly");
    els.esName = $("esName");
    els.esValue = $("esValue");
    els.esDb = $("esDb");
    els.esNull = $("esNull");
    els.esHook = $("esHook");
    els.esAddBtn = $("esAddBtn");
    els.esRemoveBtn = $("esRemoveBtn");
    els.extraSettingsTable = $("extraSettingsTable");
    els.extraSettingsSelectedCount = $("extraSettingsSelectedCount");
    els.eaPackages = $("eaPackages");
    els.eaVisibility = $("eaVisibility");
    els.eaAddBtn = $("eaAddBtn");
    els.eaRemoveBtn = $("eaRemoveBtn");
    els.eaClearBtn = $("eaClearBtn");
    els.extraAppsTable = $("extraAppsTable");
    els.extraAppsSelectedCount = $("extraAppsSelectedCount");
    els.validationBadge = $("validationBadge");
    els.validationBox = $("validationBox");
    els.diffSummary = $("diffSummary");
    els.diffList = $("diffList");
    els.exportFileName = $("exportFileName");
    els.downloadBtn = $("downloadBtn");
    els.copyBtn = $("copyBtn");
    els.prettyJson = $("prettyJson");
    els.resetBtn = $("resetBtn");
    els.resetBtn2 = $("resetBtn2");
    els.toast = $("toast");

    els.langBtn.addEventListener("click", function () {
      I18N.setLang(lang() === "zh" ? "en" : "zh");
      I18N.apply(document);
      updateLangButton();
      renderAll();
    });

    els.markerName.value = state.markerName;
    els.markerPlaceholder.value = state.markerPlaceholder;

    $("pickFileBtn").addEventListener("click", function () {
      els.fileInput.click();
    });
    $("loadSampleBtn").addEventListener("click", loadSample);
    els.newFileBtn.addEventListener("click", function () {
      els.fileInput.click();
    });
    els.fileInput.addEventListener("change", function () {
      readFile(els.fileInput.files[0]);
    });

    els.dropzone.addEventListener("click", function (event) {
      if (event.target.closest("button, a, input, label")) return;
      els.fileInput.click();
    });
    els.dropzone.addEventListener("dragover", function (event) {
      event.preventDefault();
      els.dropzone.classList.add("dragover");
    });
    els.dropzone.addEventListener("dragleave", function () {
      els.dropzone.classList.remove("dragover");
    });
    els.dropzone.addEventListener("drop", function (event) {
      event.preventDefault();
      els.dropzone.classList.remove("dragover");
      if (event.dataTransfer && event.dataTransfer.files) {
        readFile(event.dataTransfer.files[0]);
      }
    });

    els.undoBtn.addEventListener("click", undo);
    els.redoBtn.addEventListener("click", redo);
    els.exportTopBtn.addEventListener("click", downloadConfig);
    els.downloadBtn.addEventListener("click", downloadConfig);
    els.copyBtn.addEventListener("click", copyConfig);
    els.resetBtn.addEventListener("click", resetToOriginal);
    els.resetBtn2.addEventListener("click", resetToOriginal);
    els.prettyJson.addEventListener("change", function () {
      renderExport();
    });

    els.searchInput.addEventListener("input", function () {
      state.search = els.searchInput.value;
      renderAppList();
    });
    els.modeFilter.addEventListener("change", function () {
      state.modeFilter = els.modeFilter.value;
      renderAppList();
    });
    els.templateFilter.addEventListener("change", function () {
      state.templateFilter = els.templateFilter.value;
      renderAppList();
    });

    $("clearPresetsBtn").addEventListener("click", function () {
      var packages = selectedPackages();
      if (!packages.length) {
        toast(T("toast.selectApps"));
        return;
      }
      if (!window.confirm(T("confirm.clearPresets"))) return;
      mutate(function () {
        return C.clearPresets(state.cfg, packages, "applyPresets");
      }, T("toast.presetsCleared"));
    });

    $("clearSettingsPresetsBtn").addEventListener("click", function () {
      var packages = selectedPackages();
      if (!packages.length) {
        toast(T("toast.selectApps"));
        return;
      }
      if (!window.confirm(T("confirm.clearSettingsPresets"))) return;
      mutate(function () {
        return C.clearPresets(state.cfg, packages, "applySettingsPresets");
      }, T("toast.settingsPresetsCleared"));
    });

    $("selectAllBtn").addEventListener("click", function () {
      filteredApps().forEach(function (app) {
        state.selected.add(app.package);
      });
      renderAll();
    });
    $("selectNoneBtn").addEventListener("click", function () {
      filteredApps().forEach(function (app) {
        state.selected.delete(app.package);
      });
      renderAll();
    });
    $("invertBtn").addEventListener("click", function () {
      filteredApps().forEach(function (app) {
        if (state.selected.has(app.package)) state.selected.delete(app.package);
        else state.selected.add(app.package);
      });
      renderAll();
    });

    els.warningBadge.addEventListener("click", function () {
      switchTab("export");
    });

    els.appList.addEventListener("change", function (event) {
      var checkbox = event.target.closest("input[type=checkbox][data-pkg]");
      if (!checkbox) return;
      if (checkbox.checked) state.selected.add(checkbox.dataset.pkg);
      else state.selected.delete(checkbox.dataset.pkg);
      renderAll();
    });

    els.appList.addEventListener("click", function (event) {
      if (event.target.closest("input, button, a, label")) return;
      var row = event.target.closest(".app-row");
      if (!row) return;
      state.detailPkg = row.dataset.pkg;
      renderAppList();
      renderDetail();
      if (els.appDetailPanel && !els.appDetailPanel.hidden) {
        els.appDetailPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    els.presetGrid.addEventListener("click", function (event) {
      var buttonNode = event.target.closest("button[data-preset]");
      if (!buttonNode) return;
      applyPreset(buttonNode.dataset.preset, buttonNode.dataset.action);
    });
    els.settingsPresetGrid.addEventListener("click", function (event) {
      var buttonNode = event.target.closest("button[data-preset]");
      if (!buttonNode) return;
      applySettingsPreset(buttonNode.dataset.preset, buttonNode.dataset.action);
    });

    els.markerName.addEventListener("input", function () {
      state.markerName = els.markerName.value;
      renderMarkerStatus();
    });
    els.markerPlaceholder.addEventListener("input", function () {
      state.markerPlaceholder = els.markerPlaceholder.value;
      renderMarkerStatus();
    });
    $("makeMarkerBtn").addEventListener("click", makeMarker);
    $("selectMarkerBtn").addEventListener("click", selectByMarker);
    $("removeMarkerBtn").addEventListener("click", removeMarker);

    els.detailClose.addEventListener("click", function () {
      state.detailPkg = null;
      els.appDetailPanel.hidden = true;
      renderAppList();
    });
    els.detailSelectOnly.addEventListener("click", function () {
      if (!state.detailPkg) return;
      setSelection([state.detailPkg]);
      toast(T("toast.onlySelected", { pkg: state.detailPkg }), "ok");
    });
    els.detailBody.addEventListener("change", function (event) {
      var preset = event.target.closest("input[data-detail-preset]");
      if (preset) {
        toggleDetailPreset(preset.dataset.detailPreset, preset.checked);
        return;
      }
      var settingsPreset = event.target.closest("input[data-detail-settings-preset]");
      if (settingsPreset) {
        toggleDetailSettingsPreset(settingsPreset.dataset.detailSettingsPreset, settingsPreset.checked);
      }
    });
    els.detailBody.addEventListener("click", function (event) {
      var setting = event.target.closest("button[data-detail-setting-name]");
      if (setting) {
        removeDetailSetting(setting.dataset.detailSettingName, setting.dataset.detailSettingDb);
        return;
      }
      var extraApp = event.target.closest("button[data-detail-app]");
      if (extraApp) {
        removeDetailExtraApp(
          extraApp.dataset.detailApp,
          extraApp.dataset.detailAppVisible === "1"
        );
      }
    });

    els.esNull.addEventListener("change", function () {
      els.esValue.disabled = els.esNull.checked;
      if (els.esNull.checked) els.esValue.value = "";
    });
    els.esAddBtn.addEventListener("click", addExtraSettingFromForm);
    els.esRemoveBtn.addEventListener("click", removeExtraSettingFromForm);
    $("esClearBtn").addEventListener("click", function () {
      var packages = selectedPackages();
      if (!packages.length) {
        toast(T("toast.selectApps"));
        return;
      }
      if (!window.confirm(T("confirm.clearExtraSettings"))) return;
      mutate(function () {
        return C.clearExtraSettings(state.cfg, packages);
      }, T("toast.extraSettingsCleared"));
    });
    els.extraSettingsTable.addEventListener("click", function (event) {
      var buttonNode = event.target.closest("button[data-extra-setting-name]");
      if (!buttonNode) return;
      removeExtraSettingByRow(
        buttonNode.dataset.extraSettingName,
        buttonNode.dataset.extraSettingDb
      );
    });

    els.eaAddBtn.addEventListener("click", function () {
      addOrRemoveExtraApps("add");
    });
    els.eaRemoveBtn.addEventListener("click", function () {
      addOrRemoveExtraApps("remove");
    });
    els.eaClearBtn.addEventListener("click", clearExtraAppsForSelection);
    els.extraAppsTable.addEventListener("click", function (event) {
      var buttonNode = event.target.closest("button[data-extra-app]");
      if (!buttonNode) return;
      var packages = selectedPackages();
      mutate(function () {
        return C.setExtraApp(
          state.cfg,
          packages,
          buttonNode.dataset.extraApp,
          buttonNode.dataset.extraAppVisible === "1",
          "remove"
        );
      }, T("toast.extraAppRowRemoved"));
    });

    document.querySelectorAll(".tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        switchTab(tab.dataset.tab);
      });
    });

    window.addEventListener("keydown", function (event) {
      var meta = event.ctrlKey || event.metaKey;
      if (!meta) return;
      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      }
    });

    window.addEventListener("beforeunload", function (event) {
      if (state.cfg && isDirty()) {
        event.preventDefault();
        event.returnValue = "";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (window.__HMA_EDITOR_READY__) return;
    window.__HMA_EDITOR_READY__ = true;
    I18N.init();
    bind();
    updateLangButton();
    switchTab("apps");
  });
})();
