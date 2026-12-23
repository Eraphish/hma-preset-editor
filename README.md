# HMA-OSS 预设编辑器

<p align="center"><a href="README.en.md">English</a> | <strong>中文</strong></p>

离线、纯前端的 HMA-OSS 配置编辑器。拖入 HMA-OSS 导出的 JSON 备份，批量给已启用的目标应用添加 / 删除应用预设、设置预设、额外设置和额外可见应用，检查差异后导出，再导回 HMA-OSS。

- 不需要安装、不需要 Root / Shizuku、不需要后端
- 配置只在浏览器里解析，不会上传
- 单页静态站，可直接放 GitHub Pages，手机也能用
- 界面自动跟随浏览器语言切换中文 / 英文，右上角也可以手动切换

![编辑器主界面](screenshots/02-editor.png)

> **免责声明**：本项目是独立的第三方工具，与 HMA-OSS 项目本体及其作者、贡献者没有直接联系，也未获得其官方认可或背书。HMA-OSS 名称仅用于说明配置兼容性。字段和预设 ID 依据 HMA-OSS 源码的 `JsonConfig.kt`、`AppPresets.kt`、`SettingsPresets.kt` 实现。

---

## 功能

- **目标选择**
  - 默认选中 `scope` 里全部已启用应用
  - 点击应用行只选中该应用，勾选框可多选；应用预设、设置预设、额外设置、额外应用和模板都作用于已选应用
  - 顶部「工作集」条持续显示当前选中的目标应用，滚动或操作后也能确认批量操作的范围
  - 可移除已选应用的配置（会一起删除它们的预设、额外设置和额外应用）
  - 搜索包名、按黑/白名单筛选、按已应用模板筛选
  - 全选 / 全不选 / 反选（都作用于当前筛选结果）
  - 用 HMA-OSS 里的黑名单模板提前勾选目标，再在编辑器里“按标记选择”
  - 从零创建：点「新建空白配置」，再按包名添加应用（黑名单 / 白名单）
  - 快速添加：从内置的银行 / 金融或国产应用名单批量加入目标应用
- **应用信息**：内置社区名单中的应用名；手动开启联网补全后可查询缺失名称并加载图标
- **应用预设**：`detector_apps`、`root_apps`、`xposed`、`sus_apps`、`shizuku_dhizuku`、`custom_rom`、`accessibility_apps`
- **设置预设**：`dev_options`、`accessibility`、`input_method`
- **额外设置**：任意 `name=value`，可选 `global/secure/system`、`null`、`connectToHook`
- **额外应用**：额外可见 / 额外不可见，按每个应用的黑白名单自动写入正确字段
- **模板管理**：在编辑器里新建应用模板 / 设置模板，改名、改模式、编辑 appList 或设置项，并直接应用到选中应用
- **安全检查**：结构校验、未知预设提示、变更摘要、逐应用差异
- **单页工作台**：选好目标应用后，在修改区统一处理应用预设、设置预设、额外设置、额外应用和模板；不常用的区块默认折叠，底部检查和导出
- **一键清空**：清空选中应用的全部应用预设 / 设置预设 / 额外设置
- **中英双语**：按浏览器语言自动选择中文或英文，右上角可手动切换；语言偏好只记录在本地
- **编辑体验**：撤销 / 重做、原文件恢复、格式化导出、复制 JSON

---

## 快速开始

### 在线使用

在线地址：<https://eraphish.github.io/hma-preset-editor/>

### 本地使用

```bash
# 任选一种
python3 -m http.server 8080
# 然后打开 http://localhost:8080
```

也可以直接双击 `index.html`；除了「载入示例」按钮在 `file://` 下可能被浏览器拦截，其它功能都正常。

### 基本流程

如果还没有 HMA-OSS 备份，可以在首页点「新建空白配置」，按包名添加应用后继续下面的编辑和导出。
也可以直接使用「快速添加」选择银行 / 金融或国产应用分组。

1. 在 HMA-OSS 里导出配置：主页 → 备份 & 还原 → 备份配置。
2. 把 JSON 拖进编辑器。
3. 在左侧选择目标应用（默认全选），在右侧修改区用卡片上的“+ 选中 / − 选中”调整应用预设和设置预设。
4. 需要的话展开修改区里的「额外设置」「额外应用」或「模板」继续改；不常用区块默认折叠。
5. 点顶部「检查与导出」或滚动到修改区底部，看校验和差异，下载 `*.edited.json`。
6. 把文件传回手机，在 HMA-OSS 里：主页 → 备份 & 还原 → 还原配置 → 选择文件。

> 导入前建议先在 HMA-OSS 里再备份一次当前配置。还原时保持「还原设置」勾选，应用列表用**覆盖**；不要用“增量”，增量会保留现有应用配置，脚本改动不会生效。

---

## 选择目标应用

默认就是全部已启用应用（`scope` 的键）。HMA-OSS 的启用状态就是 `scope.containsKey(packageName)`，所以只改这里面的应用。

