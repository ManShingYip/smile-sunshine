# 09 — UI 設計系統（theme.css + Lucide）

## 9.1 為什麼要這一層

原本三個 CSS 檔累積了四個問題：

| 問題 | 實測 |
|---|---|
| 紫藍漸層 `#667eea → #764ba2` | 22 處，全部是早期後台模板風格 |
| Emoji 直接寫入畫面 | 660 個，跨 40 個檔案（HTML 341 / JS 318 / CSS 1） |
| 重複 selector | main.css 內 11 個（`.navbar-menu` 重複 3 次） |
| 三種綠色混用 | `#2ecc71` / `#28a745` / `#27ae60` |

做法不是重寫 25 個頁面，而是加一層 **theme.css**，只覆寫視覺、不動版面契約。

---

## 9.2 分層與載入次序

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

rectangle "1. main.css" as base
rectangle "2. review.css / validation-enhanced.css" as extra
rectangle "3. theme.css（新）" as theme
rectangle "4. 頁面自己的 <style>" as page
rectangle "5. inline style 屬性" as inline

base --> extra
extra --> theme
theme --> page
page --> inline

note right of theme
  只覆寫顏色、字體、圓角、陰影、間距。
  唯一動到的 display 是 .guest-only /
  .user-only 的訪客／會員切換；
  .show / .active 仍由 JS 控制。
end note

note bottom of page
  theme.css 刻意排在頁面 <style> 之前：
  讓頁面自己的規則仍然優先，
  避免「背景被蓋成白色但文字仍是白色」。
end note
@enduml
```

> 另外，表格標頭與次要按鈕用了 `!important`，
> 因為 `orders.html`、`sales-stock-manage.html` 等頁面有自己一套 `.stock-table th`。

---

## 9.3 設計 token

| Token | 值 | 用途 |
|---|---|---|
| `--bg` | `#f8f7f4` | 暖雪花石白畫布 |
| `--surface` | `#ffffff` | 卡片 |
| `--line` | `#e7e5e4` | 1px 邊框（取代重陰影） |
| `--brand` | `#e11d48` | 顧客前台 CTA（rose-600） |
| `--brand-soft` | `#f59e0b` | 價格、星等（amber-500） |
| `--admin` | `#18181b` | 銷售後台主按鈕（zinc-900） |
| `--admin-tint` | `#f4f4f5` | 後台徽章、hover（zinc-100） |
| `--accent` | `#0f766e` | 分類、次要動作（teal-700） |
| `--ink` | `#1c1917` | 標題 |
| `--muted` | `#57534e` | 內文 |
| `--ok` / `--warn` / `--danger` | `#059669` / `#d97706` / `#e11d48` | 統一語意色 |
| `--radius` | `0.9rem` | 卡片圓角 |
| `--shadow-sm` | `0 1px 2px rgba(28,25,23,.04)` | 幾乎無感的陰影 |

### 前台 vs 後台

| 區域 | 主按鈕 | 表格操作 | 狀態標籤 |
|---|---|---|---|
| 顧客前台 | 玫瑰紅實心 | — | 柔和 pill |
| 銷售後台（`body.admin`） | 墨黑實心 | 白底細框 pill | 柔和 pill |

後台用 `body.admin` 這個 scope 控制，所以同一份 `theme.css` 可以服務兩種風格。

字體：`Plus Jakarta Sans`（英文／數字）＋ `Noto Sans TC`（繁中），
價格與統計數字加 `font-variant-numeric: tabular-nums` 對齊。

---

## 9.4 零 Emoji 與 Lucide

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

start
:HTML 靜態文字有 emoji;
:批次替換成 <i data-lucide="...">;
:載入 lucide UMD;
:icons.js 呼叫 createIcons();

if (之後 JS 動態插入卡片?) then (是)
  :MutationObserver 偵測到 [data-lucide];
  :16ms 後自動 createIcons();
