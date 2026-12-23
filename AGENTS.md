# AI 维护交接文档

> 面向接手这个仓库的 AI / 开发者。文档编写时的版本是提交 `50fda6f`（模板编辑器），当前 35 项测试通过；实际版本以 `git log -1` 为准。
> 项目地址：<https://github.com/Eraphish/hma-preset-editor>
> 在线编辑器：<https://eraphish.github.io/hma-preset-editor/>
>
> **品牌用词约定**：所有用户可见文案、README 和交接文档里始终写 **HMA-OSS**，不要简写为 HMA。代码标识符（`HMACore`、`HMAI18N`）、仓库/URL 和标记模板兼容字段（`__hma_preset_targets__`、`com.hma.preset.targets.placeholder`）保持原样，不要替换。
>
> **许可证与免责声明**：许可证始终与上游 HMA-OSS 同步为 GNU AGPL v3.0（AGPL-3.0-only），不要改回 MIT；README 中必须保留“本项目与 HMA-OSS 项目本体没有直接联系”的免责声明。

---

## 1. 项目是什么

一个**纯静态、离线**的 HMA-OSS 配置编辑器。用户拖入 HMA-OSS 导出的 JSON 备份，在浏览器里：

- 给已启用应用批量添加 / 删除应用预设、设置预设
- 增删额外设置、额外可见/不可见应用
- 新建 / 编辑 / 应用应用模板和设置模板
- 检查差异后导出，再导回 HMA-OSS

没有后端、没有数据库、没有统计、没有上传。页面可以直接双击 `index.html` 打开，也可以部署到 GitHub Pages。

**这是非官方工具**，与 HMA-OSS 项目本体、作者及贡献者没有直接联系。字段和预设 ID 依据 HMA-OSS 源码实现，没有复制其代码；本仓库与上游 HMA-OSS 一致，使用 GNU AGPL v3.0（AGPL-3.0-only）。

---

## 2. 技术栈与运行

- 原生 HTML / CSS / JavaScript，无框架、无构建步骤、无 CDN
- `js/core.js` 是 UMD 纯函数模块，浏览器里挂 `window.HMACore`，Node 里可 `require`
- `js/i18n.js` 挂 `window.HMAI18N`
- `js/app.js` 是唯一的 DOM / 事件 / 渲染层，IIFE，不导出
- 测试依赖只有 `jsdom@31`
- 需要 Node **22.22+ 或 24.15+**（`jsdom@31` 的要求；CI 用 Node 24）
- 静态站本身不需要 Node

```bash
npm ci
npm test
npm run serve      # http://localhost:8080
```

> 不要引入 Vite / React / Tailwind / 构建产物。这个项目的优点就是 clone 后直接能开、diff 小、部署零构建。
> 如果确实要加依赖，先确认它不会破坏 `file://` 直接打开，并且同步更新 README 和 `package-lock.json`。

---

## 3. 文件地图

| 路径 | 职责 |
| --- | --- |
| `index.html` | 全部静态 DOM、单页工作台、表单、文案的 `data-i18n` 标记 |
| `css/styles.css` | 全部样式，含暗色模式、手机断点、模板布局 |
| `js/core.js` | 配置解析、校验、预设、额外设置/应用、模板 CRUD、diff、序列化；**不碰 DOM** |
| `js/i18n.js` | 中英词典、语言检测、`data-i18n*` 静态替换、单复数 |
| `js/catalog.js` | 由更新脚本生成的国产应用名单、分类与应用名（来源 direct-android-ruleset，AGPL-3.0） |
| `js/app.js` | 全局 `state`、渲染、事件、撤销/重做、文件导入导出、标记流程 |
| `scripts/update-catalog.mjs` | 抓取社区名单并重新生成 `js/catalog.js` |
| `sample/sample-config.json` | 示例配置，只有 `com.example.*`，不能放真实包名 |
| `test/core.test.js` | 核心逻辑测试 |
| `test/i18n.test.js` | 中英键一致性、HTML/JS 用键覆盖、单复数 |
| `test/ui.test.js` | jsdom 界面测试 |
| `.github/workflows/test.yml` | CI：原生 git clone → Node 24 → `npm ci` → `npm test` |
| `.github/workflows/pages.yml` | 部署到 GitHub Pages |
| `screenshots/` | 中英界面截图，README 引用 |
| `README.md` / `README.en.md` | 中文 / 英文用户文档，互相链接 |
| `LICENSE` | GNU AGPL v3.0，与上游 HMA-OSS 一致 |
| `AGENTS.md` | 本文件 |

