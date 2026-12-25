# screen-check 專案規則

此為獨立的 GitHub Pages Web App。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節（無法存取時讀 `docs/WEBAPP-RULES.md`），再按順序讀本專案 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層與第二層，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。

- 使用繁體中文（台灣）溝通，公開網頁原文、GitHub About、README 使用英文。
- 動手編輯前先用 `../webapp-kit/tools/lock.mjs acquire screen-check` 取得專案鎖，完成或交接時釋放。
- App 內容變更後先執行 `node tools/prepare-preview.mjs` 建置 `offline.html`，跑 `node --test tools/verify.mjs`、`../webapp-kit/tools/stability-lint.mjs screen-check`、`../webapp-kit/tools/stability-smoke.mjs screen-check`。
- 公開目錄同步走投遞箱（`node tools/publish-app.mjs screen-check --publish --queue`），不搶 `webApps` 鎖。

## 本專案特有需求與定位

- **T2 #13 螢幕檢驗燈板（`v001 · Beta`）**：專注螢幕硬體檢驗（純白、純黑、純紅、純綠、純藍、256 階灰階、棋盤格對比、1px 幾何網格），**刻意不納入視力或色覺測驗**以免失焦。
- **分享按鈕位置（R053）**：純個人即時檢驗工具，分享鍵收進「？」說明頁頂端，維持檢驗主畫面無干擾。
- **無聲音訊防休眠禁令**：螢幕恆亮僅採用標準 Screen Wake Lock API，且由使用者在「？」偏好設定手動開啟。
- **版號格式**：`version.js` 維持 `const RELEASE = 'v001';`，`app.js` 的 `RELEASE_STAGE = 'Beta'` 於頁首版號旁顯示低調 `v001 · Beta by TaiOne`。轉正時將 `RELEASE_STAGE` 改為 `''` 並升版。
- **離線白名單**：`offline.html` 僅允許 R042 `https://peterkuo.github.io/webApps/` 與意見許願箱 `https://peterkuo.github.io/webApps/feedback/?...` 兩組原生連結，其餘外部 `href`/`src` 嚴格禁止。
