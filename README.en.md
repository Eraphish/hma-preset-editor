# HMA-OSS Preset Editor

<p align="center"><strong>English</strong> | <a href="README.md">中文</a></p>

A static, offline editor for HMA-OSS config backups. Drop an HMA-OSS JSON backup, batch add or remove app presets, settings presets, extra settings and extra visible apps for enabled target apps, review the diff, then restore the result in HMA-OSS.

- No install, no Root / Shizuku, no backend
- Configs are parsed locally in your browser and never uploaded
- One static page, ready for GitHub Pages, works on phones
- UI follows your browser language (Chinese / English); the top-right button switches manually

![Editor](screenshots/en-editor.png)

> **Disclaimer:** This is an independent third-party tool. It has no direct connection to the HMA-OSS project itself, its authors, or its contributors, and is not officially endorsed or supported by them. References to HMA-OSS only describe configuration compatibility. Field names and preset IDs follow `JsonConfig.kt`, `AppPresets.kt` and `SettingsPresets.kt` from the HMA-OSS source.

---

## Features

- **Target selection**
  - All enabled apps in `scope` are selected by default
  - Click an app row to select only that app; use the checkboxes to select several. App presets, settings presets, extra settings, extra apps and templates all act on the selected apps
  - The “Working set” bar always shows the current targets, so you can confirm the batch scope anywhere on the page
  - Remove the configs of the selected apps (their presets, extra settings and extra apps go with them)
  - Search package names, filter by blacklist/whitelist, filter by applied template
  - Select all / none / invert, applied to the current filtered result
  - Preselect targets in HMA-OSS with a blacklist template, then use “Select by marker”
  - Start from scratch: click “Create blank config”, then add apps by package name (blacklist / whitelist)
  - Quick add: add target apps in bulk from the built-in banking/finance or Chinese app lists
- **App info**: offline app names for the community list; enable online completion manually to look up missing names and load icons
- **App presets**: `detector_apps`, `root_apps`, `xposed`, `sus_apps`, `shizuku_dhizuku`, `custom_rom`, `accessibility_apps`
- **Settings presets**: `dev_options`, `accessibility`, `input_method`
- **Extra settings**: any `name=value`, optional `global/secure/system`, `null`, `connectToHook`
- **Extra apps**: extra visible / extra hidden, written to the correct field for each app's mode
- **Template management**: create app and settings templates in the editor, rename them, change modes, edit appList / settings and apply them to selected apps
- **Safety checks**: structure validation, unknown-preset warnings, change summary, per-app diff
- **Single-page workspace**: after picking targets, work on app presets, settings presets, extra settings, extra apps and templates in one modification area; uncommon sections are collapsed by default, with review and export at the bottom
- **Clear actions**: clear all app presets / settings presets / extra settings on selected apps
- **Bilingual UI**: automatic Chinese/English selection from the browser language, plus a manual toggle
- **Editing**: undo / redo, reset to loaded file, pretty export, copy JSON

---

## Quick start

### Online

Live demo: <https://eraphish.github.io/hma-preset-editor/>

### Local

```bash
# either one
python3 -m http.server 8080
# then open http://localhost:8080
```

You can also open `index.html` directly. Only the “Load sample” button may be blocked by the browser under `file://`; everything else works.

### Basic workflow

If you do not have an HMA-OSS backup yet, click “Create blank config” on the start page, add apps by package name, then continue with the editing and export steps below.
You can also use “Quick add” to add the banking/finance or Chinese app groups.

1. In HMA-OSS, export a backup: Home → Backup & restore → Backup config.
2. Drop the JSON into the editor.
3. Pick target apps on the left (all selected by default), then use “+ Selected / − Selected” on the app preset and settings preset cards in the modification area.
4. Optionally expand “Extra settings”, “Extra apps” or “Templates” in the same area; uncommon sections are collapsed by default.
5. Click “Review & export” at the top or scroll to the bottom of the modification area, check validation and the diff, then download `*.edited.json`.
6. Move the file to your phone and restore it in HMA-OSS: Home → Backup & restore → Restore config → choose the file.

> Make a fresh HMA-OSS backup before importing. Keep “Restore settings” checked and use **Overwrite** for the app list, not “Append”. Append keeps existing app configs, so the editor changes would not apply.

---

## Choosing target apps