---

## 4. HMA-OSS 配置模型（必读）

顶层是 `JsonConfig`，关键字段：

```text
configVersion         当前为 95
scope                 map<包名, AppConfig>；key 存在 = 已启用隐藏
templates             map<模板名, {isWhitelist, appList}>
settingsTemplates     map<模板名, {settingsList: ReplacementItem[]}>
ignoredPackagesForPresets
defaultConfig         新应用默认配置，当前编辑器不编辑
```

`AppConfig` 关键字段：

```text
useWhitelist                  false=黑名单，true=白名单
applyPresets                  应用预设 ID 数组
applySettingsPresets          设置预设 ID 数组
applyTemplates                应用模板名数组
applySettingTemplates         设置模板名数组
extraAppList                  额外 隐藏/可见（随 useWhitelist 反转）
extraOppositeAppList          额外 可见/隐藏（与上相反）
extraSettings.settingsList    额外设置项
```

### 4.1 必须记住的语义

1. **`scope` 里没有的应用 = 未启用**，编辑器只处理 `scope` 里的应用。
2. **`applyPresets` 是黑名单语义**：即使目标应用是白名单，预设命中的包仍然会被隐藏。UI 在向白名单应用添加应用预设时会确认。
3. **应用模板模式必须与目标应用一致**：黑名单模板只能给黑名单应用用，白名单模板只能给白名单应用用；不匹配的应用要跳过并提示。
4. **应用模板**：
   - 黑名单：`appList` 里的包被隐藏。
   - 白名单：只有 `appList` 里的包可见。
5. **额外应用字段反转**：
   - 黑名单：`--visible` → `extraOppositeAppList`，`--hidden` → `extraAppList`
   - 白名单：`--visible` → `extraAppList`，`--hidden` → `extraOppositeAppList`
   - `core.extraFieldFor(appConfig, visible)` 已封装，不要手写。
6. **HMA-OSS 会清理空模板**：导出/保存时 `cleanRemnantsFromConfig()` 会删除 `appList` 为空的应用模板、`settingsList` 为空的设置模板，并移除指向不存在模板的 `applyTemplates` / `applySettingTemplates` 引用。编辑器必须给出空模板警告，标记模板用占位包保持非空。
7. **预设 ID 是固定字符串**：
   - 应用：`detector_apps`, `root_apps`, `xposed`, `sus_apps`, `shizuku_dhizuku`, `custom_rom`, `accessibility_apps`
   - 设置：`dev_options`, `accessibility`, `input_method`
8. **未知预设会被 HMA-OSS 丢弃**；编辑器保留但不显示按钮，并在校验里提示。
9. `configVersion` 保持原值，不要自行升/降。当前按 95 测试；其它版本只警告。
10. 额外设置的 `ReplacementItem` 形状：

```json
{"name":"adb_enabled","value":"0","database":"global","connectToHook":false}
```

`value` 可以是 `null`（让目标应用读不到该项）；同名 + 同库的项应替换，不堆叠。

### 4.2 源码参考

- `JsonConfig.kt`：<https://github.com/frknkrc44/HMA-OSS/blob/master/common/src/main/java/icu/nullptr/hidemyapplist/common/JsonConfig.kt>
- `Utils.cleanRemnantsFromConfig`：<https://github.com/frknkrc44/HMA-OSS/blob/master/common/src/main/java/icu/nullptr/hidemyapplist/common/Utils.kt>
- `AppPresets.kt`：<https://github.com/frknkrc44/HMA-OSS/blob/master/common/src/main/java/icu/nullptr/hidemyapplist/common/AppPresets.kt>
- `SettingsPresets.kt`：<https://github.com/frknkrc44/HMA-OSS/blob/master/common/src/main/java/icu/nullptr/hidemyapplist/common/SettingsPresets.kt>
- 过滤语义 `shouldHideInt`：<https://github.com/frknkrc44/HMA-OSS/blob/master/zygote/src/main/java/org/frknkrc44/hma_oss/zygote/service/HMAService.kt>

---

## 5. 核心逻辑 `js/core.js`

### 5.1 约定

