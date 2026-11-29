# 06 — 資料庫（localStorage 文件模型）

## 6.1 這是一個「文件資料庫」，不是關聯式資料庫

- 沒有 SQL、沒有 index、沒有 transaction、沒有外鍵約束。
- 每個 key 存一個 **JSON 文件**，讀取時整份 parse。
- 關聯靠 **id 字串** 手工維護（例：`order.userId === user.id`）。
- 「表」= localStorage key；「欄位」= JSON 屬性。

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
left to right direction

rectangle "localStorage（「資料庫」）" {
  rectangle "smileSunshine_users\nArray<User>" as users
  rectangle "smileSunshine_toys\nArray<Toy>" as toys
  rectangle "smileSunshine_orders\nArray<Order>" as orders
  rectangle "reviews\nMap<toyId, Review[]>" as reviews
  rectangle "smileSunshine_stockHistory\nMap<toyId, StockRecord[]>" as stock
  rectangle "smileSunshine_cart_<id>\nArray<CartItem>" as cart
  rectangle "smileSunshine_currentUser\nUser" as current
}

rectangle "StorageManager（唯一存取層）" as sm
sm --> users
sm --> toys
sm --> orders
sm --> reviews
sm --> stock
sm --> cart
sm --> current

note bottom of sm
  絕大部分讀寫都經這裡。
  直接呼叫 localStorage 的例外只有幾處：
  auth.js（rememberedEmail）、i18n.js（ss_lang）、
  demo-seed.js（seed 版本號、reset 時移除 orders / reviews / guest cart）。
end note
@enduml
```

---

## 6.2 ER 圖（實體關聯）

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
hide circle
skinparam linetype ortho

entity "User" as user {
  * id : string <<PK>>
  --
  name : string
  email : string <<unique>>
  password : string（明文）
  role : 'customer' | 'sales'
  phone : string
  address : string
  wishlist : string[]  （toyId）
  staffNumber : string （sales）
  createdAt : ISO string
}

entity "Toy" as toy {
  * id : string <<PK>>  （TOY001…TOY020）
  --
  name : string
  category : string
  price : number
  stock : number
  image : string
  description : string
  status : 'active' | 'inactive'
  createdAt : ISO string
}

entity "Order" as order {
  * id : string <<PK>>  （ORD / CUS + yyyymmdd + ###，或 CUSTOM + timestamp）
  --
  userId : string <<FK>>
  status : string
  type : 'normal' | 'customize'
  items : OrderItem[]
  shippingAddress : {name, phone, address}
  paymentMethod : 'credit' | 'paypal' | 'cod'
  subtotal / shipping / total : number
  comments : Comment[]
  statusHistory : StatusChange[]
  createdAt / updatedAt : ISO string
}

entity "OrderItem" as item {
  * （embedded，無獨立 key）
  --
  toyId : string <<FK>>
  toyName : string （快照）
  toyImage : string
  price : number （下單時價格快照）
  quantity : number
  subtotal : number
}

entity "Review" as review {
  * id : string <<PK>>
  --
  toyId : string <<FK>>
  userId : string <<FK>>
  userName : string
  rating : 1..5
  comment : string
  helpful / unhelpful : number
  verified : boolean
  createdAt : ISO string
}

entity "StockRecord" as stock {
  * id : string <<PK>>
  --
  toyId : string <<FK>>
  change : number （正負）
  reason : string
  oldStock / newStock : number
  operatorName : string
  createdAt : ISO string
}

user ||--o{ order : "places"
order ||--|{ item : "contains"
toy ||--o{ item : "referenced by"
user ||--o{ review : "writes"
toy ||--o{ review : "receives"
toy ||--o{ stock : "history"
user ||--o{ stock : "operates"

note bottom of order
  訂製訂單（type = customize）
  額外有：
  toyTypeName / sizeName / colorName /
  customName / specialRequest /
  basePrice / sizePrice / colorPrice /
  customNamePrice / specialPrice /
  totalPrice / rejectionReason
end note

@enduml
```

### 沒有外鍵的代價

| 風險 | 例子 | 現在怎麼處理 |
|---|---|---|
| 孤兒資料 | 玩具被刪，舊訂單仍引用它 | 訂單內存 **快照**（`toyName`、`price`），不依賴 toys |
| 價格變動 | 管理員改價，舊訂單金額不應變 | 同上，`price` 是下單時的快照 |
| 重複 email | 兩個帳號同 email | `auth.js` 註冊時檢查；seed 按 email 去重 |
| 刪除用戶 | 訂單仍指向 userId | 不提供刪除用戶功能 |

> 這是刻意的權衡：快照式設計讓歷史訂單永遠看得懂，代價是資料有少量重複。

---

## 6.3 資料字典

### User