Targets are the keys of `scope` (the apps with hiding enabled in HMA-OSS); nothing outside `scope` is touched.

Filters:

- **Package search**: package names only, app labels are not resolved.
- **Mode**: blacklist / whitelist.
- **Applied template**: only apps whose `applyTemplates` contains the selected template.
- **Select all / none / invert**: operate on the current filtered result only, so filtered-out apps are not affected.

### HMA-OSS-side preselection (marker template)

When exporting a backup, HMA-OSS calls `cleanRemnantsFromConfig()`, which:

- removes templates whose `appList` is empty;
- removes `scope[].applyTemplates` references to templates that no longer exist.

Therefore a literally empty blacklist template **cannot survive a backup export**, so the editor cannot read that marker. The workaround is a non-installed placeholder package that keeps the template non-empty:

1. In “HMA-OSS-side preselection”, keep the default marker name and placeholder (or change them) and click **① Generate marker config**. It is a copy of your **current edits**, including unsaved changes.
2. Restore the generated `*.marker.json` in HMA-OSS (Overwrite).
3. In HMA-OSS, apply the template to target apps: App settings → Template settings → App templates. It only “hides” a non-installed package, so it has no real effect.
4. Export another backup from HMA-OSS, reload it here, and click **② Select by marker**.
5. Apply presets, export, and restore the result in HMA-OSS.

Notes:

- The marker is a **blacklist template**, so only blacklist-mode apps can apply it.
- Do not run “Clear leftover configs” in HMA-OSS, and do not open the marker template to edit its app list: the placeholder is not in HMA-OSS's app picker and will be dropped on save, leaving an empty template that gets cleaned up.
- If a template with the same name already exists, the editor uses it as-is. If it contains real apps, applying it hides them too; check before using.
- If you do not need a marker, you can filter with “Applied template” and an existing template instead.

---

## Operations

### App presets

Each card shows “all N / selected M”. Buttons apply only to the selected target apps:

- **+ Selected**: append the preset, skip if already present (idempotent).
- **− Selected**: remove only this preset, keep the others.

To act on a single app, click its row on the left to select only that app (use the checkboxes for multiple apps), then add or remove presets with the cards. Settings presets live in the “Settings presets” section of the same modification area; extra settings, extra apps and templates are collapsed by default and open by clicking their titles. To remove every app preset at once, use “Clear all app presets on selected apps”.

> HMA-OSS's `applyPresets` is **blacklist-style**. Even on a whitelist app, matched packages are hidden rather than treated as a visible list. The editor warns before adding presets to whitelist apps.

| Preset ID | Name |
| --- | --- |
| `detector_apps` | Detector apps |
| `root_apps` | Root managers / root apps |
| `xposed` | LSPosed / Xposed modules |
| `sus_apps` | Suspicious apps |
| `shizuku_dhizuku` | Shizuku / Dhizuku |
| `custom_rom` | Custom ROM apps |
| `accessibility_apps` | Accessibility apps |

### Templates

The collapsible “Templates” section lets you create and edit templates without preparing them in HMA-OSS first.

- **App templates**: a blacklist template hides the packages in `appList`; a whitelist template makes only those packages visible. The template mode must match the target app; mismatched apps are skipped with a notice.
- **Settings templates**: a reusable set of `SettingsProvider` overrides. Same name + database replaces the previous item.
- Renaming updates every app's `applyTemplates` / `applySettingTemplates` reference; changing the mode removes references from mismatched apps.
- Templates with an empty `appList` or empty settings list are removed by HMA-OSS on export; use “Add placeholder (marker)” for marker templates.
- To apply a template to a single app, click its row to select only it, then use “Apply to selected” in “Templates”.

![Template editor](screenshots/en-07-template-editor.png)

### Settings presets

Settings presets share the same modification area with app presets.

| Preset ID | Name |
| --- | --- |
| `dev_options` | Developer options |
| `accessibility` | Accessibility |
| `input_method` | Input method |

### Extra settings

Writes to `scope[pkg].extraSettings.settingsList`, using the same shape as HMA-OSS's `ReplacementItem`:

```json
{
  "name": "adb_enabled",
  "value": "0",
  "database": "global",
  "connectToHook": false
}
```

- `name` is required; `database` is `global` / `secure` / `system`.
- `value` is a string; tick “Set value to null” to make the setting unreadable to the target app.
- Same name + database is replaced, never stacked.
- The table groups entries by name + database for the selected apps and lets you remove them row by row.

