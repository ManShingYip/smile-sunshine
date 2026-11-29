# 02 — Use Case（角色與功能）

## 2.1 角色

| 角色 | 說明 | 登入方式 |
|---|---|---|
| **Guest 訪客** | 未登入的人；可以瀏覽、搜尋、看評價、把玩具加入訪客購物車 | 不需要 |
| **Customer 顧客** | 已註冊或使用 demo 帳號的買家；可下單、追蹤、評價、訂製 | `customer@demo.com` / `demo123` |
| **Sales 售貨員** | 店舖後台人員；管理玩具、庫存、訂單、訂製審批、報表 | `sales@demo.com` / `demo123` |

> 另外有一個 **System** 參與者，負責自動種子資料（demo seed）與首次資料初始化，不是真人操作。

---

## 2.2 Use Case 圖（總覽）

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
left to right direction
skinparam packageStyle rectangle

actor "訪客\nGuest" as G
actor "顧客\nCustomer" as C
actor "售貨員\nSales" as S
actor "系統\nSystem" as SYS

rectangle "Smile & Sunshine 玩具店" {

  ' ---- Guest / public ----
  usecase "瀏覽玩具目錄\n(search / filter / sort)" as UC01
  usecase "查看玩具詳情與評價" as UC02
  usecase "加入訪客購物車" as UC03
  usecase "查看購物車" as UC04
  usecase "註冊帳號" as UC05
  usecase "登入 / 登出" as UC06
  usecase "一 click Demo 登入" as UC07

  ' ---- Customer ----
  usecase "管理願望清單" as UC10
  usecase "結帳並建立訂單" as UC11
  usecase "查看我的訂單\n(按狀態篩選)" as UC12
  usecase "查看訂單詳情與物流時間線" as UC13
  usecase "取消待處理訂單" as UC14
  usecase "撰寫商品評價" as UC15
  usecase "訂製個人化毛公仔" as UC16
  usecase "與售貨員對話\n(訂製訂單)" as UC17

  ' ---- Sales ----
  usecase "查看銷售儀表板" as UC20
  usecase "新增 / 編輯 / 刪除玩具" as UC21
  usecase "調整庫存與查看庫存歷史" as UC22
  usecase "管理所有訂單\n(搜尋 / 篩選 / 更新狀態)" as UC23
  usecase "審批訂製訂單\n(批准 / 拒絕 / 要求修改)" as UC24
  usecase "調整訂製訂單價格" as UC25
  usecase "查看銷售報表" as UC26

  ' ---- System ----
  usecase "種子展示資料\n(demo seed)" as UC30
  usecase "重設 Demo 資料" as UC31
}

' Guest
G --> UC01
G --> UC02
G --> UC03
G --> UC04
G --> UC05
G --> UC06
G --> UC07

' Customer (inherits guest browsing)
C --> UC01
C --> UC02
C --> UC04
C --> UC06
C --> UC10
C --> UC11
C --> UC12
C --> UC13
C --> UC14
C --> UC15
C --> UC16
C --> UC17

' Sales
S --> UC06
S --> UC20
S --> UC21
S --> UC22
S --> UC23
S --> UC24
S --> UC25
S --> UC26

' System
SYS --> UC30
SYS --> UC31
G --> UC31

' Relationships
UC11 ..> UC04 : <<include>>
UC11 ..> UC03 : <<include>>\n(訪客先加車)
UC12 ..> UC13 : <<extend>>
UC14 ..> UC13 : <<extend>>
UC15 ..> UC02 : <<extend>>
UC16 ..> UC17 : <<include>>
UC24 ..> UC25 : <<extend>>
UC24 ..> UC17 : <<include>>
UC07 ..> UC30 : <<include>>