- **纯函数**：不访问 `window` / `document`，不改全局状态。
- 大多数修改函数**原地修改**传入的 `cfg`，返回**改动的应用数**。
- 模板 CRUD 返回结果对象 `{ok, error?, changed?, refs?}`，因为要处理重名、空名、模式清理。
- 数组字段统一用 `uniq` / `asArray`；不要假设字段一定存在。
- `validateConfig(cfg, lang)` / `parseConfig(text, lang)` / `describeFieldChange(..., lang)` 接受 `"zh"` / `"en"`，默认中文。UI 必须传 `lang()`。
- 校验返回 `{errors, warnings}`；有 `errors` 时 `parseConfig` 返回 `cfg:null`。

### 5.2 主要 API

```text
解析 / 校验     parseConfig, validateConfig
从零创建       createEmptyConfig, createAppConfig, isValidPackageName, addApp, addApps, removeApp
应用信息       getApps, getExtraSettings, extraFieldFor, presetMeta, settingsPresetMeta
预设           setPreset, setSettingsPreset, clearPresets, presetUsage, settingsPresetUsage
额外设置       addExtraSetting, removeExtraSetting, clearExtraSettings
额外应用       setExtraApp, clearExtraApps
模板列表       listAppTemplates, listSettingsTemplates, templateOptions
应用模板 CRUD  createAppTemplate, renameAppTemplate, setAppTemplateMode,
               deleteAppTemplate, addAppTemplatePackages, removeAppTemplatePackage,
               applyAppTemplate
设置模板 CRUD  createSettingsTemplate, renameSettingsTemplate, deleteSettingsTemplate,
               addSettingsTemplateItem, removeSettingsTemplateItem, applySettingsTemplate
标记           createMarker, findMarkerApps, removeMarker
差异 / 输出    diffConfigs, describeFieldChange, serialize, buildExportName, buildMarkerName
工具           clone, asArray, uniq, isObj, normalizeSetting, settingKey, sameSetting
```

### 5.3 新增一个配置操作时

1. 在 `core.js` 写纯函数，原地修改 `cfg`，返回改了多少个应用或结果对象。
2. 在文件底部 `return { ... }` 里导出。
3. 在 `test/core.test.js` 加测试：正常、重复执行、缺字段、模式不匹配、边界。
4. 在 `app.js` 加 UI；在 `i18n.js` 加中英键；在 `test/i18n.test.js` 的自动检查下会强制双语齐全。
5. 在 `test/ui.test.js` 加一条 jsdom 流程，至少覆盖一次真实点击。
6. 更新 README / README.en.md。

---

## 6. 界面 `js/app.js`

### 6.1 状态

```js
state = {
  originalCfg, cfg, fileName,
  selected: Set<包名>,
  search, modeFilter, templateFilter,
  editingTemplate,           // {type:"app"|"settings", name}
  pretty,
  history: [], future: [],   // 快照，最多 60
  markerName, markerPlaceholder,
  onlineMeta, onlineNames, metaBusy, metaRunId // 手动联网补全状态
}
```

- 修改前用 `JSON.stringify(state.cfg)` 存快照，再 `pushHistory(before)`。
- `mutate(fn, successMessage)` 适合返回数字的修改；`fn` 返回 0 时只提示“没有变化”。
- 模板 CRUD 返回对象，自己判断 `changed` 后再 `pushHistory` / 渲染。
- 不要让 `state.cfg` 和 `state.originalCfg` 共享引用；载入时 `clone`。

### 6.2 渲染

`renderAll()` 的顺序：

```text
renderFileBar
renderTemplateFilter
renderAppList
renderSelection
renderPresetGrid
renderSettingsGrid
renderMarkerStatus
renderExtraSettings
renderExtraApps
renderTemplates        ← 模板列表 + 编辑器
renderExport
renderUndoRedo
```

- 所有 DOM 文本通过 `T(key, vars)`；不要在 `app.js` 里写死中文/英文。
- 用户数据（包名、模板名）用 `textContent` / `dataset`，不要 `innerHTML`。
- 只有 `js/i18n.js` 里的静态 HTML 翻译用 `innerHTML`，且内容是可信的。
- 每次操作后重新渲染是当前策略；86 个应用也不慢。不要过度优化成局部更新，容易漏状态。
- 页面没有 tab：工作台是单页，修改区所有区块/折叠面板始终在 DOM 中，`renderAll()` 会一起刷新。

### 6.3 事件绑定