### Extra apps

HMA-OSS's two fields invert with the app mode; the editor handles it automatically:

| App mode | Extra visible | Extra hidden |
| --- | --- | --- |
| Blacklist | `extraOppositeAppList` | `extraAppList` |
| Whitelist | `extraAppList` | `extraOppositeAppList` |

Enter package names (one per line or comma-separated), choose “Extra visible / Extra hidden”, then add or remove. “Clear selected apps” clears both lists.

---

## Review & export

- Structural errors block export; warnings (unknown presets, empty templates, duplicates, etc.) never modify the file automatically.
- “Change summary” shows changed app count, change count and per-app chips (`+detector_apps`, `-xposed`, `~extraSettings`, etc.).
- Export is minified by default; enable “Pretty-print JSON” for manual review. HMA-OSS accepts both.
- The default output name is `<original>.edited.json`; the original backup is never overwritten.
- Undo/redo uses snapshots (up to 60 steps). Edits are not persisted after a page refresh.

![Review and export](screenshots/en-export.png)

Phone layout:

![Phone layout](screenshots/en-mobile.png)

---

## Security and privacy

- No backend, no database, no analytics.
- Offline by default: files are read with `FileReader`; routine reads only request `sample/sample-config.json` when you click “Load sample”.
- Only after enabling “Fetch app names and icons online” manually are package names in the current config sent to the third-party App-Tracker service to look up names and load icons. This toggle is off by default.
- Only the language preference is stored in `localStorage`; the config itself is never stored in the browser.
- No analytics scripts or remote fonts are loaded; external resources are not requested by default.

---

## Compatibility and limitations

- Targets HMA-OSS `configVersion = 95` (commit `dc74590`); other versions show a warning but can still be edited.
- Only apps in `scope` are touched; disabled apps and leftover configs are ignored.
- Blacklist/whitelist mode cannot be switched in the editor (switching swaps the two extra app lists); do that in HMA-OSS.
- Apps in the built-in list show their names; other apps can use the manual online lookup. Names and icons come from the third-party App-Tracker service and may be incomplete or unavailable.
- Unknown preset IDs are preserved in the JSON, but HMA-OSS may drop them on save; the editor warns.
- Newly installed apps do not get presets automatically; configure HMA-OSS → Settings → Default hiding config for that.
- Restoring replaces the whole config, so always make a fresh backup first.

---

## Data sources

- Chinese app package names, categories and names: the bundled snapshot comes from [mnixry/direct-android-ruleset](https://github.com/mnixry/direct-android-ruleset), updated daily from app-store charts and licensed under AGPL-3.0; the “Banking / finance” group is selected by keywords in app names. Run `node scripts/update-catalog.mjs` to regenerate `js/catalog.js`.
- Online app name/icon completion: uses the public [App-Tracker](https://github.com/Snipdroid/server) API, disabled by default; availability of the third-party service is not guaranteed by this project.

---

## Development

```bash
npm install
npm test          # core logic + jsdom UI tests
npm run serve     # http://localhost:8080
```

Layout:

```text
index.html
css/styles.css
js/core.js        # pure functions, require()-able in Node
js/i18n.js        # dictionaries, language detection, static text replacement
js/catalog.js     # generated Chinese app lists, categories and names
js/app.js         # DOM / events / rendering
scripts/          # data update scripts
sample/           # sample config
test/             # node:test
```

Node 22.22+ or 24.15+ (required by `jsdom@31`). `node_modules` is only needed for tests; the static site does not need it.

Maintainer / AI handover (Chinese): [AGENTS.md](AGENTS.md) — architecture, HMA-OSS semantics, tests, deployment and privacy rules.

### Publish to GitHub Pages

```bash
git init -b main
git add .
git commit -m "Initial commit: HMA-OSS preset editor"
git remote add origin https://github.com/<your-user>/hma-preset-editor.git
git push -u origin main
```

Then open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. `.github/workflows/pages.yml` deploys on every push to `main` (it publishes `index.html`, `css/`, `js/`, `sample/`, `screenshots/`, `.nojekyll`, the READMEs, `AGENTS.md` and `LICENSE`).

## License

This project uses the same license as upstream HMA-OSS: the GNU Affero General Public License v3.0 (AGPL-3.0). See [LICENSE](LICENSE).
