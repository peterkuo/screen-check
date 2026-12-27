# 專案交接（screen-check）

## 目標與使用情境

- 買新機／驗二手螢幕專用的精密校色儀美學檢驗燈板（T2 #13），純前端零依賴、100% 離線可用。
- 全裝置支援（手機／平板單指左右滑切換與點擊隱顯 HUD；桌機支援方向鍵、`1–8`、`H`/`Space`、`F` 全螢幕、`O` 子選項、`?`、`Esc`、`Ctrl/⌘+S`）。

## 施工前查核與適用條件

- 查核日期：2026-12-25（依據 `webapp-kit/AGENTS.md`、`START.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`、`docs/TASTE.md`）。
- R053 分享歸類：純個人即時工具 → 分享鍵置於「？」說明頁頂端。
- 無聲音訊防休眠：嚴守禁令，螢幕恆亮僅採用標準 Screen Wake Lock API，於「？」偏好設定手動啟用。
- 頂部安全留白：`viewport-fit=cover` + `calc(env(safe-area-inset-top, 0px) + var(--top-gap))`（`--top-gap: 16px`、`clamp(16px, 2.4svh, 32px)`）。
- 公開目錄名稱：`tools/directory-names.json` 已填妥 18 語系當地名稱。
- 專案例外：無；`RELEASE_STAGE = 'Beta'` 依發布規範選用 `v001 · Beta` 試作標記。

## 檔案分工、資料保存、版本與快取機制

- `index.html`、`style.css`、`app.js`：全螢幕 Canvas 精密檢驗燈板、8 種圖卡、自適應明暗毛玻璃 HUD、單指滑動與點擊隱顯、R034 說明、R053 分享與錯誤逃生列。
- `locales.js`：18 語系完整介面翻譯。
- `version.js`：`const RELEASE = 'v002';`（頁首顯示 `v002 · Beta by TaiOne`）。
- `sw.js`、`site.js`、`download.js`、`versions.js`：雙快取隔離（瀏覽器自動查版 vs 主畫面手動更新）、GoatCounter 單次計數、離線單檔下載、按需歷史版本。
- `localStorage` 鍵：`screen-check.language`、`screen-check.prefs`（含 `schemaVersion: 1`，全程 `try/catch` 保護與損毀 JSON 自動降級）。

## 單檔離線版產生與驗收、授權和素材來源

- 執行 `node tools/offline.mjs`（或 `node tools/prepare-preview.mjs`）產生 `offline.html`。
- 離線檢查白名單僅放行 R042 `https://peterkuo.github.io/webApps/` 與意見許願箱 `https://peterkuo.github.io/webApps/feedback/?...`。
- 所有程式、圖示與 inline SVG 均原創（TaiOne · MIT License），詳見 `docs/RIGHTS.md`。

## 本機預覽、測試、建置及發布指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node ../webapp-kit/tools/stability-lint.mjs screen-check
node ../webapp-kit/tools/stability-smoke.mjs screen-check
```

## GitHub 儲存庫、分支、Pages 來源、正式網址

- 擁有者／儲存庫：`peterkuo/screen-check`（Public，已設 `origin`）
- 分支／Pages 來源：`main` 根目錄
- 正式網址：`https://peterkuo.github.io/screen-check/`
- 版本：`v002 · Beta`（`history/index.json` 為 `[]`）

## 本次修繕摘要（2026-12-26 · `v002 · Beta`）

