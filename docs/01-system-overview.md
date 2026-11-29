# 01 — 系統總覽（System Overview）

## 1.1 這個系統是什麼

Smile & Sunshine 是一個玩具店網站， originally 為 HKIIT 4506 Computing Project 而做，現時整理成可公開展示的作品集 demo。

它 **不是** 傳統的「前端 + API + 資料庫」三層架構，而是：

- 靜態 HTML / CSS / JavaScript（jQuery 1.11.1）
- 所有業務邏輯在瀏覽器執行
- 所有資料存在 `localStorage`
- 部署在 Vercel 的靜態 hosting（CDN）

這種架構有時叫 **Local-first / Serverless-static demo**：沒有伺服器程序、沒有資料庫連線、沒有 API key，任何一部電腦開瀏覽器就跑到。

---

## 1.2 系統元件圖

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
left to right direction

actor "訪客\nGuest" as guest
actor "顧客\nCustomer" as customer
actor "售貨員\nSales" as sales

rectangle "Vercel 靜態 Hosting（CDN）" as vercel {
  rectangle "25 個 HTML 頁面" as pages
  rectangle "CSS\nmain.css + theme.css\n（部分頁另載 review.css /\nvalidation-enhanced.css）" as css
  rectangle "18 個 JavaScript 模組" as js
  folder "圖片 image/\n（已壓縮）" as img
}

rectangle "瀏覽器 Runtime" as browser {
  rectangle "jQuery 1.11.1\n（本機 js/ 檔案）" as jq
  database "localStorage\nJSON 文件" as ls
  rectangle "DOM / 事件" as dom
}

guest --> pages
customer --> pages
sales --> pages
pages --> css
pages --> js
pages --> img
js --> jq
js --> dom
js --> ls
vercel ..> browser : HTTPS 下載靜態檔

note bottom of ls
  沒有伺服器、沒有 SQL。
  localStorage 就是這個系統的
  「資料庫 + 快取」。
end note

@enduml
```

### 讀圖重點

| 元件 | 角色 |
|---|---|
| HTML 頁面 | 版面與表單；每頁用 `<script>` 載入需要的 JS 模組 |
| `js/*.js` | 真正的「應用程式」：認證、購物車、訂單、庫存、評價、UI |
| `localStorage` | 持久化資料；重新整理頁面資料仍然在 |
| jQuery（`js/jquery-1.11.1.min.js`） | DOM 操作與 AJAX-free 事件處理 |
| Vercel | 只負責把靜態檔送到瀏覽器，不執行業務邏輯 |

---

## 1.3 部署拓撲圖

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

node "開發者電腦" as dev {
  artifact "SmileAndSunshine/\n（HTML + JS + CSS + image）" as src
}

cloud "GitHub" as gh {
  artifact "ManShingYip/smile-sunshine\n（repo root = 網站 root）" as repo
}

node "Vercel Edge Network" as vercel {
  artifact "Static deployment\n（production + preview）" as deploy
}

node "任何訪客的瀏覽器" as client {
  artifact "HTML / JS / CSS / 圖片" as assets
  database "localStorage" as ls
}

dev --> gh : git push
gh --> vercel : import / auto deploy
vercel --> client : HTTPS
assets --> ls : 讀寫資料

note right of repo
  只把 SmileAndSunshine/ 的內容
  放在 repo root。
  colab/、AGENTS.md、docs 工具檔
  不會部署。
end note

@enduml
```

---

## 1.4 首次載入發生什麼事（First Load Sequence）

每次開啟任何一頁，瀏覽器都會由零開始建立執行環境；`demo-seed.js` 會檢查種子版本，必要時寫入展示資料。

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "訪客" as user
participant "HTML 頁面" as page
participant "storage.js" as storage
participant "demo-seed.js" as seed
participant "toys-data.js" as toys
participant "ui.js" as ui
database "localStorage" as ls

user -> page : 開啟 URL
page -> storage : 載入 StorageManager
page -> seed : 載入 demo-seed.js
seed -> ls : 讀 smileSunshine_demoSeedVersion
alt 版本不同或未初始化
  seed -> ls : 寫入 demo 用戶、訂單、評價
  seed -> ls : 更新版本號
else 版本相同
  seed --> seed : 不做任何事（idempotent）
end
page -> toys : initToysData()
toys -> ls : 讀 smileSunshine_toys
alt 未有玩具資料
  toys -> ls : 寫入 20 個預設玩具
end
page -> ui : DOM ready
ui -> storage : getCurrentUser()
alt 已登入
  ui -> page : 顯示 customer / sales 導航
else 訪客
  ui -> page : 顯示 Login / Register
end
page --> user : 可互動頁面

@enduml
```

### 為何要這樣設計

1. **零安裝**：reviewer 開網址即用，不需要 seed script 或資料庫。
2. **可重現**：每次用同一個 `DEMO_SEED_VERSION`，展示內容一致。
3. **不覆蓋用戶資料**：已有相同版本的瀏覽器不會重複寫入；新註冊的帳號會保留。
4. **可重設**：登入頁提供「Reset demo data」，一 click 回到初始狀態。

---

## 1.5 技術選型與取捨

| 選擇 | 原因 | 代價 |
|---|---|---|
| 純靜態 HTML | 功課要求、容易部署、零伺服器成本 | 沒有真正的多用戶同步 |
| jQuery 1.11.1 | 原專案已使用；舊 browser 兼容 | 體積較大、API 較舊 |
| localStorage | 簡單、同步、不需後端 | 約 5 MB 上限；明文；只限同一瀏覽器 |
| 前端權限檢查 | demo 需要展示角色差異 | 不是安全邊界，只屬 UX |
| Demo seed | reviewer 一開就有靚資料 | 需要版本管理與重設機制 |
| Vercel | 免費、自動 HTTPS、Git push 即部署 | 靜態 only，不能跑 server code |

---

## 1.6 目錄結構

```text
SmileAndSunshine/            ← 部署 root
├── *.html                   ← 15 個顧客／公開頁
├── pages-customer/          ← 4 個舊版別名頁 + customer-customize.html
├── pages-sales/             ← 5 個售貨員後台頁
├── css/
│   ├── main.css
│   ├── theme.css
│   ├── review.css
│   └── validation-enhanced.css
├── js/                      ← 18 個模組
├── image/
│   ├── logo/
│   └── toys/                ← 20 張已壓縮玩具圖
└── docs/                    ← 本文件（PlantUML 內嵌）
```

> `pages-customer/` 內四個頁面（`customer-home`、`customer-orders`、`customer-wishlist`、`customer-profile`）是舊版別名；同目錄的 `customer-customize.html` 是現行訂製頁，navbar 直接連到（`js/ui.js:77`）。現時主要顧客流程使用 root 的 `orders.html`、`wishlist.html`、`order-detail.html`。保留別名是為了展示演進過程，亦避免舊連結 404。