- 静态按钮在 `bind()` 里绑定一次。
- 动态列表/编辑器用**事件委托**（`appTemplateList`、`templateEditorBody`、`extraSettingsTable` 等）。
- 没有 tab 切换，也没有 `switchTab()`；折叠面板用原生 `<details>`，只切显示，不销毁 DOM。
- 模板改名/改模式时用 `refreshTemplateDependents()` 延迟刷新周边列表，避免重建编辑器导致点击丢失。
- **不要恢复单应用详情弹窗**。所有应用操作都作用于 `state.selected`：点击 `.app-row` 只选中该应用，勾选框多选；`#removeAppsBtn` 移除选中应用配置。
- 应用预设和设置预设合并在同一个修改区面板里；`#settingsPresetGrid` / `#clearSettingsPresetsBtn` 保留原 id。
- 额外设置、额外应用、模板、HMA-OSS 侧预选用 `<details class="panel fold-panel">` 默认折叠；`#jumpExportBtn` / `#warningBadge` 与导出报错用 `showReviewExport()` 滚到 `#reviewExport`。

### 6.4 新增一个应用操作区块

1. 常用操作直接作为 `<section class="panel">` 放进修改区 `.stack`；不常用的用 `<details class="panel fold-panel">` 默认折叠：`<summary>` 里放 `<h2>` 和 `.badge`，内容放 `.fold-body`。
2. 不要恢复 tab 或 `switchTab()`；所有操作区块共享左侧 `state.selected`，不要新增独立的应用选择入口。
3. `index.html` 里新文案加 `data-i18n*`；`i18n.js` 同步 zh/en。
4. `bind()` 里加元素引用和事件（用事件委托处理动态列表）。
5. `renderAll()` 里加渲染函数；折叠面板保持 DOM 常驻，不要靠切 tab 时才渲染。
6. 更新 `test/ui.test.js`（折叠面板默认 `open === false`，测试里需要时设 `details.open = true` 或点 summary）。

### 6.5 模板编辑器

- 列表：`renderAppTemplateList` / `renderSettingsTemplateList`
- 编辑器：`renderTemplateEditor` → `buildAppTemplateEditor` / `buildSettingsTemplateEditor`
- 列表按钮：`data-template-*` / `data-settings-template-*`
- 编辑器按钮：`#tplApplyBtn`、`#tplRemoveBtn`、`#tplDeleteBtn`、`#tplAddPackageBtn`、`#tplAddPlaceholderBtn`、`#tplSettingAddBtn`
- 改名用 `change`（失焦/回车），不要用 `input` 每次重建 DOM
- 空模板、模式不匹配、改名冲突都要给提示

### 6.6 视觉系统（遮罩工作台）

- 方向：冷灰绿纸面 + 墨色遮蔽条 + 高光黄。母题来自 HMA-OSS 的“隐藏 / 可见”，用于首屏预览、选中态和预设覆盖率。
- 颜色 token 集中在 `css/styles.css` 顶部的 `:root` 与 `prefers-color-scheme: dark`。新增颜色先复用语义 token（`--surface`、`--text`、`--line`、`--accent`、`--ok`、`--danger`），不要写死十六进制。
- 字体：界面用 MiSans / 系统中文 sans；包名和 JSON 标识用 Iosevka / ui-monospace。**不得引入远程字体、CDN 或构建步骤**，要保证离线与 `file://` 可用。
- 结构：单页工作台（无 tab）+ 工作集条；面板靠 1px 描边分区，只有模板编辑器用 `--sheet-shadow` 抬升；应用预设与设置预设在同一个面板内上下分区（`.preset-block`），不常用操作收进 `.fold-panel`。不要退回“同款圆角卡片 + 柔和阴影”的模板化外观。
- 不要恢复全大写小标签、`·` 拼接的元信息或按钮尾巴箭头；编号只用于真正的顺序流程（标记模板的 ①②）。
- 重构 CSS 时保留测试依赖的选择器：`.app-row`、`.preset-card h3`、`.app-icon-fallback`、`#selectionSummary`、折叠区块 `#extraSettingsPanel` / `#extraAppsPanel` / `#templatesPanel` / `#markerPanel`、`#reviewExport` 等。
- 改完 UI 后按 8.4 节重新生成中英桌面 / 手机截图。

---

## 7. 中英双语

### 7.1 规则

