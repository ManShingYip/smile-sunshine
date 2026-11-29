# 03 — 前端（Frontend）

## 3.1 前端組成

- **25 個 HTML 頁面**：15 個 root 公開／顧客頁、5 個 `pages-customer/`（4 個舊版＋`customer-customize.html`）、5 個銷售後台頁。
- **4 個 CSS 檔**：`main.css`（版面、navbar、卡片、按鈕）、`theme.css`（設計層與 `ui-` 元件 kit）、`review.css`（評價元件）、`validation-enhanced.css`（表單錯誤樣式）。
- **18 個 JavaScript 模組**：全部是 global script，沒有 bundler、沒有 import/export。
- **jQuery 1.11.1**：vendored 於 `js/jquery-1.11.1.min.js`；`wishlist.html` 使用 3.6.0。

沒有 React / Vue / build step，直接開 HTML 就跑到。

---

## 3.2 頁面地圖（Page Map）

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
left to right direction
skinparam rectangle {
  BackgroundColor #F7F9FF
  BorderColor #667EEA
}

rectangle "公開 / 訪客" {
  rectangle "index.html\n首頁" as index
  rectangle "toys.html\n玩具目錄" as toys
  rectangle "toy-detail.html\n玩具詳情" as detail
  rectangle "cart.html\n購物車" as cart
  rectangle "about.html\n關於我們" as about
  rectangle "privacy.html\n私隱政策" as privacy
  rectangle "terms.html\n使用條款" as terms
  rectangle "login.html\n登入" as login
  rectangle "register.html\n註冊" as register
}

rectangle "顧客流程" {
  rectangle "checkout.html\n結帳" as checkout
  rectangle "order-success.html\n下單成功" as success
  rectangle "order-confirmation.html\n訂單確認" as confirmation
  rectangle "orders.html\n我的訂單" as orders
  rectangle "order-detail.html\n訂單詳情" as orderDetail
  rectangle "wishlist.html\n願望清單" as wishlist
  rectangle "customer-customize.html\n訂製玩具" as customize
}

rectangle "銷售後台 pages-sales/" {
  rectangle "sales-dashboard.html\n儀表板" as dash
  rectangle "sales-toys-manage.html\n玩具管理" as toyMgmt
  rectangle "sales-stock-manage.html\n庫存管理" as stockMgmt
  rectangle "sales-orders-manage.html\n訂單管理" as orderMgmt
  rectangle "sales-reports.html\n銷售報表" as reports
}

index --> toys
index --> about
index --> cart
index --> login
index --> register
index --> wishlist
index --> orders
index --> customize
toys --> detail
detail --> cart
detail --> login
cart --> checkout
cart --> login
checkout --> success
success --> orderDetail
success --> orders
orders --> orderDetail
orderDetail --> orders
login --> index
login --> dash
register --> index
dash --> toyMgmt
dash --> stockMgmt
dash --> orderMgmt
dash --> reports
orderMgmt --> orderDetail

note bottom of customize
  舊版顧客頁（pages-customer/）
  customer-home / customer-orders /
  customer-wishlist / customer-profile
  仍存在，主要作對照及避免舊連結 404。
end note

@enduml
```

---

## 3.3 JavaScript 模組依賴圖

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
top to bottom direction

package "資料層" {
  [storage.js\nStorageManager] as storage
  [toys-data.js\n20 個預設玩具] as toys
}

package "領域邏輯" {
  [auth.js\nlogin / register / logout] as auth
  [cart.js\nCartManager] as cart
  [wishlist.js\nWishlistManager] as wishlist
  [orders.js\nOrderManager] as orders
  [customize.js\nCustomOrderManager] as customize
  [custom-order-chat.js\n審批 + 訊息] as chat
  [review.js\n評價] as review
}

package "介面層" {
  [ui.js\nnavbar / badge / toast] as ui
  [app.js\n首頁、目錄、詳情] as app
  [validation.js\nvalidation-enhanced.js] as validation
  [sales-dashboard.js] as dash
  [demo-seed.js] as seed
}

storage --> toys : 讀寫
auth --> storage
cart --> storage
wishlist --> storage
orders --> storage
orders --> cart
orders --> toys
customize --> storage
customize --> auth
chat --> storage
chat --> orders
review --> storage
review --> orders : 檢查是否購買過

ui --> storage
app --> toys
app --> cart
app --> wishlist
app --> orders
app --> review
app --> ui
dash --> storage
dash --> orders
validation --> ui
seed --> storage
seed --> toys

@enduml
```

