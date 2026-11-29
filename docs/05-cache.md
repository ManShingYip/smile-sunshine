# 05 — 快取（Cache）

## 5.1 這個專案所謂的「快取」

傳統網站有三層快取：瀏覽器 HTTP cache → CDN → 伺服器記憶體／Redis。
這裡沒有伺服器，所以「快取」由三樣東西組成：

| 層 | 是什麼 | 有效期 | 誰控制 |
|---|---|---|---|
| **Vercel CDN** | 靜態檔（HTML / JS / CSS / 圖片） | 檔名固定（無 build、無 hash）；內容隨部署更新 | Vercel |
| **瀏覽器 HTTP cache** | 同上，存在使用者電腦 | 由 response header 決定 | 瀏覽器 |
| **localStorage** | 業務資料（用戶、訂單、購物車…） | 永久，除非程式或使用者清除 | `StorageManager` |

> 這個專案**沒有** Service Worker、沒有 IndexedDB、沒有 memory cache 層。
> 每次開頁面都由 localStorage 重新讀取，所以「快取新鮮度」問題只出現在
> **同一份資料被多個分頁同時修改** 的時候。

---

## 5.2 三層快取與資料流

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
top to bottom direction

actor "使用者" as user

node "Vercel CDN（edge）" as cdn {
  artifact "HTML / JS / CSS / image" as assets
}

node "瀏覽器" as browser {
  node "HTTP cache" as httpcache
  node "JavaScript heap\n（每個 page load 重新建立）" as heap
  database "localStorage\n（業務資料，永久）" as ls
  database "sessionStorage\n（本專案未使用）" as ss
}

user --> cdn : 第一次請求
cdn --> httpcache : 回 200 + 檔案
httpcache --> heap : 之後直接命中（不再問 CDN）
heap --> ls : StorageManager.getXxx()
ls --> heap : JSON.parse
heap --> user : 渲染 DOM
ss ..> heap : 未使用

note right of ls
  唯一會被「寫入」的一層。
  寫入 = JSON.stringify + setItem。
end note

note bottom of cdn
  沒有 build step，檔名不會變（js/auth.js 永遠是 js/auth.js）。
  重新部署只換內容，瀏覽器靠 HTTP cache / ETag 重新驗證。
  但 localStorage 的資料不會跟著變，
  要 DEMO_SEED_VERSION 才處理。
end note

@enduml
```

### 讀圖重點

- **靜態檔的快取** 由 Vercel 與瀏覽器處理，程式不用管。
- **資料的快取** 只有 localStorage 一層，而且是「寫入即持久」。
- 所以真正的問題不是「快取過期」，而是「**資料版本不一致**」與「**多分頁競爭**」。

---

## 5.3 localStorage Key 一覽

| Key | 內容 | 寫入者 | 失效方式 |
|---|---|---|---|
| `smileSunshine_users` | 所有帳號（含明文密碼） | `auth.js`、`demo-seed.js` | Reset demo data / 手動清除 |
| `smileSunshine_currentUser` | 目前登入者（完整 user 物件） | `auth.js`、`demo-seed.js` | Logout |
| `smileSunshine_toys` | 20 個玩具（含庫存） | `toys-data.js`、`orders.js`、`sales-*` | 從不自動失效 |
| `smileSunshine_cart_<userId>` | 該用戶購物車 | `cart.js` | 下單後 `clearCart()` |
| `smileSunshine_cart_guest` | 訪客購物車 | `cart.js` | 登入時合併、種子時清除 |
| `smileSunshine_orders` | 所有訂單（含訂製） | `orders.js`、`custom-order-chat.js` | 從不自動失效 |
| `smileSunshine_stockHistory` | 每個玩具最近 100 筆庫存變動 | `storage.js` | 超過 100 筆自動截斷 |
| `reviews` | 評價，以 toyId 分組的物件 | `review.js` | Reset demo data |
| `smileSunshine_demoSeedVersion` | 種子資料版本號 | `demo-seed.js` | 版本 bump 時覆寫 |
| `rememberedEmail` | 「記住我」的 email | `auth.js` | 取消勾選時移除 |
| `ss_lang` | 介面語言（`en` / `zh-HK`） | `i18n.js` | 使用者切換語言時覆寫 |

> 沒有 `smileSunshine_` 前綴的 key 有三個：`reviews`（歷史遺留）、`rememberedEmail`、`ss_lang`。
> 文件與程式都以實際 key 名為準。

---

## 5.4 種子資料的版本機制（Cache Invalidation）

這是最接近「快取失效」的設計：`demo-seed.js` 用一個版本號決定要不要重寫展示資料。

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

start
:頁面載入;
:demo-seed.js 執行;
:讀 smileSunshine_demoSeedVersion;

if (等於 DEMO_SEED_VERSION?) then (是)
  :不做任何事;
  note right
    idempotent：
    每次 page load 都會跑，
    但只有版本不同才寫入。
  end note
  stop
else (否／不存在)
  :合併 demo 用戶（按 email 去重）;
  :建立 16 張訂單\n（只加未存在的 id）;
  :建立 10 個商品評價;
  :清空訪客購物車;
  :寫入新版本號;
  stop
endif
@enduml
```