- 词典在 `js/i18n.js` 的 `DICT.zh` / `DICT.en`，键必须成对。
- 动态文本：`T("key", {n: ...})`。
- 静态 HTML：
  - `data-i18n="key"` → `textContent`
  - `data-i18n-html="key"` → `innerHTML`（仅可信静态内容）
  - `data-i18n-placeholder` / `data-i18n-title` / `data-i18n-aria-label`
- 英文单复数：`t()` 支持 `"one|many"`，当 `vars.n === 1` 取前半段。只对需要单数的键使用。
- `core.js` 的校验文案在 `MESSAGES.zh/en`；UI 调用时传 `lang()`。
- 预设描述在 `core.js` 的 `APP_PRESETS[].descEn` / `SETTINGS_PRESETS[].descEn`。
- 语言检测顺序：`?lang=` → `localStorage` → `navigator.languages` → 英文兜底。
- 手动切换会写 `localStorage` 和 URL 的 `?lang=`；**只存语言偏好，不存配置**。
- `i18n.test.js` 会检查：
  - zh/en 键完全一致
  - HTML / app.js 用到的键都有翻译
  - 单复数
  新增文案后先跑 `npm test`。

### 7.2 新增文案清单

- `DICT.zh` 加一条
- `DICT.en` 加同键
- HTML 加 `data-i18n*`，或 app.js 用 `T(...)`
- 如果进 core，`MESSAGES.en` 也加
- README / README.en.md 同步

---

## 8. 测试与本地验证

### 8.1 必跑

```bash
npm ci
npm test
```

当前 35 项：

- `core.test.js`：从零创建配置/增删应用、批量添加、预设、额外设置/应用、模板 CRUD/应用、校验、diff、英文消息
- `i18n.test.js`：键一致、使用覆盖、单复数
- `ui.test.js`：载入、从零创建配置并添加/移除应用、快速添加名单、应用名/联网补全、批量预设、合并的应用/设置预设页、单应用点选、白名单确认、额外项、标记、模板、英文/切语言、坏 JSON

界面测试默认 `?lang=zh`；英文测试单独 `?lang=en` 或改 `navigator.languages`。不要依赖运行环境的浏览器语言。

### 8.2 手动/真实浏览器

```bash
npm run serve
# 打开 http://localhost:8080
```

建议至少检查：

- 中文 / 英文自动切换 + 右上角手动切换
- 载入示例，单页工作台正常显示（无 tab）
- 应用预设与设置预设（同一修改区）加/删
- 点击应用行只选中单个应用；勾选框多选；移除选中应用配置
- 折叠区块：额外设置、额外应用、模板、HMA-OSS 侧预选默认折叠，点标题展开
- 顶部「检查与导出」跳到底部检查/导出区
- 模板：新建、改名、改模式、加包、应用、删除
- 设置模板：加设置项、应用
- 额外设置 / 额外应用
- 导出检查、diff、下载
- 快速添加银行/国产名单，确认离线应用名，并手动开启一次联网补全
- 手机宽度 390px 下工作集条、修改区、折叠区块和模板列表

可选：用 Playwright 做真实浏览器回归（本地临时装 `playwright-core`，不要提交）。如果要加 CI 浏览器测试，单独评估 Chromium 下载和运行时间。

### 8.3 真实配置回归

不要提交用户的 HMA-OSS 配置。本地可以拿一份真实备份做回归：

1. 载入真实配置
2. 做一次批量操作（例如给全部应用加 `detector_apps`）
3. 导出，和可信的 CLI 输出做 JSON 深比较
4. 确认只改了预期字段
5. 不把真实配置、截图、导出文件提交进仓库

### 8.4 截图

README 使用的文件名是固定的：

```text
screenshots/02-editor.png            中文桌面
screenshots/03-export.png            中文导出
screenshots/05-mobile.png            中文手机
screenshots/07-template-editor.png   中文模板
screenshots/en-editor.png            英文桌面
screenshots/en-export.png            英文导出
screenshots/en-mobile.png            英文手机
screenshots/en-07-template-editor.png 英文模板
```

- 桌面建议 1440×980（模板页 1440×1040）
- 手机 390×844，deviceScaleFactor 2
- 截图里只能出现 `com.example.*`，不能出现真实包名
- 改 UI 后同步更新截图，否则 README 和实际界面不一致

---

## 9. 提交、CI 与 Pages

### 9.1 当前仓库的特殊情况

这个仓库是 **SHA-256 对象格式**：