@enduml
```

### 圖例

- 實線箭頭：角色可以啟動該 use case。
- `<<include>>`：一定會用到（例如結帳一定要有購物車）。
- `<<extend>>`：可選延伸（例如在詳情頁順便寫評價）。

---

## 2.3 Use Case 清單

### A. 訪客（Guest）

| ID | Use case | 前置條件 | 主流程 | 成功結果 |
|---|---|---|---|---|
| UC01 | 瀏覽玩具目錄 | 無 | 開 `toys.html` → 以關鍵字搜尋 / 選分類 / 排序 | 顯示符合的玩具卡片 |
| UC02 | 查看玩具詳情與評價 | 無 | 由目錄點入 `toy-detail.html?id=TOYxxx` | 顯示圖片、價格、庫存、評價、相關商品 |
| UC03 | 加入訪客購物車 | 無 | 在詳情頁選數量 → Add to Cart | 寫入 `smileSunshine_cart_guest`；badge 更新 |
| UC04 | 查看購物車 | 無 | 開 `cart.html` | 顯示項目、數量、小計、運費 |
| UC05 | 註冊帳號 | 無 | 填姓名 / email / 密碼 / 電話 / 地址 → 提交 | 建立 customer 帳號並自動登入 |
| UC06 | 登入 / 登出 | 已有帳號 | 輸入 email + 密碼 → Login；或按 Logout | 設定 / 清除 `smileSunshine_currentUser` |
| UC07 | 一 click Demo 登入 | 無 | 登入頁按「Demo Customer」或「Demo Sales」 | 直接以 demo 帳號登入並跳轉 |

> 訪客購物車是「真」的：早期版本只回傳成功但沒有寫入，現已修正，登入時會自動合併到顧客購物車。

---

### B. 顧客（Customer）

| ID | Use case | 前置條件 | 主流程 | 成功結果 |
|---|---|---|---|---|
| UC10 | 管理願望清單 | 已登入 | 在玩具卡 / 詳情頁按 ❤️；到 `wishlist.html` 查看或移除 | `user.wishlist[]` 更新 |
| UC11 | 結帳並建立訂單 | 已登入、購物車非空、庫存足夠 | 開 `checkout.html` → 填收件人 / 電話 / 地址 / 付款方式 → Place Order | 建立 `ORDyyyymmdd###` 訂單、扣庫存、清空購物車、跳 `order-success.html` |
| UC12 | 查看我的訂單 | 已登入 | 開 `orders.html`；用 tabs 篩選 All / Pending / … / Cancelled | 列出該用戶所有訂單 |
| UC13 | 查看訂單詳情 | 已登入、訂單屬於自己 | 按 View Details → `order-detail.html?id=...` | 顯示收件資料、項目、金額、狀態時間線、訊息 |
| UC14 | 取消待處理訂單 | 訂單狀態為 `pending` 或 `processing` | 在訂單卡按 Cancel Order → 確認 | 狀態轉 `cancelled`、庫存回滾 |
| UC15 | 撰寫商品評價 | 已登入、未曾評價同一玩具 | 在詳情頁填星級 + 評論 → 提交 | 寫入 `reviews[toyId]`；購買過的顯示 Verified |
| UC16 | 訂製個人化毛公仔 | 已登入 | 開 `pages-customer/customer-customize.html` → 選底款 / 尺寸 / 顏色 / 刻字 / 特別要求 → 提交 | 建立 `CUSTOM` + `Date.now()` 訂單（demo seed 的訂單則用 `CUSyyyymmdd###`），狀態 `pending-review` |
| UC17 | 與售貨員對話（訂製） | 已登入、訂單屬於自己 | 在訂單詳情頁的訊息區輸入內容 → Send | 訊息加入 `order.comments[]` |

---

### C. 售貨員（Sales）

