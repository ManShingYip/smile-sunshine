# 04 — 「後端」（Backend in the Browser）

## 4.1 先講清楚：這個專案沒有伺服器

傳統三層架構是：

```text
Browser → HTTP API → Server → SQL Database
```

Smile & Sunshine 是：

```text
Browser（HTML + JS）→ StorageManager → localStorage
```

所以「後端」其實是 **瀏覽器內的一層 JavaScript 業務邏輯**。它模擬了後端應有的職責：

- 認證與授權（login / role check）
- 資料驗證（required、格式、庫存）
- 業務規則（訂單狀態機、庫存扣減／回滾、訂製審批）
- 資料持久化（localStorage JSON）

> 這種設計的優點是零成本、易展示；缺點是沒有真正的安全邊界、不能多裝置同步。

---

## 4.2 分層架構圖

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
top to bottom direction

package "Presentation Layer（頁面 / 表單 / DOM）" {
  [HTML 頁面] as pages
  [ui.js\nnavbar / toast / badge] as ui
  [validation.js\nvalidation-enhanced.js] as validation
}

package "Domain Layer（業務邏輯）" {
  [auth.js\nlogin / register] as auth
  [cart.js\n購物車函式] as cart
  [wishlist.js\n收藏函式] as wishlist
  [orders.js\ncreateOrder / updateOrderStatus] as orders
  [customize.js\nsubmitCustomOrder] as customize
  [custom-order-chat.js\nCustomOrderManager\n審批 / 訊息] as chat
  [review.js\naddReview] as review
  [sales-dashboard.js\nReporting] as reports
}

package "Data Access Layer" {
  [storage.js\nStorageManager] as storage
  [toys-data.js\ninitial data] as toys
}

database "localStorage\n(JSON documents)" as ls

pages --> ui
pages --> validation
pages --> auth
pages --> cart
pages --> wishlist
pages --> orders
pages --> customize
pages --> chat
pages --> review
pages --> reports

auth --> storage
cart --> storage
wishlist --> storage
orders --> storage
orders --> cart
customize --> storage
chat --> storage
chat --> orders
review --> storage
review --> orders
reports --> storage
toys --> storage
storage --> ls

@enduml
```

> 上圖只是分層示意。真正以物件形式存在的只有 `StorageManager`（`js/storage.js:10`）、
> `CommentManager`（`js/custom-order-chat.js:11`）與 `CustomOrderManager`（`js/custom-order-chat.js:138`）；
> 其餘都是直接呼叫的全域函式（`login()`、`createOrder()`、`addReview()`…）。

### 分層責任

| 層 | 負責 | 不負責 |
|---|---|---|
| Presentation | 顯示、收集輸入、即時驗證、提示 | 業務規則、直接讀寫 localStorage |
| Domain | 權限、狀態機、計算、庫存 | DOM 細節（少數 toast 例外） |
| Data Access | JSON 序列化、key 管理、CRUD | 業務判斷 |
| Persistence | 瀏覽器儲存 | 任何邏輯 |

---

## 4.3 認證與授權

### 4.3.1 登入時序圖

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "使用者" as user
participant "login.html" as page
participant "auth.js\nlogin()" as auth
participant "storage.js" as storage
database "localStorage" as ls

user -> page : 輸入 email + password
page -> auth : login()
auth -> storage : getUsers()
storage -> ls : 讀 smileSunshine_users
ls --> storage : User[]
auth -> auth : 以 email（小寫）比對\npassword 明文比對
alt 找不到（email 或密碼不符）
  auth --> page : 顯示錯誤
else 成功
  auth -> storage : setCurrentUser(user)
  storage -> ls : 寫 smileSunshine_currentUser
  auth -> storage : mergeGuestCart(user.id)
  storage -> ls : 合併 guest cart → user cart
  auth -> page : 顯示成功
  auth -> page : 1 秒後跳轉\ncustomer → index.html\nsales → pages-sales/sales-dashboard.html
end

@enduml
```

### 4.3.2 頁面權限檢查

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

start
:頁面載入;
:checkPermission(requiredRole);
:getCurrentUser();
if (有 currentUser?) then (否)
  :toast 提示 + 700ms 後 location.replace(login.html);
  stop
endif
if (requiredRole 為 'sales'?) then (是)
  if (role === 'sales'?) then (否)
    :redirect index.html;
    stop
  endif
else (customer 頁)
  if (role === 'customer'?) then (否)
    :redirect sales dashboard;
    stop
  endif