### 各模組責任

| 模組 | 主要 global | 責任 |
|---|---|---|
| `storage.js` | `StorageManager` | 所有 localStorage 讀寫、庫存、購物車、訂單、匯出／匯入 |
| `toys-data.js` | `initToysData`, `getAllToys` | 首次寫入 20 個玩具；圖片路徑修正 |
| `auth.js` | `login`, `logout`, `register` | 註冊、登入、登出、角色檢查、表單驗證 |
| `cart.js` | `addToCart`, `getCartDetails`, `updateCartQuantity` | 購物車 CRUD、庫存檢查、badge 更新 |
| `wishlist.js` | `addToWishlist`, `removeFromWishlist` | 願望清單（存在 `user.wishlist[]`） |
| `orders.js` | `createOrder`, `updateOrderStatus`, `cancelOrder` | 訂單建立、狀態機、取消、庫存扣減／回滾 |
| `customize.js` | `submitCustomOrder`, `calculatePrice` | 訂製表單計價、建立 `CUSTOM` 訂單 |
| `custom-order-chat.js` | `CustomOrderManager`（定義於此）、`CommentManager` | 訂製狀態審批、價格調整、雙向訊息 |
| `review.js` | `addReview`, `renderReviews` | 星級、評論、helpful 投票、Verified 標記 |
| `ui.js` | `updateCartBadge`, `showToast`, `checkPermission`, `enforcePageRole` | 導航列、角色顯示、提示、頁面權限 |
| `app.js` | 頁面初始化 | 首頁統計、目錄搜尋／篩選／排序、詳情頁渲染 |
| `validation.js` / `validation-enhanced.js` | `validateEmail`, `enhancedEmailValidation`, `enhancedPhoneValidation` 等 | 表單即時驗證與錯誤訊息 |
| `sales-dashboard.js` | `loadStatistics`, `loadRecentOrders`, `loadLowStock` | 銷售統計與最近訂單 |
| `demo-seed.js` | `DemoSeed` | 展示資料種子、一 click 登入、重設 |

> 頁面權限只有一份實作，在 `ui.js`：`checkPermission(requiredRole, loginUrl)` 負責檢查與重定向，`enforcePageRole()` 按 `/pages-customer/`、`/pages-sales/` 路徑代為判斷，重定向 URL 由 `ssUrl()` 依頁面深度組成。`auth.js:510-515` 的註解亦指明檢查已移到 `ui.js`。

---

## 3.4 頁面啟動流程（Bootstrap）

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

participant "HTML" as html
participant "storage.js" as storage
participant "auth.js / ui.js" as ui
participant "頁面專屬 JS\n(app.js / orders.js …)" as pageJs
database "localStorage" as ls
actor "使用者" as user

html -> storage : script 載入
html -> ui : script 載入
html -> pageJs : script 載入
html -> html : DOMContentLoaded / jQuery ready
pageJs -> storage : getCurrentUser()
storage -> ls : 讀 currentUser
alt 未登入且頁面需要登入
  ui -> user : 提示 / 跳轉 login.html
else 已登入
  ui -> html : 更新 navbar、角色名稱、cart badge
  pageJs -> ls : 讀取頁面需要的資料
  pageJs -> html : 渲染列表 / 表單 / 統計
