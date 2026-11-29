# Smile & Sunshine — 系統文件

本資料夾用 **PlantUML** 解釋整個玩具店系統：有咩角色、有咩 use case、前端怎樣行、所謂「後端」在邊、快取（localStorage）怎樣運作、資料庫（localStorage 文件）有咩表同關係。

> 全部圖都以 ` ```plantuml ` 圍欄直接內嵌在本檔案的 `.md` 內，冇獨立 `.puml` 檔。
> 用 VS Code 打開任何 `.md`，把游標放入圍欄內按 `Alt + D` 即可預覽。

---

## 文件索引

| 文件 | 內容 | 主要圖 |
|---|---|---|
| [01-system-overview.md](01-system-overview.md) | 系統全貌、部署拓撲、首次載入流程 | 元件圖、部署圖、時序圖 |
| [02-use-cases.md](02-use-cases.md) | 角色與全部 use case、逐個 use case 的流程 | Use Case 圖、Use Case 表 |
| [03-frontend.md](03-frontend.md) | 25 個頁面、15 個 JS 模組、頁面導航與互動 | 頁面地圖、模組依賴圖、時序圖 |
| [04-backend.md](04-backend.md) | 「瀏覽器即後端」的分層、認證、訂單與庫存邏輯 | 分層元件圖、時序圖 |
| [05-cache.md](05-cache.md) | localStorage 快取策略、種子資料版本、訪客購物車合併 | 心智圖、狀態圖、時序圖 |
| [06-database.md](06-database.md) | 資料實體、ERD、欄位字典、JSON 範例 | ER 圖、資料字典 |
| [07-order-lifecycle.md](07-order-lifecycle.md) | 普通訂單與訂製訂單的狀態機、取消與庫存回滾 | 狀態圖、活動圖 |
| [08-deployment-and-demo.md](08-deployment-and-demo.md) | GitHub → Vercel 部署、Demo 帳號、重設方法、限制 | 部署圖、流程圖 |
| [09-ui-design.md](09-ui-design.md) | 設計 token、零 emoji 策略、Lucide 圖示、與 JS 的相容契約 | 層級圖、流程圖 |

---

## 一句話總結

這是一個 **純靜態、無 build step、無真實後端** 的教學專案：

- **前端**：25 個 HTML 頁 + jQuery 1.11.1 + 15 個原生 JS 模組。
- **後端（模擬）**：全部業務邏輯跑在瀏覽器，由 `storage.js` / `auth.js` / `orders.js` 等模組負責。
- **資料庫（模擬）**：瀏覽器 `localStorage` 內的 JSON 文件，key 以 `smileSunshine_` 開頭。
- **快取**：同一份 localStorage 既是「資料庫」亦是「快取」；`demo-seed.js` 以版本號做一次性種子資料。
- **部署**：GitHub `ManShingYip/smile-sunshine` → Vercel 靜態 hosting。

> 因為冇伺服器，所有「安全檢查」都只是前端示範：密碼以明文存於 localStorage，任何識開 DevTools 的人都可以改資料。作品集展示時應清楚標明這是 teaching demo。