endif
:載入頁面資料;
stop
@enduml
```

### 4.3.3 密碼與安全

- 密碼以 **明文** 存在 `smileSunshine_users[].password`。
- 登入比對是 `user.password === input`。
- 沒有 session token、沒有 HTTPS API、沒有 CSRF 概念。
- 這是教學 demo 的刻意簡化；文件與 README 必須標明。

---

## 4.4 訂單建立（Order Creation）

### 4.4.1 驗證規則

| 檢查 | 規則 | 錯誤處理 |
|---|---|---|
| 登入 | 必須是 customer | 提示先登入 |
| 購物車 | 至少 1 項 | 「Cart is empty」 |
| 收件人 | 必填 | alert / toast |
| 電話 | 必填（只檢查非空；8 位數字規則只在註冊時用） | 驗證訊息 |
| 地址 | 必填（COD 也必填） | 驗證訊息 |
| 付款方式 | `credit` / `paypal` / `cod` | 必選 |
| 庫存 | 每項 `quantity <= toy.stock` | 列出缺貨項目 |
| 金額 | 小計 + 運費（滿 $500 免運） | 由前端計算 |

### 4.4.2 建立訂單時序圖

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

participant "checkout.html" as page
participant "orders.js\ncreateOrder()" as orders
participant "cart.js" as cart
participant "storage.js" as storage
database "localStorage" as ls

page -> orders : createOrder({receiverName, receiverPhone,\nshippingAddress, paymentMethod, subtotal, shipping, total})
orders -> storage : getCurrentUser()
orders -> cart : getCartDetails()
orders -> orders : validateCart()
alt 庫存不足
  orders --> page : null + 顯示缺貨
else 通過
  orders -> orders : generateOrderId()\nORD + yyyymmdd + 3 位序號
  loop 每個購物車項目
    orders -> storage : deductStock(toyId, qty, reason)
    storage -> ls : 更新 toy.stock
    storage -> ls : 寫 stockHistory
  end
  orders -> storage : addOrder(order)
  storage -> ls : 寫 smileSunshine_orders
  orders -> storage : clearCart()
  orders --> page : order 物件
  page -> page : location = order-success.html?orderId=...
  page -> page : location = order-success.html
end

@enduml
```

### 4.4.3 訂單物件（新訂單）

```json
{
  "id": "ORD20261129001",
  "userId": "USER_DEMO_CUSTOMER",
  "userName": "Demo Customer",
  "status": "pending",
  "items": [
    { "toyId": "TOY001", "toyName": "Teddy bear", "price": 299, "quantity": 1, "subtotal": 299 }
  ],
  "shippingAddress": { "name": "Demo Customer", "phone": "91234567", "address": "..." },
  "paymentMethod": "credit",
  "subtotal": 299,
  "shipping": 50,
  "total": 349,
  "totalAmount": 349,
  "totalPrice": 349,
  "createdAt": "2026-11-29T02:15:00.000Z",
  "orderDate": "2026-11-29T02:15:00.000Z",
  "updatedAt": "2026-11-29T02:15:00.000Z",
  "comments": [],
  "statusHistory": [
    {
      "fromStatus": null,
      "toStatus": "pending",
      "timestamp": "2026-11-29T02:15:00.000Z",
      "changedBy": "USER_DEMO_CUSTOMER",
      "changedByName": "Demo Customer",
      "note": "Order placed by customer."
    }
  ]
}
```

---

## 4.5 訂單狀態更新（Sales）

### 4.5.1 狀態機規則

```text
pending      → processing | cancelled
processing   → shipped    | cancelled
shipped      → delivered
delivered    → （終點）
cancelled    → （終點）
```

### 4.5.2 更新時序圖

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "售貨員" as sales
participant "sales-orders-manage.html" as page
participant "orders.js\nupdateOrderStatus()" as orders
participant "storage.js" as storage
database "localStorage" as ls

sales -> page : 選擇新狀態 → Update
page -> orders : updateOrderStatus(orderId, newStatus)
orders -> storage : getCurrentUser()
alt 不是 sales
  orders --> page : ❌ 沒權限
else 是 sales
  orders -> storage : getOrderById(orderId)
  orders -> orders : 檢查狀態流\nallowedNextStatuses
  alt 不允許
    orders --> page : ❌ 顯示原因
  else 允許
    orders -> orders : 設定 status / updatedAt
    orders -> orders : 設定 processingDate / shippedDate / deliveredDate
    alt newStatus === cancelled
      orders -> storage : restoreStock() × 每項
      orders -> orders : cancelledDate = now
    end
    orders -> orders : statusHistory.push({from, to, by, note})
    orders -> storage : updateOrder(order)
    storage -> ls : 覆寫 smileSunshine_orders
    orders --> page : ✅ toast
  end