| 欄位 | 型別 | 必填 | 說明 |
|---|---|---|---|
| `id` | string | ✅ | `USER` + 時間戳；demo 帳號是 `USER_DEMO_*` |
| `name` | string | ✅ | 顯示名稱 |
| `email` | string | ✅ | 小寫儲存；登入比對用 |
| `password` | string | ✅ | **明文**（教學 demo 的簡化） |
| `role` | `customer` \| `sales` | ✅ | 決定導航與頁面權限 |
| `phone` | string | customer | 8 位香港電話 |
| `address` | string | customer | 送貨地址 |
| `orders` | string[] | customer | 舊欄位，現時主要用 `Order.userId` 反查 |
| `wishlist` | string[] | customer | toyId 陣列 |
| `staffNumber` | string | sales | 員工編號 |
| `department` | string | sales | 部門 |
| `createdAt` | ISO string | ✅ | 建立時間 |

### Toy

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` | string | `TOY001` 格式 |
| `name` | string | 商品名 |
| `category` | string | Plush toy / Educational toy / Blocks / … |
| `price` | number | HKD |
| `stock` | number | 庫存；下單扣、取消回補 |
| `image` | string | 內建圖是 `image/toys/toy_0xx.jpg`；上傳圖則是 base64 data URL |
| `imageType` | `builtin` \| `uploaded` \| `url` | 決定 `image` 怎樣解讀；缺省＝`builtin`（`toys-data.js` `getToyImage()`） |
| `description` | string | 商品描述 |
| `status` | `active` \| `inactive` | 缺省＝active（`getActiveToys()` 把沒有 status 視為 active）；只有 `inactive` 才不在前台顯示 |

### Order（普通）

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` | string | `ORD` + `yyyymmdd` + 3 位序號（`createOrder()`）；seed 的訂製單用 `CUS` + `yyyymmdd` + 3 位序號；`customize.js` 建立時用 `CUSTOM` + `Date.now()` |
| `type` | `normal` | 普通訂單（舊資料可能冇這個欄位） |
| `userId` / `userName` / `userEmail` | string | 下單者快照 |
| `status` | 見 07 | `pending` / `processing` / `shipped` / `delivered` / `cancelled` |
| `items` | OrderItem[] | 至少 1 項 |
| `shippingAddress` | object | `{name, phone, address}` |
| `contact` | object | 舊欄位，與 shippingAddress 同值 |
| `receiverName` / `receiverPhone` | string | 只有 seed 訂單才有；`createOrder()` 只寫入 `shippingAddress`，沒有這兩個頂層欄位 |
| `paymentMethod` | `credit` \| `paypal` \| `cod` | 付款方式 |
| `subtotal` / `shipping` / `total` | number | 金額 |
| `totalAmount` / `totalPrice` | number | 與 total 同值（為兼容舊頁面） |
| `notes` | string | 顧客備註 |
| `orderDate` / `createdAt` / `updatedAt` | ISO string | 時間 |
| `processingDate` / `shippedDate` / `deliveredDate` / `cancelledDate` | ISO \| null | 時間線用 |
| `statusHistory` | StatusChange[] | 每次狀態變更一筆 |
| `comments` | Comment[] | 訂製訂單的對話 |

### OrderItem（內嵌）

| 欄位 | 型別 | 說明 |
|---|---|---|
| `toyId` | string | 指向 Toy |
| `toyName` | string | **快照**，不隨 Toy 改名而變 |
| `toyImage` | string | 快照 |
| `price` | number | 下單時單價 |
| `quantity` | number | 數量 |
| `subtotal` | number | `price × quantity` |

### StatusChange（內嵌）

| 欄位 | 型別 | 說明 |
|---|---|---|
| `fromStatus` | string \| null | 初始為 null |
| `toStatus` | string | 新狀態 |
| `timestamp` | ISO string | |
| `changedBy` | string | userId 或 `SYSTEM` |
| `changedByName` | string | 顯示名 |
| `note` | string | 原因 / 備註 |

### Comment（內嵌，訂製訂單）

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` | string | `comment_<timestamp>` |
| `userId` / `userName` | string | 發言者 |
| `role` | `customer` \| `sales` \| `system` | 決定樣式；`system` 是狀態更新時自動寫入的系統訊息 |
| `content` | string | 內容 |
| `timestamp` | ISO string | |
| `isRead` | boolean | 未讀提示用 |

### Review

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` | string | seed：`REV_DEMO_<toyId>_<n>`；使用者新增：`review-<timestamp>-<rand>` |
| `toyId` / `userId` / `userName` | string | |
| `rating` | 1–5 | 星級 |
| `comment` | string | 內容 |
| `images` | string[] | 現時為空（避免爆 5MB） |
| `helpful` / `unhelpful` | number | 投票數 |
| `verified` | boolean | 是否購買過（`hasUserPurchased`） |
| `createdAt` / `updatedAt` | ISO string | |

