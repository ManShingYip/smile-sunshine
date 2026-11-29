# 07 — 訂單生命週期（Order Lifecycle）

本專案有 **兩條完全不同的生命週期**：

| 類型 | 起點 | 誰推進 | 狀態數 |
|---|---|---|---|
| **普通訂單**（買現貨） | 結帳 | 售貨員更新狀態、顧客可取消 | 5 |
| **訂製訂單**（個人化毛公仔） | 訂製表單 | 售貨員審批 → 生產 → 出貨 | 7 |

兩者在資料上是同一個 `smileSunshine_orders` 陣列，用 `type` 區分，
但狀態機、庫存行為、UI 都不同。

---

## 7.1 普通訂單狀態機

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

[*] --> pending : 顧客結帳\ncreateOrder()
pending --> processing : 售貨員確認收款
pending --> cancelled : 顧客或售貨員取消
processing --> shipped : 交貨運送
processing --> cancelled : 顧客或售貨員取消
shipped --> delivered : 顧客簽收
shipped --> [*]
delivered --> [*]
cancelled --> [*]

note right of pending
  扣庫存已在 createOrder() 完成，
  所以「取消」一定要回補。
end note

note right of shipped
  已出貨不可取消（狀態機拒絕），
  只能等 delivered。
end note

note bottom of cancelled
  cancelOrder() 會：
  1. restoreStock() 逐項回補
  2. 寫 cancelledDate
  3. statusHistory.push()
end note

@enduml
```

### 轉換表

| From | To | 誰可以做 | 守門條件 | 副作用 |
|---|---|---|---|---|
| — | `pending` | 顧客 | 已登入、購物車非空、庫存足夠 | 扣庫存、清空購物車、寫 statusHistory |
| `pending` | `processing` | 售貨員 | 角色 = sales | `processingDate` |
| `pending` | `cancelled` | 顧客（擁有者）或售貨員 | — | 回補庫存、`cancelledDate` |
| `processing` | `shipped` | 售貨員 | — | `shippedDate` |
| `processing` | `cancelled` | 顧客（擁有者）或售貨員 | — | 回補庫存、`cancelledDate` |
| `shipped` | `delivered` | 售貨員 | — | `deliveredDate`、計入收入 |
| `delivered` | — | — | 終點 | — |
| `cancelled` | — | — | 終點 | — |

> 售貨員的 `updateOrderStatus()` 只准 `pending→processing`、`processing→shipped`、
> `shipped→delivered`，以及 `pending|processing→cancelled`。其他一律拒絕並顯示原因。

---

## 7.2 建立訂單（含庫存扣減）

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

start
:顧客按 Place Order;
:檢查登入 / 收件人 / 電話 / 地址 / 付款方式;
if (欄位不齊?) then (是)
  :顯示 ⚠️ 錯誤;
  stop
endif
:getCartDetails();
if (購物車空?) then (是)
  :「Cart is empty」;
  stop
endif
:validateCart() 逐項檢查 stock;
if (有任何一項不足?) then (是)
  :alert 列出缺貨項目;
  stop
endif
:generateOrderId()\nORD + yyyymmdd + 序號;
:status = pending, type = 'normal';
:逐項 deductStock(qty)\n每項即寫 stockHistory（-qty）;
if (任何扣庫存失敗?) then (是)
  :alert「Failed to deduct stock」;
  note right: 已扣的項目不會自動回滾\n（已知限制）
  stop
endif
:addOrder(order);
:clearCart();
:跳 order-success.html?orderId=…;
stop
@enduml
```

### 注意：扣庫存不是 transaction

`deductStock()` 逐項執行，每項回傳 `{ success, message, newStock }`（`js/storage.js:296-330`）；
`createOrder()` 收集失敗項目，任何一項失敗就 `return null`（`js/orders.js:214-219`），
但**前面已扣的項目不會回補**。
demo 中因為下單前已 `validateCart()` 檢查過，實際上很難觸發；
真實系統必須用交易或補償邏輯。

---

## 7.3 取消訂單（顧客）

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "顧客" as user
participant "orders.html" as page
participant "orders.js\ncancelOrder()" as cancel
participant "storage.js" as sm
database "localStorage" as ls

user -> page : 按 Cancel Order（pending / processing 才有）
page -> user : confirm「Cancel this order?」
user --> page : 確定
page -> cancel : cancelOrder(orderId)
cancel -> sm : getOrderById()
alt 訂單不存在
  cancel --> page : ❌ Order does not exist
else 不是自己的訂單
  cancel --> page : ❌ 沒有權限
else 狀態不是 pending / processing
  cancel --> page : ❌ This order cannot be cancelled