### 為什麼用版本號而不用時間

| 方案 | 問題 |
|---|---|
| 每次載入都重寫 | 會覆蓋使用者註冊的帳號、剛下的訂單 |
| 用 TTL（例如 24 小時） | 展示中途資料會突然重設，很尷尬 |
| **版本號**（採用） | 只有你改資料並 bump 版本時才重設；reviewer 體驗穩定 |

改 demo 資料的流程：

1. 改 `DEMO_ORDER_PLANS` / `DEMO_REVIEWS` 等。
2. 把 `DEMO_SEED_VERSION` 由 `demo-2026-11-29.1` 改成 `.2`。
3. 重新部署。已開啟過的瀏覽器下次載入就會補上新資料（舊訂單不會被刪）。

---

## 5.5 訪客購物車合併（Cache Merge）

訪客未登入時，購物車寫在 `smileSunshine_cart_guest`；登入後合併到個人購物車，
避免「加了車，一登入就消失」。

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "訪客" as guest
participant "cart.js" as cart
participant "auth.js" as auth
participant "StorageManager\nmergeGuestCart()" as merge
database "localStorage" as ls

guest -> cart : Add to Cart
cart -> ls : 寫 smileSunshine_cart_guest
note right: 未登入時 currentUser = null\n所以 key 用 guest 後綴

guest -> auth : 登入
auth -> ls : 寫 smileSunshine_currentUser
auth -> merge : mergeGuestCart(user.id)
merge -> ls : 讀 cart_guest
alt guest cart 為空
  merge -> ls : removeItem(cart_guest)
else 有東西
  merge -> ls : 讀 cart_<userId>
  merge -> merge : 同 toyId 合併數量\n（existing.quantity += item.quantity）
  merge -> ls : 寫回 cart_<userId>
  merge -> ls : removeItem(cart_guest)
end
merge --> auth : true / false
auth --> guest : 跳轉首頁（購物車已保留）

@enduml
```

### 邊界情況

- 同一件玩具在兩邊都有 → 數量相加（不是覆蓋）。
- 合併後訪客 key 會被刪除，避免下次登入重複加一次。
- `demo-seed.js` 在種子時會清空 `cart_guest`，確保 reviewer 一開始看到空車。

---

## 5.6 讀寫策略：Write-through

`StorageManager` 沒有記憶體快取，所有寫入即同步落地：

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
left to right direction

rectangle "CartManager" as cart
rectangle "StorageManager" as sm
database "localStorage" as ls

cart -> sm : setCart(items)
sm -> sm : JSON.stringify(items)
sm -> ls : setItem(cart_<id>, json)
ls --> sm : （同步完成）
sm --> cart : true
cart -> cart : updateCartBadge()

note bottom of sm
  write-through：
  沒有 dirty flag、沒有背景 flush、
  沒有 write-behind queue。
  好處是簡單；壞處是每次都序列化整個陣列。
end note
@enduml
```

### 成本

- 每次 `setCart` 都把整個購物車陣列序列化（最多幾十項，可忽略）。
- 每次 `setAllOrders` 都把**所有訂單**序列化（demo 有 16 張，仍然可忽略；真實電商不可這樣做）。