筛选器：

- **搜索包名**：只匹配包名，不解析应用名称。
- **模式**：黑名单 / 白名单。
- **已应用模板**：只显示 `applyTemplates` 里包含所选模板的应用。
- **全选 / 全不选 / 反选**：只作用于当前筛选结果，不会误伤被搜索过滤掉的应用。

### HMA-OSS 侧预选（标记模板）

HMA-OSS 导出备份时会调用 `cleanRemnantsFromConfig()`，它会：

- 删除 `appList` 为空的模板；
- 删除 `scope[].applyTemplates` 里指向不存在模板的引用。

所以**字面意义上“要隐藏的 app 为空”的黑名单模板无法在导出备份里存活**，编辑器读不到这个标记。解决办法是用一个不存在的占位包名让模板非空：

1. 在「HMA-OSS 侧预选」里保持默认的模板名和占位包（也可以自己改），点 **① 生成标记配置**。生成的是**当前编辑内容**的副本，已经改过的预设也会一起带上。如果只是想在编辑器里应用模板，可以直接展开修改区里的「模板」区块创建并应用，不需要这一步。
2. 在 HMA-OSS 里还原生成的 `*.marker.json`（覆盖）。
3. 在 HMA-OSS 里给目标应用勾选这个模板：应用设置 → 模板设置 → 应用模板。它只会“隐藏”一个不存在的包，没有实际效果。
4. 从 HMA-OSS 再备份配置，回到编辑器重新载入，点 **② 按标记选择应用**。
5. 改完预设导出，再还原回 HMA-OSS。

注意：

- 标记模板是**黑名单模板**，只有黑名单模式的应用能勾选它。
- 不要在 HMA-OSS 里运行「清除残留配置」，也不要打开标记模板去编辑它的应用列表：占位包不在 HMA-OSS 的应用选择器里，保存后会被移除，模板变空就会被清理。
- 如果同名模板已经存在，编辑器会直接使用它；如果它里面有真实应用，会有额外隐藏效果，请确认后再用。
- 如果不想用标记，也可以直接用「已应用模板」筛选器选一个你已有的模板。

---

## 操作说明

### 应用预设

每张卡片显示“全部 N / 已选 M”。按钮只作用于当前选中的目标应用：

- **+ 选中**：追加预设，已存在则跳过（幂等）。
- **− 选中**：只删除这个预设，其它预设保留。

要只操作单个应用，点左侧应用行即可只选中它（勾选框用于多选），再用预设卡片添加或移除。需要一次删光时，用列表下方的“清空选中应用的全部应用预设”；设置预设就在同一修改区的「设置预设」区块；额外设置、额外应用和模板区块默认折叠，点标题展开。

> 注意：HMA-OSS 的 `applyPresets` 是**黑名单语义**。即使目标应用是白名单模式，预设命中的包仍然会被隐藏，而不会变成可见列表。编辑器在向白名单应用添加预设时会弹出警告。

| 预设 ID | 中文 |
| --- | --- |
| `detector_apps` | 检测器应用 |
| `root_apps` | Root 管理器 / Root 应用 |
| `xposed` | LSPosed / Xposed 模块 |
| `sus_apps` | 可疑应用 |
| `shizuku_dhizuku` | Shizuku / Dhizuku |
| `custom_rom` | 自定义 ROM 应用 |
| `accessibility_apps` | 无障碍应用 |

### 模板

修改区里的「模板」区块默认折叠，展开后可以直接新建和编辑模板，不需要先去 HMA-OSS 里建一个模板。

- **应用模板**：黑名单模板会隐藏 `appList` 里的包；白名单模板只让 `appList` 里的包可见。模板模式必须和目标应用一致，不匹配的应用会跳过并提示。
- **设置模板**：一组 `SettingsProvider` 覆盖项，可以应用到多个应用；新增设置项时同名同库会替换。
- 改名会同步更新所有应用的 `applyTemplates` / `applySettingTemplates` 引用；改模式会移除模式不匹配的引用。
- 空 `appList` / 空设置列表的模板会被 HMA-OSS 在导出时清理；做标记模板时可以点「加入占位包（标记用）」。
- 要只给单个应用应用模板，点应用行只选中它，再到「模板」里点“应用到选中”。

![模板编辑器](screenshots/07-template-editor.png)

### 设置预设

设置预设和上方应用预设合并在同一修改区里。

| 预设 ID | 中文 |
| --- | --- |
| `dev_options` | 开发者选项 |
| `accessibility` | 无障碍功能 |
| `input_method` | 输入法 |

### 额外设置

写入 `scope[pkg].extraSettings.settingsList`，格式与 HMA-OSS 的 `ReplacementItem` 一致：

```json
{
  "name": "adb_enabled",
  "value": "0",
  "database": "global",
  "connectToHook": false
}
```

