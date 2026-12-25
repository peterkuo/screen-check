# screen-check 素材與授權

起始架構、通用翻譯鍵、離線封裝與發布工具來自本機 `webapp-kit`（MIT 授權），保留原聲明。主畫面圖示由本專案 `tools/icons.mjs` 以 Node.js 原生繪製，介面圖示為自製精簡 inline SVG，使用系統字型與等寬字型，零外部字體／CDN。TaiOne 僅作個人筆名，商標沿用既有查核紀錄，不重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| 檢驗圖卡繪製、HUD、樣式、18 語產品文案 | TaiOne · MIT License | 可自由修改與再散布，保留 MIT 與著作權聲明 | `LICENSE`、`index.html`、`offline.html`（2026-12-25） |
| 應用圖示 `icons/app-180/192/512.png`（由 `tools/icons.mjs` 原創生成） | TaiOne · MIT License | 同上 | `tools/icons.mjs`（2026-12-25） |
| 基礎範本與離線封裝／驗證工具 | TaiOne (`webapp-kit`) · MIT License | 同上 | `LICENSE`（2026-12-25） |

## 歷史版本

每次封存核對原版 LICENSE 與隔離規則。首版 `v001` 的 `history/index.json` 為 `[]`。`tools/history.mjs` 僅白名單放行 R042 公開清單連結與意見許願箱連結，其餘外部連結一律拒絕。

## 瀏覽統計（2026-12-25）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽，限定 `/screen-check/` 及 `index.html`，固定路徑與標題，排除網址參數、片段、設定與操作。本機預覽、離線啟動與下載版不計數。
