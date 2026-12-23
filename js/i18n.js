/*
 * Tiny bilingual dictionary for the HMA-OSS Preset Editor.
 *
 * The page is authored in Chinese and translated at runtime. Language order:
 *   1. ?lang=zh / ?lang=en
 *   2. localStorage preference (language only, never the config)
 *   3. navigator.languages / navigator.language
 *   4. English fallback
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.HMAI18N = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var STORAGE_KEY = "hma-editor-lang";

  var DICT = {
    zh: {
      "app.title": "HMA-OSS 预设编辑器",
      "app.subtitle": "本地离线，不上传配置",
      "app.description": "离线编辑 HMA-OSS 配置备份：批量添加/删除应用预设、设置预设、额外设置与额外可见应用。",
      "app.aria": "HMA-OSS 预设编辑器",
      "app.footer1": "非官方工具，与 HMA-OSS 作者无关。",
      "app.footer2": "配置只在本地解析；没有后端、没有统计、没有上传。",

      "action.undo": "撤销",
      "action.redo": "重做",
      "action.undoTitle": "撤销 (Ctrl+Z)",
      "action.redoTitle": "重做 (Ctrl+Shift+Z)",
      "action.open": "打开备份",
      "action.export": "导出配置",
      "action.reset": "恢复原文件",
      "action.langAria": "切换界面语言",
      "action.langTitle": "切换界面语言",

      "badge.dirty": "已修改",
      "workbench.label": "工作集",
      "preview.caption": "目标应用看到的列表",
      "preview.visible": "可见",
      "preview.hidden": "已隐藏",
      "list.sep": "；",
      "badge.warnings": "{n} 条提示",

      "drop.aria": "导入 HMA-OSS 配置",
      "drop.title": "把 <span class=\"nowrap\">HMA-OSS</span> 配置备份拖进来",
      "drop.desc": "支持 HMA-OSS 的「备份配置」JSON，也支持模块目录里的 <code>config.json</code>。文件只在浏览器里处理，不会上传。",
      "drop.pick": "选择 JSON 文件",
      "drop.newBlank": "新建空白配置",
      "drop.sample": "载入示例",
      "drop.feature1": "批量添加 / 删除 7 种应用预设",
      "drop.feature2": "设置预设、额外设置、额外可见应用",
      "drop.feature3": "按应用、按模板、按 HMA-OSS 标记选择目标",

      "tabs.aria": "编辑器分区",
      "tabs.apps": "应用与预设",
      "tabs.extraSettings": "额外设置",
      "tabs.extraApps": "额外应用",

      "tabs.templates": "模板",
      "templates.appTitle": "应用模板",
      "templates.settingsTitle": "设置模板",
      "templates.appDesc": "黑名单模板会隐藏 appList 里的应用；白名单模板只让 appList 里的应用可见。模板模式必须与目标应用一致。",
      "templates.settingsDesc": "设置模板会覆盖目标应用读到的 SettingsProvider 值；同一组设置可以应用到多个应用。",
      "templates.namePlaceholder": "模板名",
      "templates.create": "创建",
      "templates.empty": "还没有应用模板",
      "templates.emptySettings": "还没有设置模板",
      "templates.appListCount": "appList {n}",
      "templates.settingsCount": "设置项 {n}",
      "templates.appliedCount": "已应用 {n}",
      "templates.mismatched": "{n} 个应用模式不匹配",
      "templates.edit": "编辑",
      "templates.apply": "应用到选中",
      "templates.remove": "从选中移除",
      "templates.delete": "删除",
      "templates.emptyAppList": "appList 为空；HMA-OSS 导出时会删除这个模板",
      "templates.emptySettingsList": "设置列表为空；HMA-OSS 导出时会删除这个模板",
      "templates.editTitle": "编辑模板",
      "templates.editAppTitle": "编辑应用模板",
      "templates.editSettingsTitle": "编辑设置模板",
      "templates.editorAppMeta": "appList {apps} 项，已应用 {applied}",
      "templates.editorSettingsMeta": "设置项 {items} 个，已应用 {applied}",
      "templates.name": "模板名",
      "templates.mode": "模式",
      "templates.appList": "应用列表（黑名单=隐藏 / 白名单=可见的包）",
      "templates.packagePlaceholder": "com.example.app",
      "templates.addPackage": "添加包名",
      "templates.addPlaceholder": "加入占位包（标记用）",
      "templates.appEditorHint": "黑名单模板里的应用会被隐藏；白名单模板只让这些应用可见。空 appList 的模板会被 HMA-OSS 清理。",
      "templates.settingsList": "设置项",
      "templates.addSetting": "添加设置项",
      "templates.settingsEditorHint": "同一个设置名 + 数据库会被替换；空设置列表的模板会被 HMA-OSS 清理。",
      "templates.nameExists": "同名模板已存在",
      "templates.nameEmpty": "模板名不能为空",
      "templates.created": "已创建模板「{name}」",
      "templates.renamed": "已改名为「{name}」，更新了 {refs} 个应用的引用",
      "templates.modeChanged": "已切换模式，移除了 {n} 个不匹配的应用引用",
      "templates.missing": "模板不存在",
      "templates.deleteConfirm": "删除模板「{name}」以及所有应用对它的引用？",
      "templates.deleteSettingsConfirm": "删除设置模板「{name}」以及所有应用对它的引用？",
      "templates.deleted": "模板已删除，移除了 {refs} 个应用引用",
      "templates.packagesAdded": "已添加 {n} 个包",
      "templates.applyResult": "已应用到 {n} 个应用",
      "templates.applySkipped": "已更新：{changed} 个应用；跳过（模式不匹配）：{skipped} 个",
      "templates.settingAdded": "已添加设置项",
      "templates.panelTitle": "模板",
      "templates.selectionHint": "「应用到选中」使用的是左侧「目标应用」里勾选的应用；模板模式必须与目标应用一致。",
      "detail.appTemplates": "应用模板",
      "detail.settingsTemplates": "设置模板",
      "detail.noTemplates": "没有匹配当前模式的模板",
      "detail.mismatchedTemplates": "另有 {n} 个已应用模板与当前模式不匹配",
      "tabs.export": "检查与导出",

      "apps.title": "目标应用",
      "apps.searchAria": "搜索包名",
      "apps.searchPlaceholder": "搜索包名…",
      "apps.addAria": "要添加的应用包名",
      "apps.addPlaceholder": "com.example.app",
      "apps.addApp": "添加应用",
      "apps.quickAddAria": "社区应用名单",
      "apps.quickAdd": "快速添加",
      "apps.quickAddHint": "从社区维护的国产应用名单按分组添加；已有应用会跳过，模式使用上面的选择。",
      "apps.onlineMeta": "联网补全应用名和图标",
      "apps.onlineMetaHint": "默认不联网。勾选后会把当前配置里的包名发送给 App-Tracker 查询名称，并从它的图标接口加载图标。",
      "apps.mode": "模式",
      "apps.modeAll": "全部",
      "apps.modeBlacklist": "黑名单",
      "apps.modeWhitelist": "白名单",
      "apps.template": "已应用模板",
      "apps.templateAll": "全部模板",
      "apps.selectAll": "全选",
      "apps.selectNone": "全不选",
      "apps.invert": "反选",
      "apps.hint": "点击行只选中该应用；勾选框可多选。预设、额外设置、额外应用和模板操作都作用于已选应用。",
      "apps.removeSelected": "移除选中应用配置",
      "apps.selectedSummary": "已选 {selected} / {total} 个已启用应用",
      "apps.presetsTitle": "应用预设",
      "apps.presetsDesc": "对选中的目标应用批量添加或移除。未知预设会保留但不显示。应用预设是黑名单语义，白名单应用也会隐藏命中的包。",
      "apps.clearPresets": "清空选中应用的全部应用预设",
      "apps.presetSelectedBadge": "已选 {n}",

      "preset.all": "全部 {n}",
      "preset.selected": "已选 {n}",
      "preset.add": "+ 选中",
      "preset.remove": "− 选中",
      "preset.unknownNote": "配置里还有未知预设（保留不动）：{names}",

      "marker.summary": "HMA-OSS 侧预选（可选）",
      "marker.subtitle": "用黑名单模板在 HMA-OSS 里提前勾选目标",
      "marker.intro": "HMA-OSS 导出备份时会删除 <strong>appList 为空</strong>的模板，并移除对应 <code>applyTemplates</code> 引用。所以这里用一个 <strong>不存在的占位包名</strong>让模板非空，实际不会隐藏任何应用。生成的标记配置会包含当前编辑内容（包括还没导出的修改）。",
      "marker.name": "标记模板名",
      "marker.placeholder": "占位包名",
      "marker.make": "① 生成标记配置",
      "marker.select": "② 按标记选择应用",
      "marker.remove": "移除标记",
      "marker.step1": "生成并下载 <code>*.marker.json</code>，在 HMA-OSS 里「还原配置」导入它。",
      "marker.step2": "在 HMA-OSS 里给目标应用勾选这个模板：应用设置 → 模板设置 → 应用模板。",
      "marker.step3": "从 HMA-OSS 再导出备份，回到这里重新载入，点「按标记选择应用」。",
      "marker.warning": "不要在 HMA-OSS 里运行「清除残留配置」，也不要打开这个模板编辑它的应用列表：占位包不在应用选择器里，保存后会被移除，模板变空就会被清理。标记模板是黑名单模板，只能被黑名单模式的应用勾选。",
      "marker.statusNeedName": "请填写标记模板名",
      "marker.statusMissing": "当前文件里没有模板「{name}」",
      "marker.statusExists": "模板「{name}」存在：{mode}，appList {count} 项，已应用：{applied}",
      "marker.statusPlaceholder": "包含占位包 {placeholder}",
      "marker.statusWhitelist": "警告：黑名单应用无法勾选白名单模板",

      "detail.title": "应用详情",
      "detail.close": "关闭详情",
      "detail.only": "只选中这个应用",
      "detail.removeApp": "移除应用配置",
      "detail.metaPresets": "应用预设：{n}",
      "detail.metaTemplates": "模板：{names}",
      "detail.presets": "应用预设",
      "detail.settings": "设置预设",
      "detail.extraSettings": "额外设置",
      "detail.extraApps": "额外应用",
      "detail.templates": "已应用模板",
      "detail.whitelistWarning": "这个应用是白名单模式。应用预设仍然会隐藏命中的包，不会变成可见列表。",
      "detail.none": "无",
      "detail.settingName": "设置名",
      "detail.value": "值",
      "detail.database": "库",
      "detail.remove": "移除",
      "detail.visible": "额外可见",
      "detail.hidden": "额外不可见",
      "detail.removeAria": "移除 {name}",

      "settings.title": "设置预设",
      "settings.desc": "对选中的目标应用伪装 SettingsProvider 的值。和 HMA-OSS 的「设置预设」一致。",
      "settings.clear": "清空选中应用的全部设置预设",
      "settings.note": "提醒：设置预设会改变目标应用读到的系统设置项，银行类应用可能出现异常；建议先只选中一个应用做小范围测试。",

      "extraSettings.title": "额外设置",
      "extraSettings.desc": "直接写入 HMA-OSS 的 <code>extraSettings.settingsList</code>。同名同库会被替换。",
      "extraSettings.name": "设置名",
      "extraSettings.value": "值",
      "extraSettings.database": "数据库",
      "extraSettings.null": "值设为 null（让目标应用读不到该项）",
      "extraSettings.hook": "connectToHook（输入法类设置可能需要）",
      "extraSettings.add": "添加到选中应用",
      "extraSettings.remove": "从选中应用移除",
      "extraSettings.clear": "清空选中应用的全部额外设置",
      "extraSettings.tableTitle": "选中应用里的额外设置",
      "extraSettings.emptySelect": "先在「应用与预设」里选择目标应用",
      "extraSettings.empty": "选中应用没有额外设置",
      "extraSettings.tableName": "设置名",
      "extraSettings.tableValue": "值",
      "extraSettings.tableDb": "库",
      "extraSettings.tableCount": "应用数",
      "extraSettings.multipleValues": "多个值",
      "extraSettings.removeRow": "从选中移除",

      "extraApps.title": "额外应用",
      "extraApps.desc": "按每个应用自己的黑/白名单自动写入正确字段：黑名单的“可见”写 <code>extraOppositeAppList</code>，白名单的“可见”写 <code>extraAppList</code>。",
      "extraApps.label": "包名，一行一个或用逗号分隔",
      "extraApps.type": "类型",
      "extraApps.visible": "额外可见",
      "extraApps.hidden": "额外不可见",
      "extraApps.add": "添加",
      "extraApps.remove": "移除",
      "extraApps.clear": "清空选中应用",
      "extraApps.tableTitle": "选中应用里的额外应用",
      "extraApps.emptySelect": "先在「应用与预设」里选择目标应用",
      "extraApps.empty": "选中应用没有额外应用",
      "extraApps.tablePackage": "包名",
      "extraApps.tableVisible": "额外可见",
      "extraApps.tableHidden": "额外不可见",
      "extraApps.removeVisible": "移除可见",
      "extraApps.removeHidden": "移除不可见",

      "review.jump": "检查与导出",
      "export.checkTitle": "检查",
      "export.checkDesc": "导出前会检查结构，只警告不会自动改你的文件。",
      "export.validationErrors": "{n} 个错误",
      "export.validationWarnings": "{n} 条提示",
      "export.validationPass": "通过",
      "export.validationOk": "结构检查通过，可以导出。",
      "export.validationBlocked": "存在错误时禁止导出；请修复或重新载入原始备份。",
      "export.diffTitle": "变更摘要",
      "export.metricChangedApps": "变更应用",
      "export.metricChangePoints": "变更点",
      "export.metricSelected": "已选应用",
      "export.metricTotal": "总应用",
      "export.noChanges": "还没有修改",
      "export.addedApp": "（新增应用配置）",
      "export.removedApp": "（删除应用配置）",
      "export.topLevel": "顶层配置",
      "export.exportTitle": "导出",
      "export.pretty": "格式化 JSON（体积更大，便于人工查看；HMA-OSS 两种都能导入）",
      "export.download": "下载配置",
      "export.copy": "复制 JSON",
      "export.reset": "恢复原文件",
      "export.note": "<strong>导回 HMA-OSS：</strong>主页 → 备份 &amp; 还原 → 还原配置 → 选择文件。保持「还原设置」勾选，应用列表用 <strong>覆盖</strong>，不要用「增量」。导入前建议先在 HMA-OSS 里再备份一次当前配置。",
      "export.approxKb": "约 {n} KB",
      "export.fileMeta": "{name}（{size}）",

      "file.version": "configVersion {version}",
      "file.apps": "{count} 个已启用应用",
      "file.modes": "黑名单 {black} / 白名单 {white}",
      "file.warningCount": "{n} 条提示",

      "templateFilter.all": "全部模板",
      "templateFilter.item": "{name}（{mode}，应用：{applied}）",
      "templateFilter.black": "黑",
      "templateFilter.white": "白",

      "appList.empty": "没有匹配的应用",
      "appList.selectAria": "选择 {pkg}",
      "appList.modeBlacklist": "黑名单",
      "appList.modeWhitelist": "白名单",
      "appList.tagPresets": "预设：{n}",
      "appList.tagTemplates": "模板：{n}",
      "appList.tagExtraApps": "额外应用：{n}",
      "appList.tagExtraSettings": "额外设置：{n}",

      "toast.noChange": "没有变化",
      "toast.loadErrorPrefix": "文件无法载入：{msg}",
      "toast.loadedWarnings": "已载入；有 {n} 条提示，见「检查与导出」",
      "toast.loadedApps": "已载入 {n} 个已启用应用",
      "toast.newConfig": "已创建空白配置，在左侧添加应用后开始编辑",
      "toast.appAdded": "已添加应用 {pkg}（{mode}）",
      "toast.appPackageEmpty": "填写要添加的应用包名",
      "toast.appPackageInvalid": "包名格式不对：需要字母、数字、下划线和点（至少两段）",
      "toast.appExists": "这个应用已经在配置里了",
      "toast.appAddFailed": "添加应用失败",
      "toast.appRemoved": "已从配置移除 {pkg}",
      "toast.appsRemoved": "已从配置移除 {n} 个应用",
      "toast.appRemoveFailed": "移除应用失败，它可能已经不在配置里",
      "toast.quickAdded": "已添加 {added} 个应用并选中（跳过 {skipped} 个已存在/无效）",
      "toast.quickAddNone": "没有可添加的新应用",
      "toast.quickAddFailed": "快速添加失败",
      "toast.onlineMetaStarted": "正在联网查询缺少名称的应用…",
      "toast.onlineMetaDone": "已补全 {n} 个应用名称",
      "toast.onlineMetaNoMatch": "没有找到可补全的应用名称；图标会按需联网加载",
      "toast.onlineMetaNothing": "没有需要在线查询的应用名称；图标会按需联网加载",
      "toast.onlineMetaFailed": "联网补全失败，请检查网络后重试",
      "toast.onlineMetaOff": "已关闭联网补全",
      "toast.resetDone": "已恢复原文件",
      "toast.presetUpdated": "{name}：已更新 {n} 个应用",
      "toast.presetsCleared": "已清空 {n} 个应用的应用预设",
      "toast.settingsPresetsCleared": "已清空 {n} 个应用的设置预设",
      "toast.extraSettingsAdded": "额外设置：已写入 {n} 个应用",
      "toast.extraSettingsRemoved": "额外设置：已从 {n} 个应用移除",
      "toast.extraSettingRowRemoved": "已从 {n} 个应用移除 {name}",
      "toast.extraSettingsCleared": "已清空 {n} 个应用的额外设置",
      "toast.extraAppsAdded": "已添加额外应用，影响 {n} 个应用",
      "toast.extraAppsRemoved": "已移除额外应用，影响 {n} 个应用",
      "toast.extraAppsCleared": "已清空 {n} 个应用的额外应用列表",
      "toast.extraAppRowRemoved": "已从 {n} 个应用移除该额外应用",
      "toast.markerCreated": "已生成标记配置：模板「{name}」，占位包 {placeholder}",
      "toast.markerFilled": "模板「{name}」原本为空，已补上占位包并生成配置",
      "toast.markerExisting": "模板「{name}」已存在（appList {count} 项），将直接使用；注意它可能隐藏其它应用",
      "toast.markerSelected": "已按标记选中 {n} 个应用",
      "toast.markerRemoved": "已移除 {refs} 个引用，{templateState}",
      "toast.markerTemplateDeleted": "模板已删除",
      "toast.markerTemplateKept": "模板保留（appList 不为空）",
      "toast.downloaded": "已下载 {name}",
      "toast.copied": "已复制 JSON 到剪贴板",
      "toast.copyFailed": "复制失败，请用下载",
      "toast.undone": "已撤销",
      "toast.redone": "已重做",
      "toast.onlySelected": "只选中了 {pkg}",
      "toast.selectApps": "先选择目标应用",
      "toast.selectAppsLeft": "先在左侧选择目标应用",
      "toast.markerNeedName": "填写标记模板名",
      "toast.markerNoTemplate": "当前文件里没有模板「{name}」",
      "toast.markerNoApps": "没有应用应用了这个模板；先在 HMA-OSS 里勾选它再导出",
      "toast.markerMissingCurrent": "当前文件里没有这个标记模板",
      "toast.markerWhiteName": "同名模板是白名单模板，请换一个名字",
      "toast.markerInvalidPlaceholder": "占位包名只能包含字母、数字、下划线和点",
      "toast.markerNameEmpty": "标记模板名不能为空",
      "toast.markerPlaceholderEmpty": "占位包名不能为空",
      "toast.markerConfigErrors": "当前配置有错误，先修复或恢复原文件再生成标记",
      "toast.settingsNameEmpty": "设置名不能为空",
      "toast.settingsRemoveNameEmpty": "填写要移除的设置名",
      "toast.packagesEmpty": "填写至少一个包名",
      "toast.exportErrors": "配置有错误，先看「检查与导出」",

      "error.fileTooLarge": "文件超过 10 MB，这不像是 HMA-OSS 配置",
      "error.readFile": "读取文件失败：{msg}",
      "error.fetchUnsupported": "当前环境不支持 fetch，请直接拖入文件",
      "error.sampleFailed": "示例读取失败；用 file:// 直接打开时请改为拖入文件",

      "confirm.discard": "当前修改还没导出，确定丢弃并载入新文件？",
      "confirm.reset": "恢复到这个文件刚载入时的状态？当前修改会丢失。",
      "confirm.removeApp": "从配置里移除 {pkg}？它的预设、额外设置和额外应用配置会一起删除。",
      "confirm.removeApps": "从配置里移除选中的 {n} 个应用？它们的预设、额外设置和额外应用配置会一起删除。",
      "confirm.quickAdd": "将从「{name}」添加 {count} 个应用到目标应用（{mode}）？已经存在的会跳过。",
      "confirm.onlineMeta": "开启后会把当前配置里的应用包名发送给第三方 App-Tracker 来查询名称和图标，确定继续吗？",
      "confirm.clearPresets": "清空选中应用的全部应用预设？",
      "confirm.clearSettingsPresets": "清空选中应用的全部设置预设？",
      "confirm.clearExtraSettings": "清空选中应用的全部额外设置？",
      "confirm.clearExtraApps": "清空选中应用的两个额外应用列表？",
      "confirm.removeMarker": "移除模板「{name}」以及所有应用对它的引用？如果这是你已有的业务模板，请不要继续。",
      "confirm.whitelistPresets": "选中的 {selected} 个应用里有 {whitelist} 个是白名单模式。\n\nHMA-OSS 的应用预设在白名单模式下仍然会隐藏命中的包，而不是把它当作可见列表。仍要继续吗？",

      "mode.blacklist": "黑名单",
      "mode.whitelist": "白名单"
    },

    en: {
      "app.title": "HMA-OSS Preset Editor",
      "app.subtitle": "Offline editor, config stays in the browser",
      "app.description": "Offline editor for HMA-OSS config backups: batch app presets, settings presets, extra settings and extra visible apps.",
      "app.aria": "HMA-OSS Preset Editor",
      "app.footer1": "Unofficial tool. Not affiliated with the HMA-OSS project.",
      "app.footer2": "Configs are parsed locally. No backend, no analytics, no upload.",

      "action.undo": "Undo",
      "action.redo": "Redo",
      "action.undoTitle": "Undo (Ctrl+Z)",
      "action.redoTitle": "Redo (Ctrl+Shift+Z)",
      "action.open": "Open backup",
      "action.export": "Export config",
      "action.reset": "Reset to loaded file",
      "action.langAria": "Switch language",
      "action.langTitle": "Switch language",

      "badge.dirty": "Modified",
      "workbench.label": "Working set",
      "preview.caption": "What a target app sees",
      "preview.visible": "Visible",
      "preview.hidden": "Hidden",
      "list.sep": "; ",
      "badge.warnings": "{n} warnings",

      "drop.aria": "Import HMA-OSS config",
      "drop.title": "Drop an HMA-OSS config backup",
      "drop.desc": 'Accepts HMA-OSS "Backup config" JSON and the module\'s <code>config.json</code>. Everything is processed locally in your browser; nothing is uploaded.',
      "drop.pick": "Choose JSON file",
      "drop.newBlank": "Create blank config",
      "drop.sample": "Load sample",
      "drop.feature1": "Batch add / remove 7 app presets",
      "drop.feature2": "Settings presets, extra settings, extra visible apps",
      "drop.feature3": "Select targets by app, template or HMA-OSS marker",

      "tabs.aria": "Editor sections",
      "tabs.apps": "Apps & presets",
      "tabs.extraSettings": "Extra settings",
      "tabs.extraApps": "Extra apps",

      "tabs.templates": "Templates",
      "templates.appTitle": "App templates",
      "templates.settingsTitle": "Settings templates",
      "templates.appDesc": "A blacklist template hides the apps in appList; a whitelist template makes only those apps visible. The template mode must match the target app.",
      "templates.settingsDesc": "A settings template overrides the SettingsProvider values the target app reads; the same set can be applied to multiple apps.",
      "templates.namePlaceholder": "Template name",
      "templates.create": "Create",
      "templates.empty": "No app templates yet",
      "templates.emptySettings": "No settings templates yet",
      "templates.appListCount": "appList: {n}",
      "templates.settingsCount": "Settings: {n}",
      "templates.appliedCount": "Applied: {n}",
      "templates.mismatched": "{n} apps with mismatched mode",
      "templates.edit": "Edit",
      "templates.apply": "Apply to selected",
      "templates.remove": "Remove from selected",
      "templates.delete": "Delete",
      "templates.emptyAppList": "appList is empty; HMA-OSS removes this template on export",
      "templates.emptySettingsList": "Settings list is empty; HMA-OSS removes this template on export",
      "templates.editTitle": "Edit template",
      "templates.editAppTitle": "Edit app template",
      "templates.editSettingsTitle": "Edit settings template",
      "templates.editorAppMeta": "appList entries: {apps}, applied: {applied}",
      "templates.editorSettingsMeta": "Settings: {items}, applied: {applied}",
      "templates.name": "Template name",
      "templates.mode": "Mode",
      "templates.appList": "App list (blacklist = hidden; whitelist = visible)",
      "templates.packagePlaceholder": "com.example.app",
      "templates.addPackage": "Add package",
      "templates.addPlaceholder": "Add placeholder (marker)",
      "templates.appEditorHint": "Apps in a blacklist template are hidden; a whitelist template makes only those apps visible. Templates with an empty appList are removed by HMA-OSS.",
      "templates.settingsList": "Settings",
      "templates.addSetting": "Add setting",
      "templates.settingsEditorHint": "The same name + database is replaced. Templates with an empty settings list are removed by HMA-OSS.",
      "templates.nameExists": "A template with that name already exists",
      "templates.nameEmpty": "Template name cannot be empty",
      "templates.created": "Created template “{name}”",
      "templates.renamed": "Renamed to “{name}”; updated {refs} app references",
      "templates.modeChanged": "Mode changed; removed {n} mismatched app references",
      "templates.missing": "Template not found",
      "templates.deleteConfirm": "Delete template “{name}” and all app references to it?",
      "templates.deleteSettingsConfirm": "Delete settings template “{name}” and all app references to it?",
      "templates.deleted": "Template deleted; removed {refs} app references",
      "templates.packagesAdded": "Added {n} package(s)",
      "templates.applyResult": "Applied to {n} apps",
      "templates.applySkipped": "Updated: {changed} apps; skipped (mode mismatch): {skipped}",
      "templates.settingAdded": "Setting added",
      "templates.panelTitle": "Templates",
      "templates.selectionHint": "“Apply to selected” uses the apps selected in “Target apps” on the left; the template mode must match the target app.",
      "detail.appTemplates": "App templates",
      "detail.settingsTemplates": "Settings templates",
      "detail.noTemplates": "No templates match the current mode",
      "detail.mismatchedTemplates": "{n} applied templates have a mismatched mode",
      "tabs.export": "Review & export",

      "apps.title": "Target apps",
      "apps.searchAria": "Search package name",
      "apps.searchPlaceholder": "Search package name…",
      "apps.addAria": "Package name to add",
      "apps.addPlaceholder": "com.example.app",
      "apps.addApp": "Add app",
      "apps.quickAddAria": "Community app lists",
      "apps.quickAdd": "Quick add",
      "apps.quickAddHint": "Add a group from the community-maintained Chinese app list; existing apps are skipped and the mode above is used.",
      "apps.onlineMeta": "Fetch app names and icons online",
      "apps.onlineMetaHint": "Offline by default. When enabled, package names in this config are sent to App-Tracker to look up names and load icons.",
      "apps.mode": "Mode",
      "apps.modeAll": "All",
      "apps.modeBlacklist": "Blacklist",
      "apps.modeWhitelist": "Whitelist",
      "apps.template": "Applied template",
      "apps.templateAll": "All templates",
      "apps.selectAll": "Select all",
      "apps.selectNone": "Select none",
      "apps.invert": "Invert",
      "apps.hint": "Click a row to select only that app; use the checkboxes to select several. Presets, extra settings, extra apps and templates all act on the selected apps.",
      "apps.removeSelected": "Remove selected app configs",
      "apps.selectedSummary": "Selected {selected} / {total} enabled apps",
      "apps.presetsTitle": "App presets",
      "apps.presetsDesc": "Batch add or remove presets on the selected targets. Unknown presets are kept but not shown. App presets are blacklist-style: they also hide matched packages from whitelist apps.",
      "apps.clearPresets": "Clear all app presets on selected apps",
      "apps.presetSelectedBadge": "Selected {n}",

      "preset.all": "All: {n}",
      "preset.selected": "Selected: {n}",
      "preset.add": "+ Selected",
      "preset.remove": "− Selected",
      "preset.unknownNote": "Unknown presets kept as-is: {names}",

      "marker.summary": "HMA-OSS-side preselection (optional)",
      "marker.subtitle": "Preselect targets in HMA-OSS with a blacklist template",
      "marker.intro": "When exporting, HMA-OSS removes templates whose <strong>appList is empty</strong> and drops the matching <code>applyTemplates</code> references. This tool therefore uses a <strong>non-installed placeholder package</strong> to keep the template non-empty; it hides nothing real. The generated marker config includes your current edits, including unsaved changes.",
      "marker.name": "Marker template name",
      "marker.placeholder": "Placeholder package",
      "marker.make": "① Generate marker config",
      "marker.select": "② Select by marker",
      "marker.remove": "Remove marker",
      "marker.step1": "Generate and download <code>*.marker.json</code>, then import it in HMA-OSS via “Restore config”.",
      "marker.step2": "In HMA-OSS, apply this template to target apps: App settings → Template settings → App templates.",
      "marker.step3": "Export a backup from HMA-OSS, reload it here, then click “Select by marker”.",
      "marker.warning": "Do not run “Clear leftover configs” in HMA-OSS, and do not open this template to edit its app list: the placeholder is not in HMA-OSS's app picker and will be dropped on save, leaving an empty template that gets cleaned up. The marker is a blacklist template, so only blacklist apps can apply it.",
      "marker.statusNeedName": "Enter a marker template name",
      "marker.statusMissing": "Template “{name}” is not in this file",
      "marker.statusExists": "Template “{name}” exists: {mode}, {count} appList entries, applied: {applied}",
      "marker.statusPlaceholder": "Contains placeholder {placeholder}",
      "marker.statusWhitelist": "Warning: blacklist apps cannot apply a whitelist template",

      "detail.title": "App details",
      "detail.close": "Close details",
      "detail.only": "Select only this app",
      "detail.removeApp": "Remove app config",
      "detail.metaPresets": "App presets: {n}",
      "detail.metaTemplates": "Templates: {names}",
      "detail.presets": "App presets",
      "detail.settings": "Settings presets",
      "detail.extraSettings": "Extra settings",
      "detail.extraApps": "Extra apps",
      "detail.templates": "Applied templates",
      "detail.whitelistWarning": "This app is in whitelist mode. App presets still hide matched packages; they do not become visible apps.",
      "detail.none": "None",
      "detail.settingName": "Name",
      "detail.value": "Value",
      "detail.database": "Database",
      "detail.remove": "Remove",
      "detail.visible": "Extra visible",
      "detail.hidden": "Extra hidden",
      "detail.removeAria": "Remove {name}",

      "settings.title": "Settings presets",
      "settings.desc": "Spoof SettingsProvider values for the selected targets. Same as HMA-OSS's “Settings presets”.",
      "settings.clear": "Clear all settings presets on selected apps",
      "settings.note": "Settings presets change the system settings the target app reads. Banking apps may misbehave; start with a single selected app.",

      "extraSettings.title": "Extra settings",
      "extraSettings.desc": "Writes directly to HMA-OSS's <code>extraSettings.settingsList</code>. Same name + database is replaced.",
      "extraSettings.name": "Name",
      "extraSettings.value": "Value",
      "extraSettings.database": "Database",
      "extraSettings.null": "Set value to null (hide the setting from the target app)",
      "extraSettings.hook": "connectToHook (may be needed for input-method settings)",
      "extraSettings.add": "Add to selected apps",
      "extraSettings.remove": "Remove from selected apps",
      "extraSettings.clear": "Clear all extra settings on selected apps",
      "extraSettings.tableTitle": "Extra settings on selected apps",
      "extraSettings.emptySelect": "Select target apps in “Apps & presets” first",
      "extraSettings.empty": "The selected apps have no extra settings",
      "extraSettings.tableName": "Name",
      "extraSettings.tableValue": "Value",
      "extraSettings.tableDb": "Database",
      "extraSettings.tableCount": "Apps",
      "extraSettings.multipleValues": "Multiple values",
      "extraSettings.removeRow": "Remove from selected",

      "extraApps.title": "Extra apps",
      "extraApps.desc": "Writes the correct field for each app's mode: “visible” in blacklist mode goes to <code>extraOppositeAppList</code>; “visible” in whitelist mode goes to <code>extraAppList</code>.",
      "extraApps.label": "Package names, one per line or comma-separated",
      "extraApps.type": "Type",
      "extraApps.visible": "Extra visible",
      "extraApps.hidden": "Extra hidden",
      "extraApps.add": "Add",
      "extraApps.remove": "Remove",
      "extraApps.clear": "Clear selected apps",
      "extraApps.tableTitle": "Extra apps on selected apps",
      "extraApps.emptySelect": "Select target apps in “Apps & presets” first",
      "extraApps.empty": "The selected apps have no extra apps",
      "extraApps.tablePackage": "Package",
      "extraApps.tableVisible": "Extra visible",
      "extraApps.tableHidden": "Extra hidden",
      "extraApps.removeVisible": "Remove visible",
      "extraApps.removeHidden": "Remove hidden",

      "review.jump": "Review & export",
      "export.checkTitle": "Review",
      "export.checkDesc": "The structure is checked before export. Warnings never modify your file automatically.",
      "export.validationErrors": "{n} errors",
      "export.validationWarnings": "{n} warnings",
      "export.validationPass": "Passed",
      "export.validationOk": "Structure check passed. Ready to export.",
      "export.validationBlocked": "Export is blocked while errors exist. Fix them or reload the original backup.",
      "export.diffTitle": "Change summary",
      "export.metricChangedApps": "Changed apps",
      "export.metricChangePoints": "Changes",
      "export.metricSelected": "Selected",
      "export.metricTotal": "Total apps",
      "export.noChanges": "No changes yet",
      "export.addedApp": " (new app config)",
      "export.removedApp": " (removed app config)",
      "export.topLevel": "Top-level config",
      "export.exportTitle": "Export",
      "export.pretty": "Pretty-print JSON (larger, easier to read; HMA-OSS accepts both)",
      "export.download": "Download config",
      "export.copy": "Copy JSON",
      "export.reset": "Reset to loaded file",
      "export.note": "<strong>Restore in HMA-OSS:</strong> Home → Backup &amp; restore → Restore config → choose the file. Keep “Restore settings” checked and use <strong>Overwrite</strong> for the app list, not “Append”. Make a fresh HMA-OSS backup before importing.",
      "export.approxKb": "~{n} KB",
      "export.fileMeta": "{name} ({size})",

      "file.version": "configVersion {version}",
      "file.apps": "Enabled apps: {count}",
      "file.modes": "Blacklist {black} / whitelist {white}",
      "file.warningCount": "{n} warnings",

      "templateFilter.all": "All templates",
      "templateFilter.item": "{name} ({mode}, applied: {applied})",
      "templateFilter.black": "black",
      "templateFilter.white": "white",

      "appList.empty": "No matching apps",
      "appList.selectAria": "Select {pkg}",
      "appList.modeBlacklist": "Blacklist",
      "appList.modeWhitelist": "Whitelist",
      "appList.tagPresets": "Presets: {n}",
      "appList.tagTemplates": "Templates: {n}",
      "appList.tagExtraApps": "Extra apps: {n}",
      "appList.tagExtraSettings": "Extra settings: {n}",

      "toast.noChange": "Nothing to change",
      "toast.loadErrorPrefix": "Could not load the file: {msg}",
      "toast.loadedWarnings": "Loaded with {n} warnings; see “Review & export”",
      "toast.loadedApps": "Loaded 1 enabled app|Loaded {n} enabled apps",
      "toast.newConfig": "Created a blank config. Add apps on the left to start editing",
      "toast.appAdded": "Added {pkg} ({mode})",
      "toast.appPackageEmpty": "Enter a package name to add",
      "toast.appPackageInvalid": "Invalid package name: use letters, digits, underscores and dots (at least two segments)",
      "toast.appExists": "That app is already in this config",
      "toast.appAddFailed": "Could not add that app",
      "toast.appRemoved": "Removed {pkg} from this config",
      "toast.appsRemoved": "Removed 1 app from this config|Removed {n} apps from this config",
      "toast.appRemoveFailed": "Could not remove that app; it may no longer be in the config",
      "toast.quickAdded": "Added and selected {added} apps (skipped {skipped} existing/invalid)",
      "toast.quickAddNone": "No new apps to add",
      "toast.quickAddFailed": "Quick add failed",
      "toast.onlineMetaStarted": "Looking up missing app names online…",
      "toast.onlineMetaDone": "Filled in {n} app names",
      "toast.onlineMetaNoMatch": "No app names could be filled in; icons will load on demand",
      "toast.onlineMetaNothing": "No app names need an online lookup; icons will load on demand",
      "toast.onlineMetaFailed": "Online lookup failed; check your network and try again",
      "toast.onlineMetaOff": "Online lookup disabled",
      "toast.resetDone": "Reset to the loaded file",
      "toast.presetUpdated": "{name}: updated 1 app|{name}: updated {n} apps",
      "toast.presetsCleared": "Cleared app presets on 1 app|Cleared app presets on {n} apps",
      "toast.settingsPresetsCleared": "Cleared settings presets on 1 app|Cleared settings presets on {n} apps",
      "toast.extraSettingsAdded": "Extra setting added to 1 app|Extra setting added to {n} apps",
      "toast.extraSettingsRemoved": "Extra setting removed from 1 app|Extra setting removed from {n} apps",
      "toast.extraSettingRowRemoved": "Removed {name} from 1 app|Removed {name} from {n} apps",
      "toast.extraSettingsCleared": "Cleared extra settings on 1 app|Cleared extra settings on {n} apps",
      "toast.extraAppsAdded": "Extra app added; 1 app updated|Extra app added; {n} apps updated",
      "toast.extraAppsRemoved": "Extra app removed; 1 app updated|Extra app removed; {n} apps updated",
      "toast.extraAppsCleared": "Cleared extra app lists on 1 app|Cleared extra app lists on {n} apps",
      "toast.extraAppRowRemoved": "Removed that extra app from 1 app|Removed that extra app from {n} apps",
      "toast.markerCreated": "Marker config generated: template “{name}”, placeholder {placeholder}",
      "toast.markerFilled": "Template “{name}” was empty; added the placeholder and generated the config",
      "toast.markerExisting": "Template “{name}” already exists (appList {count}); using it as-is. It may hide other apps",
      "toast.markerSelected": "Selected 1 app by marker|Selected {n} apps by marker",
      "toast.markerRemoved": "Removed 1 reference; {templateState}|Removed {refs} references; {templateState}",
      "toast.markerTemplateDeleted": "template deleted",
      "toast.markerTemplateKept": "template kept (appList is not empty)",
      "toast.downloaded": "Downloaded {name}",
      "toast.copied": "JSON copied to clipboard",
      "toast.copyFailed": "Copy failed; use Download instead",
      "toast.undone": "Undone",
      "toast.redone": "Redone",
      "toast.onlySelected": "Selected only {pkg}",
      "toast.selectApps": "Select target apps first",
      "toast.selectAppsLeft": "Select target apps on the left first",
      "toast.markerNeedName": "Enter a marker template name",
      "toast.markerNoTemplate": "Template “{name}” is not in this file",
      "toast.markerNoApps": "No app applies that template; apply it in HMA-OSS and export again",
      "toast.markerMissingCurrent": "That marker template is not in this file",
      "toast.markerWhiteName": "That name belongs to a whitelist template; choose another name",
      "toast.markerInvalidPlaceholder": "Placeholder may only contain letters, digits, underscores and dots",
      "toast.markerNameEmpty": "Marker template name cannot be empty",
      "toast.markerPlaceholderEmpty": "Placeholder package cannot be empty",
      "toast.markerConfigErrors": "Fix the config errors or reload the original before generating a marker",
      "toast.settingsNameEmpty": "Setting name cannot be empty",
      "toast.settingsRemoveNameEmpty": "Enter the setting name to remove",
      "toast.packagesEmpty": "Enter at least one package name",
      "toast.exportErrors": "The config has errors; see “Review & export”",

      "error.fileTooLarge": "The file is larger than 10 MB; this does not look like an HMA-OSS config",
      "error.readFile": "Could not read the file: {msg}",
      "error.fetchUnsupported": "fetch is unavailable; drop the file here instead",
      "error.sampleFailed": "Could not load the sample; when opening via file://, drop a file instead",

      "confirm.discard": "Your edits have not been exported. Discard them and load a new file?",
      "confirm.reset": "Reset to the state of the loaded file? All current edits will be lost.",
      "confirm.removeApp": "Remove {pkg} from this config? Its presets, extra settings and extra apps will be deleted too.",
      "confirm.removeApps": "Remove the {n} selected apps from this config? Their presets, extra settings and extra apps will be deleted too.",
      "confirm.quickAdd": "Add {count} apps from “{name}” to target apps ({mode})? Existing entries are skipped.",
      "confirm.onlineMeta": "When enabled, package names in this config are sent to the third-party App-Tracker to look up names and icons. Continue?",
      "confirm.clearPresets": "Clear all app presets on the selected apps?",
      "confirm.clearSettingsPresets": "Clear all settings presets on the selected apps?",
      "confirm.clearExtraSettings": "Clear all extra settings on the selected apps?",
      "confirm.clearExtraApps": "Clear both extra app lists on the selected apps?",
      "confirm.removeMarker": "Remove template “{name}” and all app references to it? Do not continue if this is an existing template you use.",
      "confirm.whitelistPresets": "{whitelist} of the {selected} selected apps are in whitelist mode.\n\nHMA-OSS app presets still hide matched packages in whitelist mode; they are not treated as a visible list. Continue?",

      "mode.blacklist": "Blacklist",
      "mode.whitelist": "Whitelist"
    }
  };

  var lang = "en";

  function format(text, vars) {
    if (vars && vars.n !== undefined && text.indexOf("|") >= 0) {
      var parts = text.split("|");
      text = Number(vars.n) === 1 ? parts[0] : parts.slice(1).join("|");
    }
    if (!vars) return text;
    Object.keys(vars).forEach(function (key) {
      text = text.split("{" + key + "}").join(String(vars[key]));
    });
    return text;
  }

  function t(key, vars) {
    var table = DICT[lang] || DICT.en;
    var text = table[key];
    if (text === undefined) text = DICT.zh[key];
    if (text === undefined) text = key;
    return format(text, vars);
  }

  function detect() {
    var query = "";
    try {
      query = new URLSearchParams(window.location.search).get("lang") || "";
    } catch (cause) {
      query = "";
    }
    if (query === "zh" || query === "en") return query;

    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "zh" || saved === "en") return saved;
    } catch (cause) {
      /* storage can be disabled */
    }

    var languages = [];
    if (typeof navigator !== "undefined") {
      if (navigator.languages && navigator.languages.length) {
        languages = Array.prototype.slice.call(navigator.languages);
      } else if (navigator.language) {
        languages = [navigator.language];
      }
    }
    for (var i = 0; i < languages.length; i++) {
      if (/^zh\b/i.test(languages[i])) return "zh";
      if (/^en\b/i.test(languages[i])) return "en";
    }
    return "en";
  }

  function setLang(next) {
    lang = next === "zh" ? "zh" : "en";
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (cause) {
      /* ignore */
    }
    try {
      var url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      window.history.replaceState(null, "", url.toString());
    } catch (cause) {
      /* ignore */
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    }
  }

  function apply(rootNode) {
    var root = rootNode || document;
    root.querySelectorAll("[data-i18n]").forEach(function (node) {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    root.querySelectorAll("[data-i18n-html]").forEach(function (node) {
      node.innerHTML = t(node.getAttribute("data-i18n-html"));
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach(function (node) {
      node.setAttribute("placeholder", t(node.getAttribute("data-i18n-placeholder")));
    });
    root.querySelectorAll("[data-i18n-title]").forEach(function (node) {
      node.setAttribute("title", t(node.getAttribute("data-i18n-title")));
    });
    root.querySelectorAll("[data-i18n-aria-label]").forEach(function (node) {
      node.setAttribute("aria-label", t(node.getAttribute("data-i18n-aria-label")));
    });
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", t("app.description"));
    document.title = t("app.title");
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  }

  function init() {
    lang = detect();
    apply(document);
  }

  return {
    DICT: DICT,
    detect: detect,
    t: t,
    setLang: setLang,
    getLang: function () {
      return lang;
    },
    apply: apply,
    init: init,
    STORAGE_KEY: STORAGE_KEY
  };
});