- `name` 必填，`database` 可选 `global` / `secure` / `system`。
- `value` 是字符串；勾选“值设为 null”会让目标应用读不到这个设置项。
- 同名同库会被替换，不会堆叠。
- 表格里按“设置名 + 数据库”汇总选中应用里的配置，可以逐行移除。

### 额外应用

HMA-OSS 的两个字段含义会随黑白名单反转，编辑器会自动处理：

| 应用模式 | 额外可见 | 额外不可见 |
| --- | --- | --- |
| 黑名单 | `extraOppositeAppList` | `extraAppList` |
| 白名单 | `extraAppList` | `extraOppositeAppList` |

输入包名（一行一个或逗号分隔），选择“额外可见 / 额外不可见”，点添加或移除。`清空选中应用` 会同时清空两个列表。

---

## 检查与导出

- 结构错误会阻止导出；提示（未知预设、空模板、重复项等）不会自动改文件。
- “变更摘要”显示变更应用数、变更点和逐应用标签（`+detector_apps`、`-xposed`、`~extraSettings` 等）。
- 默认导出压缩 JSON，可勾选“格式化 JSON”方便人工查看；HMA-OSS 两种都能解析。
- 导出文件名默认是 `<原名>.edited.json`，不会覆盖原备份。
- 撤销/重做基于快照，最多保留 60 步；刷新页面后编辑内容不会保留。

![检查与导出](screenshots/03-export.png)

手机布局：

![手机布局](screenshots/05-mobile.png)

---

## 安全与隐私

- 没有后端、没有数据库、没有统计脚本。
- 默认离线：文件通过 `FileReader` 在本地读取；常规读取只有点击「载入示例」时访问同目录的 `sample/sample-config.json`。
- 只有手动勾选「联网补全应用名和图标」后，才会把当前配置里的包名发送给第三方 App-Tracker 查询名称，并从其图标接口加载图标；该开关默认关闭。
- 只把语言偏好写入 `localStorage`，配置本身不会保存到浏览器里。
- 页面不加载统计脚本或远程字体；默认不请求外部资源。

---

## 兼容性与限制

- 面向 HMA-OSS 的 `configVersion = 95`（对应仓库提交 `dc74590`）；其它版本会提示，但仍可尝试。
- 只处理 `scope` 里已启用的应用；未启用、已卸载残留不会动。
- 不支持在编辑器里切换黑/白名单模式；切换会交换两个额外应用列表，建议在 HMA-OSS 里改。
- 内置名单中的国产应用会显示应用名；其他应用可手动开启联网补全，名称和图标来自第三方 App-Tracker，可能不完整或不可用。
- 未知预设会保留在 JSON 里，但 HMA-OSS 保存时可能丢弃；编辑器会提示。
- 新安装的应用不会自动带上预设；需要的话在 HMA-OSS → 设置 → 默认隐藏配置 里配置。
- 导入会整体覆盖当前配置，请务必先备份。

---

## 数据来源

- 国产应用包名、分类和应用名：内置快照来自 [mnixry/direct-android-ruleset](https://github.com/mnixry/direct-android-ruleset)，每天从应用商店榜单更新，使用 AGPL-3.0；“银行 / 金融”按应用名关键词分组。可运行 `node scripts/update-catalog.mjs` 重新生成 `js/catalog.js`。
- 应用名和图标在线补全：使用 [App-Tracker](https://github.com/Snipdroid/server) 的公开接口，默认关闭；第三方服务的可用性不由本项目保证。

---

## 开发

```bash
npm install
npm test          # 核心逻辑 + jsdom 界面测试
npm run serve     # http://localhost:8080
```

目录：

```text
index.html
css/styles.css
js/core.js        # 纯函数，可在 Node 中 require
js/i18n.js        # 中英词典、语言检测与静态文本替换
js/catalog.js     # 生成的国产应用名单、分类与应用名（可更新）
js/app.js         # DOM / 事件 / 渲染
scripts/          # 数据更新脚本
sample/           # 示例配置
test/             # node:test
```

需要 Node 22.22+ 或 24.15+（`jsdom@31` 的要求）；`node_modules` 只用于测试，静态站部署不需要。

维护者 / AI 交接：[AGENTS.md](AGENTS.md)（项目结构、HMA-OSS 语义、测试、发布和隐私规则）。

### 发布到 GitHub Pages

```bash
git init -b main
git add .
git commit -m "Initial commit: HMA-OSS preset editor"
git remote add origin https://github.com/<你的用户名>/hma-preset-editor.git
git push -u origin main
```

推送后到仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。工作流 `.github/workflows/pages.yml` 会在 `main` 分支更新时自动部署（只发布 `index.html`、`css/`、`js/`、`sample/`、`screenshots/`、`.nojekyll`、两份 README、`AGENTS.md` 和 LICENSE）。

## 许可证

本项目与上游 HMA-OSS 使用相同的许可证：GNU Affero General Public License v3.0（AGPL-3.0）。详见 [LICENSE](LICENSE)。