依據 `docs/REVIEW.md` 完成關鍵 Bug 與 Top 3 高槓桿修繕：
1. **修復 `Space` 快捷鍵失靈**：放寬 `Space` 判定至 `stage` / `document.body` / `document.documentElement`，並在滑鼠點擊控制列按鈕後自動 `blur()`（保留鍵盤無障礙操作），開頁直按 `Space` 或選完色票按 `Space` 皆可立即隱藏／顯示 HUD。
2. **手機端 HUD 瘦身與 44px 色票熱區（R100）**：將低頻 `#language` 移入「？」的 `.prefs-box`（附帶全球通用地球圖示），讓 `#hudTop` 在 390px 手機保持清爽單行；於 `<=560px` 隱藏 `#prev`/`#next` 並調整底部邊距，使 8 顆 `.swatch-btn` 穩達 `≥44×44px`；移除主頁冗餘 `#hudHint` 減少一行高度。
3. **補齊 OLED 均勻灰階與精準刻度**：於 `gray` 子選項擴充 `50%`（`#808080` 中灰測烙印／DSE）與 `5%`（`#0D0D0D` 暗灰測 OLED Mura），均勻灰模式自動隱藏刻度尺；修正 `#rulerOverlay` 改以全視窗真實百分比定位（`0 / 25.1% / 50.2% / 75.3% / 100%`）；修正 `grid` 模式高 DPR 外框線寬與 Wake Lock 失敗狀態同步。
4. **Top Layer Toast（R098）**：`#toast` 改採 `popover="manual"`，於 `<dialog>` 開啟時點擊分享複製連結仍可清晰浮現於最頂層。

## 續做指令（冷卻解除後）

1. `node ../webapp-kit/tools/lock.mjs acquire screen-check <owner> "發布 screen-check v001 Beta" 60`
2. `node ../webapp-kit/tools/gh-throttle.mjs acquire --wait 90 --owner <owner>`
3. `gh repo create peterkuo/screen-check --public --source=. --remote=origin --description "Minimalist offline display inspection lightboard: solid RGB/BW, 256-step grayscale, checkerboard contrast, and 1px geometry grid."`
4. `gh api -X POST repos/peterkuo/screen-check/pages -f source[branch]=main -f source[path]=/`（並以 `gh repo edit peterkuo/screen-check --homepage https://peterkuo.github.io/screen-check/` 補上 Website）
5. `node ../webapp-kit/tools/publish-app.mjs screen-check --publish --queue`（推送並排入 `webApps` 公開目錄投遞箱）
6. 驗證正式站 200／`version.js`／`offline.html` 後更新本檔、提交、釋鎖並將 `session-status` 標記為 `done`。

## 已測項目與結果、實機待測項目

- 單元／靜態驗證（`v002`）：`node --test tools/verify.mjs` → **20/20 PASS**（含 18 語系完整鍵、離線單檔一致性與白名單、SW 雙快取隔離、GoatCounter 隱私隔離、歷史封存白名單、8 張圖卡與互動控件接線，及 `v002` 修繕回歸驗證）。
- 靜態穩定度快篩：`node ../webapp-kit/tools/stability-lint.mjs screen-check` → **PASS（0 error, 0 warn）**。
- 無頭 Edge 混沌煙霧測試：`node ../webapp-kit/tools/stability-smoke.mjs screen-check` → **PASS（5/5 gates）**。
- 無頭 Edge 核心互動驗證（桌面 `1280×800`、手機直式 `390×844`、手機橫式 `844×390`）：
  - 8 種圖卡像素 RGB 精確驗證（純白／純黑／純紅／純綠／純藍／256 階灰階 `0..255`／`1px` 棋盤格交替／幾何網格深淺雙極性與自適應 HUD 明暗）。
  - HUD 單擊隱藏與恢復（含恢復時立即清除隱藏提示 Toast）、R053 分享鍵位於「？」頂端、`#otherApps` 與 `#feedback` 精確連結、`de`／`ar`（RTL）三尺寸零水平溢位、`file://` 開啟 `offline.html` 運作正常、0 `console.error`、0 `pageerror`。
- 實機待測：iOS Safari / 主畫面版頂端安全區、單指滑動手感、Wake Lock、全螢幕 API 與 OLED／IPS 真機漏光與 `1px` 棋盤格視覺檢驗。

## 已知限制與下一步

- iOS Safari 部分版本不支援網頁 Fullscreen API（點擊時顯示低調 Toast 提示，仍可加入主畫面取得獨立滿版視窗）。
- 瀏覽器 Canvas 的 256 階灰階仍受作業系統色彩管理、HDR／原彩模式與 8-bit / 6-bit+FRC 面板硬體限制影響。
- 轉正時移除 `RELEASE_STAGE = 'Beta'` 並依流程編下一版發布。

- 2026-12-27 (v003): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