else 可以取消
  loop 每個 item（非訂製）
    cancel -> sm : restoreStock(toyId, qty, reason)
    sm -> ls : stock += qty
    sm -> ls : stockHistory.push(+qty)
  end
  cancel -> cancel : status = cancelled\ncancelledDate = now
  cancel -> cancel : statusHistory.push(pending→cancelled)
  cancel -> sm : updateOrder(order)
  cancel --> page : ✅ Order has been cancelled
  page -> page : 重新渲染列表
end
@enduml
```

### 按鈕從哪裡來

`orders.html` 自己渲染訂單卡（不是 `orders.js` 的 `renderOrdersList()`），
Cancel Order 的顯示條件寫在模板裡（`orders.html:724-728`）：

```js
order.type !== 'customize' && (order.status === 'pending' || order.status === 'processing')
```

所以**訂製訂單永遠不會有取消按鈕**；`cancelOrder()` 本身也要求 status 是
`pending` 或 `processing`（`js/orders.js:458`），兩層都把關。
按鈕每次重新渲染都會重建，所以 handler 用 delegation 綁在 `document` 上
（`orders.html:519-528`），確認字句只有一句 `Cancel this order?`。

### 為什麼取消一定要回補

庫存在**下單時**就扣了（不是出貨時才扣）。若不回補，取消一次就永久少一件庫存。

> 守門條件用 `order.type !== 'customize'` 而非 `=== 'normal'`：
> 舊訂單與種子資料可能沒有 `type` 欄位，用嚴格相等會導致「取消但不回補」的靜默 bug。

---

## 7.4 訂製訂單狀態機

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

state "pending-review" as PendingReview
state "need-modification" as NeedModification
state "approved" as Approved
state "rejected" as Rejected
state "processing" as Processing
state "shipped" as Shipped
state "delivered" as Delivered

[*] --> PendingReview : 顧客提交訂製\nCUSTOM + timestamp（表單）\nCUSyyyymmdd###（種子）
PendingReview --> Approved : 售貨員批准\n（可填備註）
PendingReview --> NeedModification : 要求修改
PendingReview --> Rejected : 拒絕（必填原因）
NeedModification --> Approved : 售貨員批准（顧客只能留言）
NeedModification --> Rejected : 仍然不可行
Approved --> Processing : 開始生產
Processing --> Shipped : 出貨
Shipped --> Delivered : 送達
Rejected --> [*]
Delivered --> [*]

note right of PendingReview
  這一階段沒有任何庫存動作：
  訂製用的是底款 + 材料，
  不對應 catalogue 的 toyId。
end note

note bottom of Rejected
  rejectionReason 會顯示在
  顧客的訂單詳情頁。
end note

@enduml
```

### 轉換表

| From | To | 誰 | 備註 |
|---|---|---|---|
| — | `pending-review` | 顧客 | 表單提交時**不**寫 `statusHistory`（只有種子資料有） |
| `pending-review` | `approved` | 售貨員 | 記錄原因；不改價 |
| `pending-review` | `need-modification` | 售貨員 | 需填修改建議 |
| `pending-review` | `rejected` | 售貨員 | 必填 `rejectionReason` |
| `need-modification` | `approved` | 售貨員 | 改價在 Request Modification 時一併輸入 |
| `need-modification` | `rejected` | 售貨員 | |
| `approved` | `processing` | 售貨員 | 開始生產 |
| `processing` | `shipped` | 售貨員 | |
| `shipped` | `delivered` | 售貨員 | |
| `rejected` / `delivered` | — | — | 終點 |

> 訂製訂單**沒有** `cancelled` 狀態。顧客不能自行取消，只能透過訊息與售貨員協商。
>
> 完整狀態共 **7 個**（`js/custom-order-chat.js:143`）：`pending-review`、`need-modification`、
> `approved`、`rejected`、`processing`、`shipped`、`delivered`。`js/orders.js:18-20` 的
> `ORDER_STATUS` 只列了 `pending-review` / `approved` / `rejected` 三個，其餘靠字串比對。
>
> 售貨員在 Order Management 改狀態走 `updateOrderStatus()` 的另一張表（`js/orders.js:359-369`）。
> `approved → processing` 已接通（舊版這條規則被行尾註解吞掉，批准後卡死）；
> `approved` 只准去 `processing`——狀態選單雖然仍列出 `shipped` / `delivered`，
> 但 `updateOrderStatus()` 會拒絕。

---

## 7.5 審批與改價

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