else (否)
endif
stop
@enduml
```

- HTML：151 個 emoji 換成圖示。
- `<script>` / `<style>` 內：172 個直接剝除（避免在 JS 字串裡塞標籤）。
- JS：318 個剝除；Toast 改由 `showToast()` 按 type 選圖示。
- CSS：`content: '⚠️ '` / `content: '✓ '` 改成 SVG data URI（`css/theme.css:499`、`503`）。
  例外：`order-success.html:169` 仍是 `content: '✓'`，未轉 data URI。

`js/icons.js` 提供：

```js
icon('shopping-bag')   // 回傳 <i data-lucide> 字串
refreshIcons()         // 手動重繪（一般不需要）
```

MutationObserver 的價值：`app.js`、`orders.js`、`review.js` 都是字串拼接 HTML，
不需要在每個 render 函式後面加 `refreshIcons()`。

---

## 9.5 與 JavaScript 的契約（不可改）

| 契約 | 用在哪 |
|---|---|
| `.show` / `display:none` 切換 | 27 個 modal / section |
| `body.logged-in` | 導航列訪客／會員切換 |
| `.guest-only` / `.user-only` / `.customer-only` | 同上 |
| `.active` | 導覽列當前頁、願望清單已收藏 |
| `.is-valid` / `.is-invalid` / `.error` / `.success` | 表單驗證 |
| `#cartBadge` | 購物車數量 |
| `.navbar-menu.active` | 手機側滑選單 |

theme.css 只改顏色與形狀。唯一的 display 例外是 `.guest-only` / `.user-only`
的訪客／會員切換（`css/theme.css:232-246`）；其餘 `.show` / `.active` /
`body.logged-in` 等契約都沒有改。

---

## 9.6 元件對照

| 元件 | 原本 | 現在 |
|---|---|---|
| 導覽列 | 紫藍漸層、白字 | 白底毛玻璃、深字、當前頁淡橙底 |
| 卡片 | 10px 圓角 + 重陰影 | `var(--radius)` = 0.9rem（約 14.4px）+ 1px 邊框 + 幾乎無陰影 |
| 主按鈕 | `#667eea` | `var(--brand)` = `#e11d48`，hover 變 `#be123c`，不再位移 |
| 商品卡 | 固定 180px 圖 | `aspect-ratio: 4/3`，hover 圖片微放大 |
| 庫存標籤 | 三種綠／黃／紅 | emerald / amber / rose 三色 pill |
| 訂單列表 | 每張卡橙色漸層 header | 淺灰 header + 彩色狀態 pill |
| 統計卡 | 紫藍漸層 | 白卡 + 左側 3px 色條 |
| 表格 | 紫藍 thead | 淺灰 thead、大寫小字 |
| 彈窗 | main.css 與 review.css 各一套 | theme.css 單一定義 |
| Toast | inline 色塊 + emoji | 品牌色 + Lucide 圖示 |

---

## 9.7 已知限制

- 7 個頁面仍有各自的 `<style>` 區塊（合計約 1,900 行），theme.css 只覆寫大部分；
  少數頁面局部顏色仍由頁面樣式決定。
- 頁面若用 inline `style="color: ..."`，CSS 無法覆寫；已把 45 處紫色 inline 改成品牌色。
- Lucide 由 CDN 載入，離線時圖示不會顯示（但版面不會壞）。
- 沒有 dark mode。
- 沒有 build step，所以沒有 CSS purge／minify。

---

## 9.8 檔案清單

| 檔案 | 角色 |
|---|---|
| `css/theme.css` | 設計層（新增） |
| `js/icons.js` | Lucide 初始化 + MutationObserver（新增） |
| `css/main.css` | 基礎版面（保留；移除 CSS emoji） |
| `css/review.css` | 評價樣式（保留） |
| `css/validation-enhanced.css` | 表單驗證（保留） |
| 25 個 HTML | 加入字體、theme.css、lucide、icons.js；emoji 轉圖示 |
| 20 個 JS | 移除 emoji；`showToast` 改用圖示 |
| `orders.html` | 訂製訂單改讀 flat 欄位（修正「Not specified」） |

---

