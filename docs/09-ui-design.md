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
  不改 display 規則，因為 JS 依賴
  .show / .active / body.logged-in
end note

note bottom of page
  theme.css 刻意排在頁面 <style> 之前：
  讓頁面自己的規則仍然優先，
  避免「背景被蓋成白色但文字仍是白色」。
end note
@enduml
```

> 唯一的例外：表格標頭與次要按鈕用了 `!important`，
> 因為 `orders.html`、`sales-stock-manage.html` 等頁面有自己一套 `.stock-table th`。

---

## 9.3 設計 token

| Token | 值 | 用途 |
|---|---|---|
| `--bg` | `#fafaf9` | 畫布（stone-50） |
| `--surface` | `#ffffff` | 卡片 |
| `--line` | `#e7e5e4` | 1px 邊框（取代重陰影） |
| `--brand` | `#ea580c` | 主要 CTA（orange-600） |
| `--brand-soft` | `#f59e0b` | 價格、重點（amber-500） |
| `--accent` | `#0f766e` | 分類、次要動作（teal-700） |
| `--ink` | `#1c1917` | 標題 |
| `--muted` | `#57534e` | 內文 |
| `--ok` / `--warn` / `--danger` | `#059669` / `#d97706` / `#e11d48` | 統一語意色 |
| `--radius` | `0.9rem` | 卡片圓角 |
| `--shadow-sm` | `0 1px 2px rgba(28,25,23,.04)` | 幾乎無感的陰影 |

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
- CSS：`content: '⚠️ '` / `content: '✓ '` 改成 SVG data URI。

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

theme.css 只改顏色與形狀，**沒有**改上述任何 display 邏輯。

---

## 9.6 元件對照

| 元件 | 原本 | 現在 |
|---|---|---|
| 導覽列 | 紫藍漸層、白字 | 白底毛玻璃、深字、當前頁淡橙底 |
| 卡片 | 10px 圓角 + 重陰影 | 16px 圓角 + 1px 邊框 + 幾乎無陰影 |
| 主按鈕 | `#667eea` | `#ea580c`，hover 變深，不再位移 |
| 商品卡 | 固定 180px 圖 | `aspect-ratio: 4/3`，hover 圖片微放大 |
| 庫存標籤 | 三種綠／黃／紅 | emerald / amber / rose 三色 pill |
| 訂單列表 | 每張卡橙色漸層 header | 淺灰 header + 彩色狀態 pill |
| 統計卡 | 紫藍漸層 | 白卡 + 左側 3px 色條 |
| 表格 | 紫藍 thead | 淺灰 thead、大寫小字 |
| 彈窗 | main.css 與 review.css 各一套 | theme.css 單一定義 |
| Toast | inline 色塊 + emoji | 品牌色 + Lucide 圖示 |

---

## 9.7 已知限制

- 25 個頁面仍有各自的 `<style>` 區塊（合計約 1,900 行），theme.css 只覆寫大部分；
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
| 15 個 JS | 移除 emoji；`showToast` 改用圖示 |
| `orders.html` | 訂製訂單改讀 flat 欄位（修正「Not specified」） |