- `actions/checkout` 目前不支持，会直接失败
- 两个工作流都用原生 `git clone` + `git fetch` 替代
- 不要“顺手”把工作流简化回 `actions/checkout@v4/v5/v7`，除非确认已支持 SHA-256
- 如果以后仓库被重建为 SHA-1，可以再改回 checkout

CI 使用 **Node 24**：

- `jsdom@31` 要求 Node 22.22+ / 24.15+
- Node 20 会在 `undici` 的 zstd 初始化处崩溃
- 不要降级到 Node 20

Pages：

- 仓库 Settings → Pages → Source 必须是 **GitHub Actions**
- `configure-pages` 里 `enablement: true` 依赖 `GITHUB_TOKEN`；如果站点未启用，会报 `Resource not accessible by integration`，需要人工在设置里启用一次
- Pages 产物只包含 `index.html`、`css/`、`js/`、`sample/`、`screenshots/`、`.nojekyll`、两份 README、`AGENTS.md`、`LICENSE`

### 9.2 常规发布流程

```bash
git status
npm test
git add .
git commit -m "..."
git push origin main
```

推送后：

1. 等 Tests 工作流
2. 等 Pages 工作流
3. 打开 <https://eraphish.github.io/hma-preset-editor/>
4. 确认新功能真的在线（不要只看 workflow 绿）
5. 必要时硬刷新 / 等 CDN

查看状态：

```bash
# 注意未认证 API 可能 429/403
curl -s https://api.github.com/repos/Eraphish/hma-preset-editor/actions/runs?per_page=4
```

更稳的是看 badge：

```text
https://github.com/Eraphish/hma-preset-editor/actions/workflows/test.yml/badge.svg
https://github.com/Eraphish/hma-preset-editor/actions/workflows/pages.yml/badge.svg
```

### 9.3 常见故障

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `receiving end does not support this repository's hash algorithm` | 本地 SHA-1 推 SHA-256 仓库 | 本地 `git init --object-format=sha256` 重建提交 |
| Checkout 步骤失败 | `actions/checkout` 不支持 SHA-256 | 保留原生 git clone |
| Tests 在 Node 20 崩溃 `zstd` | jsdom/undici 要求 Node 22+ | 用 Node 24 |
| Pages `Resource not accessible` | Pages 站点未启用 | Settings → Pages → Source: GitHub Actions |
| 在线页面还是旧的 | Pages 未部署完 / 缓存 | 等部署、查 workflow、硬刷新 |
| API 403 rate limit | 未认证 API 限额 | 用 badge / 等一小时 |
| 模板应用提示 0 个更新 | 选中的应用模式不匹配 / 没选中 / 模板已应用 | 检查 toast、选择范围、模式 |
| 空模板导出后消失 | HMA-OSS 清理空模板 | 加真实包或占位包 |

---

## 10. 安全与隐私（硬性）

这个工具处理的是用户的敏感配置（应用列表、Root/检测器包名）。维护时必须遵守：

1. **绝不提交**真实 HMA-OSS 配置、用户设备上的真实应用清单、真实截图、导出文件。唯一允许入库的真实包名来自公开维护的 `js/catalog.js`（由更新脚本生成，见第 9 条）。
2. 示例配置只能使用 `com.example.*`；`ignoredPackagesForPresets` 等字段也要保持空或示例值。
3. 截图只能来自示例配置；生成前确认画面上没有真实包名。
4. 仓库里不能出现 token、私钥、密码、邮箱、个人路径。
5. 工作流只能使用 `${{ secrets.GITHUB_TOKEN }}`，不要把 PAT 写进工作流。
6. 不引入统计、外部 CDN、远程字体、分析脚本。唯一允许的第三方请求是用户手动勾选并确认后的 App-Tracker 名称/图标补全；该功能默认必须关闭，必须保留明示和确认，不能自动发送包名。
7. `localStorage` 只能存语言偏好，不能存配置。
8. README / 截图 / 测试数据都不能包含用户设备路径（`/data/misc/...`、`/sdcard/...`）或真实用户名。
9. `js/catalog.js` 是生成文件，由 `node scripts/update-catalog.mjs` 更新；不要手工改名单。数据来自 AGPL-3.0 的 `mnixry/direct-android-ruleset`，保留来源与许可标注。

提交前扫描：

```bash
grep -RInE '/root/|/data/misc|/sdcard|/storage/|ghp_|github_pat_|BEGIN [A-Z ]*PRIVATE KEY|password|secret|api[_-]?key|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' \
  --exclude-dir=node_modules --exclude-dir=.git --exclude=AGENTS.md --exclude=catalog.js .
```