| ID | Use case | 前置條件 | 主流程 | 成功結果 |
|---|---|---|---|---|
| UC20 | 查看銷售儀表板 | 已登入為 sales | 開 `sales-dashboard.html` | 顯示總訂單、總收入（只計 delivered）、待處理數、玩具數、最近 5 張訂單 |
| UC21 | 新增 / 編輯 / 刪除玩具 | sales | 開 `sales-toys-manage.html` → Add / Edit / Delete / Activate | `smileSunshine_toys` 更新 |
| UC22 | 調整庫存與查看歷史 | sales | 開 `sales-stock-manage.html` → Adjust Stock（+/- 數量 + 原因） | 庫存更新、寫入 `smileSunshine_stockHistory` |
| UC23 | 管理所有訂單 | sales | 開 `sales-orders-manage.html` → 搜尋 / 篩選 → 開啟訂單 → Update Status | 訂單狀態按狀態機更新 |
| UC24 | 審批訂製訂單 | sales | 在訂製訂單按 Approve / Reject / Request Modification | 狀態轉 `approved` / `rejected` / `need-modification` |
| UC25 | 調整訂製訂單價格 | sales | 在審批對話框輸入新價格與原因 | `totalPrice` 更新並記錄在狀態歷史 |
| UC26 | 查看銷售報表 | sales | 開 `sales-reports.html` → Today / This Week / This Month | 顯示訂單數、收入、平均單價、顧客數、狀態分佈、Top 5 產品 |

---

### D. 系統（System）

| ID | Use case | 觸發 | 行為 |
|---|---|---|---|
| UC30 | 種子展示資料 | 首次載入或版本更新 | 建立 5 個 demo 用戶、16 張不同狀態訂單、10 個商品評價、3 張訂製訂單 |
| UC31 | 重設 Demo 資料 | 登入頁按「Reset demo data」 | 清除 demo 訂單 / 評價 / demo 用戶，重新種子，登出 |

---

## 2.4 主要 Use Case 流程圖

### UC11 — 結帳並建立訂單

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

|顧客|
start
:開 checkout.html;
:填收件人、電話、地址;
:選付款方式\n(credit / paypal / cod);
:按 Place Order;

|系統|
:驗證必填欄位;
if (欄位齊全?) then (否)
  :顯示 ⚠️ 錯誤;
  stop
endif
:檢查購物車非空;
if (購物車空?) then (是)
  :顯示 ⚠️ Cart is empty;
  stop
endif
:逐項檢查庫存;
if (庫存足夠?) then (否)
  :提示缺貨 / 調整數量;
  stop
endif
:建立訂單物件\nORDyyyymmdd###;
:扣減庫存\n(deductStock);
:寫入 smileSunshine_orders;
:清空購物車;
:跳轉 order-success.html;

|顧客|
:看到訂單編號與送貨資訊;
stop
@enduml
```

### UC24 — 審批訂製訂單

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

|售貨員|
start
:開銷售訂單管理;
:篩選 pending-review;
:開啟訂製訂單;
if (設計可行?) then (可行)
  :按 Approve;
  :可調整價格 + 填原因;
  :狀態 → approved;
  :寫入 statusHistory;
  :通知顧客（訊息）;
else (不可行)
  if (只需修改?) then (是)
    :按 Request Modification;
    :填修改建議;
    :狀態 → need-modification;
  else (否)
    :按 Reject;
    :填拒絕原因;
    :狀態 → rejected;
  endif
endif
stop
@enduml
```

---

## 2.5 權限矩陣

| 功能 | Guest | Customer | Sales |
|---|:---:|:---:|:---:|
| 瀏覽目錄 / 詳情 / 評價 | ✅ | ✅ | ✅ |
| 訪客購物車 | ✅ | — | — |
| 註冊 / 登入 | ✅ | — | — |
| 願望清單 | ❌ | ✅ | ❌ |
| 結帳 | ❌ | ✅ | ❌ |
| 我的訂單 | ❌ | ✅ | ❌ |
| 取消自己的訂單 | ❌ | ✅ | ❌ |
| 寫評價 | ❌ | ✅ | ❌ |
| 訂製玩具 | ❌ | ✅ | ❌ |
| 銷售儀表板 / 報表 | ❌ | ❌ | ✅ |
| 玩具 / 庫存管理 | ❌ | ❌ | ✅ |
| 所有訂單 / 狀態更新 | ❌ | ❌ | ✅ |
| 審批訂製訂單 | ❌ | ❌ | ✅ |

> 權限只在瀏覽器檢查（`ui.js` 的 `checkPermission(requiredRole, loginUrl)` 與 `enforcePageRole()`），並非真正的安全邊界。