## 9.9 第二輪：12 個歷史 Bug 修復

第一次只做視覺層，但實際上有 12 個功能缺陷留在線上，所以第二輪逐個修。

| 編號 | 檔案 | 問題 | 修法 |
|---|---|---|---|
| B01 | `pages-sales/*.html`、`js/ui.js` | 員工標籤 `color: white` 在白底導覽列隱形 | 改為 `.staff-badge` 淡灰膠囊 |
| B02 | `js/sales-dashboard.js` | 表格用 `class="data-table"`，全站 CSS 只有 `.table` | 改為 `class="table"` |
| B03 | `sales-toys-manage.html` | 圖片預覽破圖（相對路徑缺 `../`） | `updateImagePreview()` 先過 `fixImagePath()`，並加 onerror fallback |
| B04 | `js/app.js` | 銷售「管理商品」連到不存在的 `sales/toys-manage.html` | 改為 `pages-sales/sales-toys-manage.html` |
| B05 | `js/app.js`、`order-success.html` | 跳轉 `customer-orders.html`（根目錄無此檔） | 改為 `orders.html` |
| B06 | `sales-reports.html` | 呼叫不存在的 `StorageManager.logout()` | 改用全域 `logout()` |
| B07 | `sales-reports.html` | 營收把未送達訂單都算進去；而且預設「本月」，與儀表板的「全部時間」對不上 | 只計 `delivered`；新增 **All Time** 並設為預設；另加分佈統計 `pending-review` / `approved` / `rejected` |
| B08 | `orders.html` | Buy Again 只比對 `orderId`，永遠找不到 | 改為 `o.id === orderId \|\| o.orderId === orderId` |
| B09 | `js/review.js` | `hasUserPurchased()` 讀永遠空的 `user.orders` | 改查 `getAllOrders()`，並要求 `delivered` |
| B10 | `customer-profile.html` | 兩個表單完全沒有 handler | 綁 `#profileForm` / `#passwordForm`，寫入 `StorageManager.updateUser()` |
| B11 | `js/orders.js` | 改狀態用原生 `window.prompt()` | 改為 `openStatusModal()` 卡片式選單 |
| B12 | `sales-toys-manage.html` | 新商品 ID 是 `toy<timestamp>` | 改為 `generateToyId()` → `TOY021` 格式 |

另外把剩下兩個 `prompt()`（拒絕訂製、停用商品）也換成 `openTextModal()`。

---

## 9.10 第二輪：頁面互通

| 編號 | 改動 | 效果 |
|---|---|---|
| N1 | `sales-orders-manage.html` 讀 `?id=` 與 `?status=` | 儀表板點「View details」會直接高亮並捲到該訂單 |
| N2 | 儀表板統計卡變成連結；新增「Low Stock」卡 | 一 click 跳到已篩選的訂單／庫存頁 |
| N3 | `order-detail.html` 返回按鈕依角色 | sales → `sales-orders-manage.html`；customer → `orders.html` |
| N4 | `index.html` 加 `#featuredToys` 容器 | 首頁真正顯示 6 個精選商品（之前 `loadFeaturedToys()` 因找不到容器而跳過） |
| N5 | `pages-customer/customer-{home,orders,wishlist}.html` | 自動導向新版頁面，避免展示時誤入舊資料 |

---

## 9.11 為什麼仍然沒有引入 Flowbite runtime

評估過，但這個專案有 27 個用 jQuery `show()/hide()` 控制的彈窗，
Flowbite 用 `data-modal-target` + 自己的 JS；兩者並存會互相搶事件。
加上 Tailwind Browser CDN 是 runtime JIT，而且它的 preflight 會重設
`h1-h6` margin、`ul` list-style、`button` background —— 25 頁會同時走位。

折衷做法：**照 Flowbite 的設計語言實作**（zinc/rose、outline pill、粉彩 badge、
`body.admin` scope），但不引入它的 CSS/JS。若日後要真正上 Tailwind，
建議加一個 build step（Vite 或 Tailwind CLI），而不是 CDN。