- `secrets.GITHUB_TOKEN` 会命中 `secret`，这是正常的，不是泄露。
- `js/catalog.js` 是公开名单生成文件，可能包含 `secret` 之类的普通单词，扫描时排除。
- `AGENTS.md` 本身包含示例路径和敏感词，所以扫描命令排除了它；如果以后把它移到别处，记得调整 `--exclude`。
- 本文档里的路径只是示例，不代表仓库里存在真实用户路径。

检查截图二进制里是否夹带路径：

```bash
for f in screenshots/*.png; do
  grep -a -oE '/root/[^ ]*|ghp_[A-Za-z0-9]+|Eraphish|com\.(tencent|taobao|alicloud|antutu)[A-Za-z0-9_.]*' "$f"
done
```

如果新增了真实配置做回归，回归结束后删除，不要 `git add`。

---

## 11. 当前限制 / 可做的下一步

已实现：

- 单页工作台：应用预设 + 设置预设常显，额外设置、额外应用、模板、HMA-OSS 侧预选默认折叠，底部检查与导出
- 从零创建空白配置（新建空白配置 → 添加 / 移除选中应用配置）
- 快速添加银行 / 金融和国产应用名单（`js/catalog.js`），应用列表显示离线应用名；可手动开启联网补全缺失名称和图标
- 应用模板 / 设置模板的创建、改名、改模式、编辑、应用、删除
- 点击应用行只选中该应用，再在下方/右侧操作区应用预设、模板等（无单应用弹窗）
- HMA-OSS 侧标记模板（占位包）
- 中英自动 + 手动切换
- 撤销/重做、diff、校验、导出

未实现 / 可扩展：

- `defaultConfig`（新应用默认隐藏配置）编辑
- 从“已安装应用列表”里勾选模板的 `appList`（当前只能手输包名；编辑器只知道 `scope`）
- 黑/白名单模式切换（当前建议去 HMA-OSS 里改）
- 应用名称和图标覆盖：离线只能覆盖内置社区名单，其他应用依赖手动联网补全，完整离线元数据暂未接入
- 大列表性能：快速添加名单后可能有数千个应用，当前仍全量渲染应用列表，UI 重构时考虑分页/虚拟列表
- 导入/导出单个模板
- 更多语言（当前 zh/en）
- Playwright 浏览器级 CI（当前只有 jsdom）
- 配置版本迁移（只按 95 测试）

做这些之前先确认不会破坏：
- HMA-OSS 的导入兼容性（字段完整、configVersion 不变）
- 中英双语完整
- 模板模式匹配
- 空模板清理提示
- 真实配置导出仍然只改预期字段

---

## 12. 接手后的第一条命令

```bash
git pull
npm ci
npm test
npm run serve
```

然后按顺序读：

1. `AGENTS.md`（本文件）
2. `README.md` / `README.en.md`
3. `js/core.js`（数据模型和所有修改逻辑）
4. `js/i18n.js`（词典结构）
5. `js/app.js`（状态 → 渲染 → 事件）
6. `test/`（预期行为）

修改功能时，默认按这个清单走：

```text
[ ] core.js 纯函数 + 导出
[ ] test/core.test.js
[ ] index.html / app.js UI
[ ] i18n zh + en
[ ] test/i18n.test.js（自动覆盖）
[ ] test/ui.test.js
[ ] README.md + README.en.md
[ ] 品牌文案统一使用 HMA-OSS
[ ] 截图（中英、桌面/手机）
[ ] npm test
[ ] 隐私扫描
[ ] git commit / push
[ ] 等 Tests + Pages，在线验证
```

---

## 13. 当前状态快照

- 文档编写时提交：`50fda6f Add template editor and apply templates to apps`（以 `git log -1` 为准）
- 测试：35 项通过
- 目标 HMA-OSS 配置版本：`95`
- Node：22.22+ / 24.15+（CI 24）
- 线上：<https://eraphish.github.io/hma-preset-editor/>
- 仓库：<https://github.com/Eraphish/hma-preset-editor>
- 工作流：Tests / Pages 均为 passing
- 许可证：GNU AGPL v3.0（AGPL-3.0-only），与上游 HMA-OSS 一致
- 非官方工具，与 HMA-OSS 项目本体及其作者、贡献者没有直接联系