start
:售貨員打開訂製訂單;
:看設計、特別要求、報價;
if (可行?) then (可行)
  :按 Approve（只填備註）;
  :status = approved;
  :寫 statusHistory（含 note）;
  :顧客在訂單詳情看到新狀態;
else (不可行)
  if (可以改?) then (是)
    :Request Modification\n（可一併輸入新價格 + 原因）;
    :status = need-modification;
    :（如有）更新 totalPrice;
  else (否)
    :Reject + 必填原因;
    :status = rejected;
  endif
endif
stop
@enduml
```

### 價格調整的計算基礎

```text
totalPrice =
  (basePrice + sizePrice + colorPrice + customNamePrice + specialPrice)
  × quantity
```

- `basePrice`：底款（熊 200 / 兔 180 / 狗 220 / 貓 210 / 恐龍 250）。
- 底款與尺寸由 `<select>` 的 `data-price` 決定（`pages-customer/customer-customize.html:140-143`、`168-170`）；
  刻名 $50、顏色 $30、特別要求 $100 則寫死在 `js/customize.js:277-279`。
- 售貨員改價只寫 `totalPrice`（`js/custom-order-chat.js:216`），`total` / `totalAmount` 不會同步；
  舊頁面讀不同欄位，所以三個值可能不一致。

---

## 7.6 庫存耦合對照

| 動作 | 對庫存的影響 | 寫 stockHistory |
|---|---|---|
| 普通訂單建立 | `stock -= qty` | ✅ `Order deduction (ORD…)` |
| 顧客取消（pending/processing） | `stock += qty` | ✅ `Order cancelled (ORD…)` |
| 售貨員取消 | `stock += qty` | ✅ `Order cancelled by sales (ORD…)` |
| 售貨員手動調整 | 設為指定值 | ✅ 原因由表單提供 |
| 訂製訂單（任何狀態） | **不影響** | ❌ |
| 出貨 / 送達 | 不影響（已在建立時扣） | ❌ |

### 為什麼出貨不再扣

「下單即扣」保證不會超賣；「出貨才扣」則可能賣出已無庫存的商品。
代價是：未付款的 pending 訂單會短暫佔住庫存（demo 可接受）。

---

## 7.7 時間線的來源

`order-detail.html` 的追蹤時間線**不是**由 statusHistory 畫的，而是讀四個時間欄位：

```js
const trackingSteps = [
  { status: 'pending',    title: 'Order Submitted',  time: order.orderDate || order.createdAt },
  { status: 'processing', title: 'Order Processing', time: order.processingDate },
  { status: 'shipped',    title: 'Order Shipped',    time: order.shippedDate },
  { status: 'delivered',  title: 'Order Delivered',  time: order.deliveredDate }
];
```

所以每次狀態更新都必須同步寫對應的 `*Date`，否則時間線會空白。
`statusHistory` 則用於「狀態歷史」區塊（誰、幾時、為什麼）。

---

## 7.8 邊界情況與已知缺口

| 情況 | 現在的行為 | 影響 | 建議 |
|---|---|---|---|
| 已出貨想取消 | 狀態機拒絕 | 合理（物流已走） | 真實系統需退貨流程 |
| 兩個分頁同時下單 | 可能產生重複 orderId | demo 罕見 | 用 uuid 或後端序號 |
| 扣庫存中途失敗 | 已扣的不回滾 | 極少觸發 | 加補償邏輯 |
| 訂製訂單無庫存概念 | 超賣底款材料 | 展示無感 | 為底款建庫存 |
| 舊訂單沒有 `type` | 取消時以 `!== 'customize'` 判斷 | 已修正 | — |
| 訂單 `items` 為空 | 詳情頁「View details」隱藏 | 安全 | — |
| 顧客改地址 | 訂單建立後不可改 | 合理 | 真實系統要「修改訂單」 |

---

## 7.9 一頁總結

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
left to right direction

rectangle "普通訂單" as normal {
  (pending) --> (processing) : 收款
  (pending) --> (cancelled) : 取消 + 回補
  (processing) --> (shipped) : 出貨
  (processing) --> (cancelled) : 取消 + 回補
  (shipped) --> (delivered) : 簽收
}

rectangle "訂製訂單" as custom {
  (pending-review) --> (approved) : 批准
  (pending-review) --> (need-modification) : 要求修改
  (pending-review) --> (rejected) : 拒絕
  (need-modification) --> (approved)
  (approved) --> (processing) : 生產
  (processing) --> (shipped) : 出貨
  (shipped) --> (delivered) : 送達
}

note bottom of normal
  庫存：建立時扣、取消時回補
end note
note bottom of custom
  庫存：完全不涉及
end note

@enduml
```