end
user -> html : 互動（click / submit）
html -> pageJs : 事件 handler
pageJs -> storage : 寫入變更
storage -> ls : JSON.stringify
pageJs -> html : 更新 DOM / toast
@enduml
```

---

## 3.5 時序圖：訪客瀏覽 → 加入購物車

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "訪客" as user
participant "toys.html" as toys
participant "toy-detail.html" as detail
participant "app.js" as app
participant "cart.js" as cart
participant "storage.js" as storage
database "localStorage" as ls

user -> toys : 開啟目錄
toys -> app : DOM ready
app -> storage : getActiveToys()
storage -> ls : 讀 smileSunshine_toys
ls --> storage : 20 個玩具
app --> toys : 渲染卡片（圖片、價格、庫存）
user -> toys : 輸入「teddy」/ 選分類
app --> toys : 即時篩選結果
user -> detail : 點擊玩具
detail -> app : 讀 URL ?id=TOY001
app -> storage : getToyById('TOY001')
app --> detail : 顯示詳情 + 評價
user -> detail : 選數量 2 → Add to Cart
detail -> cart : addToCart('TOY001', 2)
cart -> storage : checkStock('TOY001', 2)
storage --> cart : 足夠
cart -> storage : getCart() / setCart()
storage -> ls : 寫 smileSunshine_cart_guest
cart -> cart : updateCartBadge()
cart --> user : toast「Added to cart」
@enduml
```

### 重點

- 訪客購物車使用 key `smileSunshine_cart_guest`。
- 加入前會檢查庫存；不足會顯示錯誤。
- Badge 即時更新，不需要重新整理。

---

## 3.6 時序圖：結帳

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "顧客" as user
participant "checkout.html" as checkout
participant "cart.js" as cart
participant "orders.js" as orders
participant "storage.js" as storage
database "localStorage" as ls

user -> checkout : 開啟結帳頁
checkout -> storage : getCurrentUser()
checkout -> cart : getCartDetails()
cart --> checkout : 項目 + 小計
checkout -> checkout : 運費 = 小計 >= 500 ? 0 : 50
checkout --> user : 顯示表單（已預填地址）
user -> checkout : 填資料 → Place Order
checkout -> orders : createOrder(formData)
orders -> storage : checkCartStock()
alt 庫存不足
  orders --> checkout : { success:false, issues }
  checkout --> user : 顯示缺貨提示
else 庫存足夠
  orders -> orders : generateOrderId()\nORDyyyymmdd###
  orders -> storage : deductStock() × 每項
  storage -> ls : 更新 smileSunshine_toys
  orders -> storage : addOrder(order)
  storage -> ls : 寫 smileSunshine_orders
  orders -> storage : clearCart()
  orders --> checkout : { success:true, order }
  checkout -> checkout : 帶 ?orderId= 跳轉
  checkout -> user : 跳轉 order-success.html
end
@enduml
```

---

## 3.7 前端 UX 細節

| 功能 | 實作 |
|---|---|
| 導航列 | `ui.js` 偵測靜態 navbar，按角色顯示 `guest-only` / `customer-only` / `user-only` |
| Cart badge | `updateCartBadge()` 讀購物車總數量 |
| Toast | `showToast(message, type)`，3 秒自動消失 |
| 表單驗證 | `validation-enhanced.js` 即時檢查 email、電話、密碼強度 |
| 響應式 | `main.css` media query；手機顯示漢堡選單 |
| 訂單時間線 | `order-detail.html` 讀 `order.statusHistory[]` 渲染 |
| 訂製訊息 | `custom-order-chat.js` 把訊息存在 `order.comments[]` |
| 列印訂單 | `window.print()` + `@media print` CSS |

---

## 3.8 已知前端限制

1. 部分舊連結仍指向 `customer-orders.html` 等舊頁；已保留檔案避免 404。
2. Lucide 圖示（`index.html:171`）與 Google Fonts（`index.html:19`）仍由外部載入，離線或連不到 CDN 時 icon 與字型會失效。
3. 所有 JS 都是 global scope，載入次序影響初始化與覆寫結果。
4. 沒有前端 router；頁面之間用 `.html` 相對路徑，所以 Vercel 不可開 `cleanUrls`。