---

## 5.7 重設（Invalidation 的人工版）

登入頁的「Reset demo data」是唯一的完整失效機制：

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

actor "使用者" as user
participant "login.html" as page
participant "demo-seed.js\nresetDemoData()" as reset
database "localStorage" as ls

user -> page : 按 Reset demo data
page -> user : confirm 對話框
user --> page : OK
page -> reset : reset()
reset -> ls : remove demoSeedVersion
reset -> ls : remove smileSunshine_orders
reset -> ls : remove reviews
reset -> ls : 過濾掉 USER_DEMO_* 用戶
reset -> ls : removeCurrentUser
reset -> reset : seedDemoData({force:true})
reset -> ls : 重新寫入全部展示資料
reset --> page : 完成
page -> page : location.reload()
@enduml
```

> 帳號只會清 `USER_DEMO_*`，自行註冊的帳號會保留；但**所有訂單都會被刪除**——
> `resetDemoData()` 直接 `removeItem('smileSunshine_orders')`（`js/demo-seed.js:609`），
> 自註冊帳號的訂單也一併消失；評價同樣整個 key 清掉（`:610`）。

---

## 5.8 容量與配額

| 項目 | 數值 |
|---|---|
| 瀏覽器 localStorage 上限 | 約 5 MB（各瀏覽器略有差異） |
| 本專案目前用量 | 約 60–120 KB（**估算值**；只計內建圖片路徑，未計上傳的 base64，上傳後會大很多） |
| 圖片 | 內建圖只存路徑；管理員上傳的圖以 base64 存進 `toy.image`（`imageType: 'uploaded'`） |
| 訂單項目圖片 | 快照 `item.toyImage`；若該玩具是上傳圖，快照的就是 base64 |

`StorageManager.getStorageInfo()` 會回傳每個 key 的 KB 數與估算剩餘：

```js
StorageManager.getStorageInfo();
// { smileSunshine_orders: "48.21 KB", ..., Total: "96.33 KB", "Remaining space (estimated)": "5023.67 KB" }
```

### 什麼會撐爆 5 MB

- 管理員上傳圖片：`sales-toys-manage.html` 接受 5 MB 以下的檔案，轉成 base64 後約 6.7 MB，**一張就足以超過配額**。
- 訂單快照 base64 圖：`createOrder()` 把 `toy.image` 整段複製到 `item.toyImage`，同一張圖會隨每張訂單重複儲存。
- 把圖片以 base64 存入評價（`review.images` 目前是空陣列，若真的存 base64 會立刻爆）。
- 長期不清的 `stockHistory`（已限制每個玩具 100 筆）。
- 訂單數量無限增長（沒有歸檔機制）。

> 上面「約 60–120 KB」只在全部用內建圖片路徑時成立；一旦用了上傳圖，
> 容量會以 MB 計，`set()` 很快便回傳 `false`。

---

## 5.9 多分頁競爭（已知限制）

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
participant "分頁 A" as a
participant "分頁 B" as b
database "localStorage" as ls

a -> ls : 讀 orders（16 張）
b -> ls : 讀 orders（16 張）
a -> ls : 寫 orders（17 張）
b -> ls : 寫 orders（17 張，但 based on 舊資料）
note over ls
  Last write wins：
  A 的新增可能被 B 覆蓋。
end note
@enduml
```

- 專案**沒有**監聽 `window.addEventListener('storage', ...)`。
- 單人 demo 不會遇到；兩個分頁同時操作同一帳號才會。
- 解法（未實作）：監聽 `storage` 事件 → 重新載入當前頁資料。

---

## 5.10 不應快取的東西

| 資料 | 現況 | 建議 |
|---|---|---|
| 密碼 | 明文存 `smileSunshine_users` | 真實系統必須 hash + salt；靜態 demo 做不到真正安全 |
| 付款資料 | 只存 `paymentMethod` 字串（`credit` / `paypal` / `cod`） | 不要存卡號 |
| 個人資料 | 姓名、電話、地址明文 | demo 用假資料；文件已標明 |

> 這三項是 **demo 的刻意簡化**，不是「快取設計」。作品集展示時應主動說明。