### StockRecord

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` | string | `STK` + 時間戳 |
| `toyId` / `toyName` | string | |
| `change` | number | 正數入貨、負數出貨 |
| `reason` | string | `Order deduction (ORD…)` / `Purchase inbound` … |
| `oldStock` / `newStock` | number | 變更前後 |
| `operatorName` | string | 操作者 |
| `createdAt` | ISO string | |

---

## 6.4 儲存格式範例

### `smileSunshine_users`

```json
[
  {
    "id": "USER_DEMO_CUSTOMER",
    "name": "Demo Customer",
    "email": "customer@demo.com",
    "password": "demo123",
    "role": "customer",
    "phone": "91234567",
    "address": "Flat A, 12 Fa Yuen Street, Mong Kok, Kowloon, Hong Kong",
    "orders": [],
    "wishlist": ["TOY001", "TOY008", "TOY019"],
    "createdAt": "2026-08-31T01:00:00.000Z"
  }
]
```

### `smileSunshine_orders`（一張普通訂單）

```json
[
  {
    "id": "ORD20261129001",
    "userId": "USER_DEMO_CUSTOMER",
    "userName": "Demo Customer",
    "status": "pending",
    "type": "normal",
    "items": [
      {
        "toyId": "TOY013",
        "toyName": "Car model",
        "toyImage": "image/toys/toy_013.jpg",
        "price": 259,
        "quantity": 1,
        "subtotal": 259
      }
    ],
    "shippingAddress": {
      "name": "Demo Customer",
      "phone": "91234567",
      "address": "Flat A, 12 Fa Yuen Street, Mong Kok, Kowloon, Hong Kong"
    },
    "paymentMethod": "cod",
    "subtotal": 259,
    "shipping": 50,
    "total": 309,
    "notes": "Call before delivery, thanks.",
    "orderDate": "2026-11-28T02:15:00.000Z",
    "createdAt": "2026-11-28T02:15:00.000Z",
    "updatedAt": "2026-11-28T02:15:00.000Z",
    "statusHistory": [
      {
        "fromStatus": null,
        "toStatus": "pending",
        "timestamp": "2026-11-28T02:15:00.000Z",
        "changedBy": "USER_DEMO_CUSTOMER",
        "changedByName": "Demo Customer",
        "note": "Order placed by customer."
      }
    ],
    "comments": []
  }
]
```

### `reviews`

```json
{
  "TOY001": [
    {
      "id": "REV_DEMO_TOY001_1",
      "userId": "USER_DEMO_CUSTOMER",
      "userName": "Demo Customer",
      "toyId": "TOY001",
      "rating": 5,
      "comment": "Very soft and well made. My daughter takes it everywhere.",
      "images": [],
      "helpful": 3,
      "unhelpful": 0,
      "createdAt": "2026-11-19T12:10:00.000Z",
      "updatedAt": "2026-11-19T12:10:00.000Z",
      "verified": true
    }
  ]
}
```

### `smileSunshine_stockHistory`

```json
{
  "TOY001": [
    {
      "id": "STK1764378000000",
      "toyId": "TOY001",
      "toyName": "Teddy bear",
      "change": -1,
      "reason": "Order deduction (ORD20261129001)",
      "oldStock": 50,
      "newStock": 49,
      "operator": "USER_DEMO_CUSTOMER",
      "operatorName": "Demo Customer",
      "createdAt": "2026-11-29T02:15:00.000Z"
    }
  ]
}
```

---

## 6.5 完整性規則（由程式維護，不是資料庫）

| 規則 | 在哪裡檢查 | 違反時 |
|---|---|---|
| email 唯一 | `auth.js` 註冊 | 顯示錯誤，不建立 |
| 下單前庫存足夠 | `orders.js validateCart()` | 列出缺貨項目，拒絕下單 |
| 訂單只能按狀態機轉 | `orders.js updateOrderStatus()` | toast 拒絕 |
| 只有擁有者可看／取消訂單 | `order-detail.html`、`cancelOrder()` | 提示無權限 |
| 同一玩具只能評價一次 | `review.js addReview()` | 拒絕 |
| 庫存不可為負 | `deductStock()` | 回傳 `success:false` |
| 訂單 id 唯一 | `generateOrderId()` 以當日數量遞增 | 理論上會撞（見下） |

### 已知弱點

```text
generateOrderId() = "ORD" + yyyymmdd + (當日訂單數 + 1)
```

- 如果同一天**刪過**訂單，數量會回退 → 可能產生重複 id。
- 兩個分頁同時下單 → 也會撞。
- demo 不會遇到（沒有刪單功能、單人操作），但文件要講清楚。

---

## 6.6 「遷移」與版本

沒有 schema migration 機制。實際做法是：

| 情況 | 做法 |
|---|---|
| 新增欄位 | 在程式裡用預設值（`order.totalPrice \|\| order.total`）向前兼容 |
| 改 demo 資料 | bump `DEMO_SEED_VERSION`，種子會補寫 |
| 改結構（破壞性） | 使用者按「Reset demo data」，或清 localStorage |
| 舊訂單 | 保留；缺失欄位由顯示層 fallback |

這就是文件資料庫的現實：**讀取時容忍缺欄位**，而不是啟動時統一遷移。