end

@enduml
```

### 4.5.3 顧客取消

- 只允許 `pending` / `processing`。
- 必須是訂單擁有者。
- 會逐項 `restoreStock()`，然後設定 `cancelledDate`、寫入 `statusHistory`。

---

## 4.6 訂製訂單（Custom Order）

### 4.6.1 計價公式

```text
totalPrice =
  (basePrice + sizePrice + colorPrice + customNamePrice + specialPrice)
  × quantity
```

- `basePrice`：底款（熊 $200、兔 $180、狗 $220、貓 $210、恐龍 $250）。
- `sizePrice`：尺寸（Small +$0、Medium +$50、Large +$100）。
- `colorPrice` / `customNamePrice` / `specialPrice`：由表單 `data-price` 決定。

### 4.6.2 狀態機

```text
pending-review → approved | need-modification | rejected
need-modification → approved | rejected
approved → processing
processing → shipped → delivered
rejected → （終點）
```

### 4.6.3 審批時序圖

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "售貨員" as sales
participant "order-detail.html\n（銷售操作面板）" as page
participant "custom-order-chat.js\nCustomOrderManager" as mgr
participant "storage.js" as storage
database "localStorage" as ls

sales -> page : 按 Approve / Reject / Request Modification
page -> mgr : updateStatus(orderId, newStatus, {note, adjustedPrice, priceReason})
mgr -> storage : getCurrentUser() + getOrderById()
mgr -> mgr : 檢查 allowedTransitions
alt 不允許
  mgr --> page : ❌ 錯誤
else 允許
  mgr -> mgr : 更新 status / totalPrice（如有）
  mgr -> mgr : statusHistory.push({from,to,by,note})
  mgr -> mgr : 如 newStatus === 'rejected' → 記錄 rejectionReason
  mgr -> storage : updateOrder(order)
  storage -> ls : 儲存
  mgr --> page : ✅ toast
  page -> page : 重新渲染狀態與時間線
end

@enduml
```

### 4.6.4 訊息（Comments）

- 訊息直接掛在 `order.comments[]`，不是獨立表。
- 欄位：`id`、`userId`、`userName`、`role`、`content`、`timestamp`、`isRead`。
- 顧客與售貨員都可以新增；售貨員回覆時 `role: 'sales'`。
- 沒有即時推送；重新整理或重新開啟訂單才看到新訊息。

---

## 4.7 庫存（Inventory）

| 操作 | 函式 | 副作用 |
|---|---|---|
| 下單 | `deductStock(toyId, qty, reason)` | `toy.stock -= qty`；寫入 `stockHistory` |
| 顧客取消 | `restoreStock(toyId, qty, reason)` | `toy.stock += qty`；寫入 `stockHistory` |
| 售貨員取消 | 同上（`updateOrderStatus` 內） | 同上 |
| 手動調整 | `updateStock(toyId, newStock, reason)` | 設定絕對值；寫入 `stockHistory` |
| 停用玩具 | `inactivateToy(toyId, reason)` | `toy.status = 'inactive'` |

`stockHistory` 只保留每個玩具最近 100 筆。

---

## 4.8 報表（Reporting）

`sales-dashboard.js` 與 `sales-reports.html` 直接掃描 `smileSunshine_orders`：

| 指標 | 規則 |
|---|---|
| Total Orders | 所有訂單數量 |
| Total Revenue | **只計 `status === 'delivered'`** 的 `totalPrice \|\| total` |
| Pending Orders | `status === 'pending'` 或 `'processing'` |
| Total Toys | `smileSunshine_toys.length` |
| Top Products | 按 `order.items[].quantity` 加總 |
| 狀態分佈 | 按 status 分組計數 |
| 日期篩選 | Today / This Week / This Month（以 `createdAt` 比較） |

> 因為收入只計 delivered，demo seed 一定要有 delivered 訂單，否則儀表板會顯示 $0。

---

## 4.9 錯誤處理與限制

| 情境 | 現在的行為 | 理想做法 |
|---|---|---|
| localStorage 滿了 | `set()` 回傳 false，console error | 提示用戶清理 / 縮圖 |
| JSON 損壞 | `try/catch` 回傳預設值 | 備份與修復工具 |
| 兩個 tab 同時改資料 | 後寫覆蓋前寫 | `storage` event 同步 |
| 用戶手改 localStorage | 完全信任 | 簽章 / 伺服器驗證 |
| 密碼 | 明文 | hash + salt（但靜態網站做不到真正安全） |
| 權限 | 前端檢查 | 伺服器 session / RBAC |

這些限制不影響 demo，但文件要誠實列出。
