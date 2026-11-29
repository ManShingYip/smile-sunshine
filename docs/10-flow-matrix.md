# 10 — 頁面流程與用例矩陣

> 目的：讓 reviewer 一眼看出「每個功能都真的做得到」。
> 方法：以 **程式碼** 為準（`docs/02`、`docs/03` 只用作 UC 編號來源），逐條追 `file:line`。
> 圖例：可示範 = `是` / `部分` / `否`；證據格式 `檔案:行號`；`無證據` 代表找不到可執行路徑。

> **狀態更新（2026-11-29）** — 本矩陣產出後即修正了六項，下表仍保留產出當日的快照作對照：
>
> | 原編號 | 問題 | 狀態 | Commit |
> |---|---|---|---|
> | R1 | `statusFlow` 被註解吞掉，只有 `pending` 有效 | ✅ 已修，選單與檢查改用同一張 `ORDER_STATUS_FLOW` | `d8787ce`、`034d6db` |
> | R2 | 銷售開不到 `order-detail.html`，Approve／Reject／改價都是死碼 | ✅ 已修，守衛改為「只需登入」 | `2fadd9f` |
> | R3 | `orders.html` 沒有取消入口 | ✅ 已加按鈕 + 確認框，並修正 `fromStatus` 記錄 | `d8787ce`、`034d6db` |
> | R4 | `order-confirmation.html` 孤兒頁 + 硬編碼假訂單 | ✅ 已改為保留訂單號的轉址 | `71d4b3d` |
> | R5 | 註冊頁雙重 handler，成功後仍報「email 已註冊」 | ✅ 已移除重複綁定 | `71d4b3d` |
> | R7 | UC25 改價不可達 | ✅ 隨 R2 一併解除，`Request Modification` 有 `adjustedPrice` | `2fadd9f` |
>
> 另外新增一項檢查時發現的問題：`order-success.html` 原本沒有擁有權檢查，任何已登入顧客改 URL 可讀取他人訂單資料 —— 已修（`034d6db`）。
>
> **下表「風險與缺口」章節保留原樣**；未被上述列為已修的項目仍然有效。

---

## 1. 角色與入口

| 角色 | 可達頁面 | 被封鎖頁面 | 重定向行為 | 守衛位置 |
|---|---|---|---|---|
| 訪客 Guest | `index`、`toys`、`toy-detail`、`cart`、`about`、`privacy`、`terms`、`login`、`register` | `checkout`、`order-success`、`orders`、`order-detail`、`wishlist`、`pages-customer/*`（別名頁除外）、`pages-sales/*` | 需登入頁 → `login.html`（toast 後 700ms 用 `location.replace`）；`pages-sales/*` → `../login.html` | `js/ui.js:503-529`（訪客分支 506-513）、`js/ui.js:468-479`（深度前綴）、`js/ui.js:535-546`（path 守衛） |
| 會員 Customer | 全部公開頁 + `checkout`、`order-success`、`orders`、`order-detail`、`wishlist`、`pages-customer/customer-profile`、`pages-customer/customer-customize` | `pages-sales/*` | `pages-sales/*` → `../index.html`（`requiredRole='sales'` 分支） | `js/ui.js:516-520`；`js/auth.js:568-570` |
| 銷售 Sales | `pages-sales/` 五頁 + 公開瀏覽 `index`、`toys`、`toy-detail` | `checkout`、`order-success`、`orders`、`order-detail`、`wishlist`、`pages-customer/*` | 顧客頁 → `../pages-sales/sales-dashboard.html`；`cart.html` → 同一 dashboard | `js/ui.js:518-520`、`js/ui.js:541-542`、`js/ui.js:538-539`、`js/cart.js:493-498` |

補充（同樣有 `file:line`）：

| 事實 | 證據 |
|---|---|
| 兩個模組都會做角色檢查：`auth.js` 針對 `/pages-sales/`、`/pages-customer/`；`ui.js` 再做一次 path 守衛，`__ssRedirecting` 防止兩個 redirect 打架 | `js/auth.js:558-570`、`js/ui.js:509-511`、`js/ui.js:617` |
| `login.html` / `register.html` 不載入 `ui.js`，所以該兩頁沒有 navbar 守衛，只有「已登入即跳走」 | `login.html:108-115`、`register.html:182-188`、`js/auth.js:397-407`、`js/auth.js:443-454` |
| 銷售在根目錄頁的 navbar 連結缺 `../` 前綴（會 404） | `js/ui.js:90-94` |
| 銷售在首頁的「會員」連結指向不存在的 `sales-profile.html` | `js/ui.js:125` |

---

## 2. 頁面清單（25 頁）

| 檔案路徑 | 公開／需登入 | 誰可以看 | 從哪裡進入 | 守衛位置（file:line） |
|---|---|---|---|---|
| `index.html` | 公開 | 所有人 | 任何頁 navbar／logo | 無（根目錄直接放行，`js/ui.js:545`） |
| `toys.html` | 公開 | 所有人；sales 另見 inactive 商品 | 首頁 hero／navbar／Quick Action；`cart.html` Continue Shopping；`wishlist.html` Continue Shopping | 無；資料按角色過濾 `js/app.js:298-303` |
| `toy-detail.html` | 公開 | 所有人 | `toys.html` 卡片 Details；首頁 featured；相關商品 | 無；壞 id 2 秒後跳 `toys.html`，`js/app.js:466-483` |
| `cart.html` | 公開 | 訪客、customer；sales 被彈走 | navbar Cart；首頁 Quick Action | `js/cart.js:493-498`（sales） |
| `checkout.html` | 需登入 | customer | `cart.html` Go to Checkout | `checkout.html:146`（`checkPermission('customer')`） |
| `order-success.html` | 需登入 | customer（**無擁有權檢查**） | checkout 成功後 `?orderId=` | `order-success.html:318` |
| `order-confirmation.html` | 無守衛 | 任何人（但無有效入口） | 無（`pages-customer/customer-orders.html:153,228` 有連結，但該頁即跳走） | 無 |
| `orders.html` | 需登入 | customer | navbar My Orders；order-success 倒數 | `orders.html:508` |
| `order-detail.html` | 需登入 | customer，且限本人 | `orders.html` View Details；`order-success.html` View Order Details | `order-detail.html:968` + 擁有權 `1012,1026-1030` |
| `wishlist.html` | 需登入 | customer | navbar Wishlist；首頁 Wishlist | `js/wishlist.js:375` |
| `login.html` | 公開 | 任何人；已登入即跳走 | navbar Login；任何守衛 | `js/auth.js:400-407` |
| `register.html` | 公開 | 任何人；已登入即跳走 | navbar Register；login Register Now | `js/auth.js:445-454` |
| `about.html` | 公開 | 所有人 | 訪客 navbar About Us；首頁 navbar | 無 |
| `privacy.html` | 公開 | 所有人 | `register.html` 條款連結；footer | 無 |
| `terms.html` | 公開 | 所有人 | `register.html` 條款連結；footer | 無 |
| `pages-customer/customer-home.html` | 別名 | 任何人（即跳） | 無有效入口（只被 `order-confirmation.html:51,190` 連到，而該頁本身無入口） | 無守衛；`customer-home.html:24` 即 `replace('../index.html')` |
| `pages-customer/customer-orders.html` | 別名 | 任何人（即跳） | 無有效入口 | 無守衛；`customer-orders.html:24` 即 `replace('../orders.html')` |
| `pages-customer/customer-wishlist.html` | 別名 | 任何人（即跳） | 無有效入口 | 無守衛；`customer-wishlist.html:24` 即 `replace('../wishlist.html')` |
| `pages-customer/customer-profile.html` | 需登入 | customer | 首頁 Edit Profile／會員 greeting；`js/ui.js:125` | `js/auth.js:568-570`；`customer-profile.html:161-164` |
| `pages-customer/customer-customize.html` | 需登入 | customer | 首頁 Customize Now；customer navbar | `js/customize.js:30`；`js/auth.js:568-570` |
| `pages-sales/sales-dashboard.html` | 需登入 | sales | login 成功／Demo Sales；sales navbar | `js/ui.js:538-539`、`js/auth.js:563-565`、`js/sales-dashboard.js:13` |
| `pages-sales/sales-toys-manage.html` | 需登入 | sales | sales navbar；dashboard card | `js/ui.js:538-539`、`js/auth.js:563-565` |
| `pages-sales/sales-stock-manage.html` | 需登入 | sales | sales navbar；dashboard 低庫存連結 | `js/ui.js:538-539`、`js/auth.js:563-565` |
| `pages-sales/sales-orders-manage.html` | 需登入 | sales | sales navbar；dashboard stat cards | `js/ui.js:538-539`、`js/auth.js:563-565` |
| `pages-sales/sales-reports.html` | 需登入 | sales | sales navbar；dashboard card | `js/ui.js:538-539`、`js/auth.js:563-565` |

> 三個別名頁都只是 `<script>window.location.replace(...)</script>`，載入即跳，沒有 UI 價值（`customer-home.html:24`、`customer-orders.html:24`、`customer-wishlist.html:24`）。

---

## 3. 流程矩陣

> 角色欄用 02 文件的角色；新增流程用 `UC40+`。`起點` 假設 localStorage 已全清（**唔好只按 Reset**：Reset 唔清購物車，見 R15）。

| UC | 名稱 | 角色 | 起點 | 步驟（頁面 → 動作 → 頁面） | 預期結果（可檢查） | 程式證據 | 可示範 | 備註 |
|---|---|---|---|---|---|---|---|---|
| UC01 | 瀏覽玩具目錄 | 訪客 | `toys.html` | `toys.html` → 輸入 `teddy` → `toys.html` | `#resultCount` = 1，只剩 Teddy bear 卡；清空後 20 張卡 | `toys.html:58-73`、`js/app.js:88-142`、`js/app.js:207-214`、`js/app.js:292-306` | 是 | 分類／價格／排序全部即時重繪（`js/app.js:216-235`） |
| UC02 | 查看玩具詳情與評價 | 訪客 | `toys.html` | `toys.html` → Details → `toy-detail.html?id=TOY001` | 名稱 Teddy bear、HK$299.00、`In stock (50 available)`、2 條種子評價、平均 4.5 | `js/app.js:459-486`、`js/app.js:561-606`、`toy-detail.html:269-277` | 是 | 詳情頁庫存 ≤5 會轉「Low stock」（`js/app.js:585-586`） |
| UC03 | 加入訪客購物車 | 訪客 | `toy-detail.html?id=TOY001` | `toy-detail.html` → 數量 1 → Add to cart → 留在原頁 | toast `Added to cart`；badge = 1；`localStorage.smileSunshine_cart_guest` = `[{toyId:"TOY001",quantity:1}]` | `js/app.js:525-530`、`js/cart.js:27-91`、`js/storage.js:554-562`、`js/ui.js:188-199` | 是 | 庫存不足會擋（`js/cart.js:44-47`）；sales 會被擋（`js/cart.js:31-34`） |
| UC04 | 查看購物車 | 訪客 | `cart.html` | navbar Cart → `cart.html` | 列出項目、數量控制、小計、運費 HK$50、總額；空車顯示 Browse toys | `js/cart.js:488-503`、`js/cart.js:300-369`、`js/cart.js:374-415` | 是 | 運費規則 subtotal ≥ 500 免運（`js/cart.js:232`） |
| UC05 | 註冊帳號 | 訪客 | `register.html` | `register.html` → 填 customer 欄位 + 勾條款 → Register → 1.5 秒後 `index.html` | `smileSunshine_users` 多一筆、`smileSunshine_currentUser` = 新用戶、redirect `index.html`；**同時**會見到紅字「This email is already registered」 | `register.html:283-394`、`js/auth.js:12-180`、`js/auth.js:155-177` | 部分 | 雙重 handler：`js/auth.js:457-460` 與 `register.html:283` 都綁 `#registerBtn`，第二次呼叫撞 duplicate email（`js/auth.js:63-68`）。sales 註冊需 key `SALES2024`（`js/auth.js:126`） |
| UC06 | 登入 / 登出 | 訪客／會員／sales | `login.html` | `login.html` → email + 密碼 → Login → `index.html`（customer）或 `pages-sales/sales-dashboard.html`（sales）；navbar Logout → confirm → `index.html` | `smileSunshine_currentUser` 設定／移除；logout 有 `confirm()` + `alert()` | `login.html:75`、`js/auth.js:217-292`、`js/auth.js:298-316`、`js/ui.js:101-104` | 是 | 登入後**不會**返回原本想去的頁（`js/auth.js:281-289`） |
| UC07 | 一 click Demo 登入 | 訪客 | `login.html` | `login.html` → Demo Customer／Demo Sales → `index.html`／`pages-sales/sales-dashboard.html` | 對應 demo 帳號成為 currentUser；訪客車合併 | `login.html:89-90`、`js/demo-seed.js:626-654`、`js/demo-seed.js:645-652` | 是 | demo 帳號不存在時會即場 seed（`js/demo-seed.js:633-638`） |
| UC10 | 管理願望清單 | 會員 | `toys.html` | `toys.html` → 卡片 ❤️ → `wishlist.html` → Remove | `currentUser.wishlist` 加／減 id；`wishlist.html` 卡片同步；`updateUser` 寫回 `smileSunshine_users` | `js/app.js:431-449`、`js/wishlist.js:26-69`、`js/wishlist.js:131-139`、`js/storage.js:641-652`、`js/wishlist.js:373-395` | 是 | 訪客按 ❤️ 會被守衛送去 login（`js/app.js:439`） |
| UC11 | 結帳並建立訂單 | 會員 | `cart.html`（非空） | `cart.html` → Go to Checkout → `checkout.html` → 填／確認收件資料＋付款 → Confirm Order → `order-success.html?orderId=...` | 訂單 id 為 `ORDyyyymmdd###`；`smileSunshine_orders` +1；商品庫存扣減；購物車變 `[]`；成功頁顯示訂單號 | `js/cart.js:524-559`、`checkout.html:172`、`checkout.html:261-343`、`js/orders.js:129-239`、`js/storage.js:296-330` | 是 | 成功頁狀態硬編碼「Processing」（`order-success.html:229`），實際係 `pending`（`js/orders.js:164`） |
| UC12 | 查看我的訂單 | 會員 | `orders.html` | navbar My Orders → `orders.html` → 按 Pending／Delivered 等 tab | `#totalOrders` = 9（demo customer：6 normal + 3 custom）；tab 即時篩選 | `orders.html:501-525`、`orders.html:580-719`、`orders.html:595-597` | 是 | 篩選用 `order.userId === currentUser.id`（`orders.html:585`） |
| UC13 | 查看訂單詳情 | 會員 | `orders.html` | `orders.html` → View Details → `order-detail.html?id=ORD...` | 收件人、電話、地址、付款、items、小計／運費／總額、4 步時間線 | `orders.html:692`、`order-detail.html:995-1103`、`order-detail.html:1654-1689` | 是 | 只限本人（`order-detail.html:1012,1026`）；**sales 一定被彈走**，見風險 R2 |
| UC14 | 取消待處理訂單 | 會員 | `orders.html` | 無入口 | 無 | `orders.html:622-716`（冇 cancel 按鈕）、`order-detail.html`（全檔冇 cancelOrder）、`js/orders.js:1146-1158` 只綁在 `renderOrdersList`，而其顧客入口 `js/orders.js:1321` 對應的 `customer-orders.html:24` 即跳走 | 否 | 死碼：`cancelOrder()` 存在（`js/orders.js:428-497`）但 UI 從未渲染按鈕 |
| UC15 | 撰寫商品評價 | 會員 | `toy-detail.html?id=TOY017` | `toy-detail.html` → 選 5 星 → 輸入評論 → Submit Review | `localStorage.reviews.TOY017` +1；平均分／評論數更新；因 TOY017 有 delivered 單，顯示 `Verified purchase` | `toy-detail.html:375-410`、`js/review.js:30-84`、`js/review.js:66`、`js/review.js:252-297`、`js/review.js:341` | 是 | demo customer 已評 TOY001／TOY008／TOY010／TOY019（`js/demo-seed.js:138-169`），要揀未評過的（如 TOY017） |
| UC16 | 訂製個人化毛公仔 | 會員 | `pages-customer/customer-customize.html` | 首頁 Customize Now → 選玩具／尺寸／顏色／刻字 → Submit → `orders.html` | 新單 `type:"customize"`、`status:"pending-review"`、`totalPrice` 計好；1.2 秒後跳 orders，卡片顯示 Under Review | `js/customize.js:8-22`、`js/customize.js:117-120`、`js/customize.js:231-291`、`js/customize.js:301-303` | 是 | 新單 id 係 `CUSTOM<timestamp>`（`js/customize.js:253`），**唔係**文件寫的 `CUSyyyymmdd###` |
| UC17 | 與售貨員對話（訂製） | 會員 | `order-detail.html?id=CUSTOM...` | 訂單詳情 → 訊息框輸入 → Send Message | `order.comments[]` +1；訊息即時重繪；1 秒後標已讀 | `order-detail.html:1093-1095`、`order-detail.html:917`、`order-detail.html:1399-1427`、`js/custom-order-chat.js:19-73` | 部分 | 顧客可發；sales 打唔開 `order-detail.html`（`968`），所以永遠冇人回覆 |
| UC20 | 查看銷售儀表板 | 銷售 | `pages-sales/sales-dashboard.html` | Demo Sales 登入 → dashboard | Total Orders = 16；Pending = 4；Total Toys = 20；Revenue = 5 張 delivered 總和；Recent 5 張 | `js/sales-dashboard.js:72-105`、`js/sales-dashboard.js:110-172`、`sales-dashboard.html:62-80` | 是 | Revenue 只計 delivered（`js/sales-dashboard.js:83-84`） |
| UC21 | 新增 / 編輯 / 刪除玩具 | 銷售 | `pages-sales/sales-toys-manage.html` | Toy Management → Add new toy → 填表 → Save；行內 Edit／Deactivate／Delete | `smileSunshine_toys` 更新；storefront 即時反映（inactive 隱藏） | `sales-toys-manage.html:54,558`、`sales-toys-manage.html:806-877`、`sales-toys-manage.html:530-546`、`sales-toys-manage.html:984-1034`、`js/storage.js:483-523` | 是 | `window.useCustomToysManage = true` 令 app.js 舊邏輯不執行（`sales-toys-manage.html:389`） |
| UC22 | 調整庫存與查看庫存歷史 | 銷售 | `pages-sales/sales-stock-manage.html` | Inventory → Adjust stock → +5 + 原因 → Submit；再按 View history | 庫存 +5；`smileSunshine_stockHistory[TOY001]` 新記錄（change=+5、operator=USER_DEMO_SALES）；history modal 列出 | `sales-stock-manage.html:536-537`、`sales-stock-manage.html:575-606`、`sales-stock-manage.html:619-626`、`js/storage.js:374-409`、`js/storage.js:420-462` | 是 | 負庫存會擋（`sales-stock-manage.html:595-598`） |
| UC23 | 管理所有訂單（搜尋／篩選／更新狀態） | 銷售 | `pages-sales/sales-orders-manage.html` | Order Management → 選 status → Update status → 選 Processing | 篩選有效；pending → processing 成功；再更新任何狀態都失敗 | `sales-orders-manage.html:65`、`js/orders.js:1269-1274`、`js/orders.js:1277-1281`、`js/orders.js:332-421`、`js/orders.js:355-361` | 部分 | 頁面**冇搜尋框**（`#searchOrders` 不存在），所以「搜尋」不可示範；狀態機只實作 pending，見 R1 |
| UC24 | 審批訂製訂單 | 銷售 | `pages-sales/sales-orders-manage.html` | 篩選 Under Review → Approve order（或 Reject → 填原因） | 狀態轉 `approved`／`rejected`；toast 成功；卡片重繪 | `js/orders.js:1037-1049`、`js/orders.js:1161-1212`、`js/orders.js:504-611` | 部分 | Approve／Reject 可以；**Request Modification 做唔到**：按鈕只在 `order-detail.html:1321-1327`，而 sales 被 `968` 擋 |
| UC25 | 調整訂製訂單價格 | 銷售 | `order-detail.html`（sales 不可達） | 無入口 | 無 | `order-detail.html:1493-1538`（唯一價格輸入）＋`1321-1327`（唯一按鈕）＋`968`（sales 被擋）；approve modal 只有備註 `1434-1456` | 否 | `CustomOrderManager.updateStatus` 的改價邏輯存在（`js/custom-order-chat.js:212-217`）但無路徑可觸發 |
| UC26 | 查看銷售報表 | 銷售 | `pages-sales/sales-reports.html` | Reports → All Time／Today／This Week／This Month | 訂單數（排除 cancelled）、收入（只計 delivered）、均單、顧客數、狀態分佈、Top 5 | `sales-reports.html:64-67`、`sales-reports.html:185-199`、`sales-reports.html:214-235`、`sales-reports.html:275-289` | 是 | Today 只有 1 張 pending，收入會是 0（正常，因為只認 delivered） |
| UC30 | 種子展示資料 | 系統 | 任何頁首次載入 | 開任何頁 → 自動 seed | 5 個 demo 用戶、16 張訂單（13 normal + 3 custom）、10 個有評價的玩具；guest 車被清空 | `js/demo-seed.js:482-600`、`js/demo-seed.js:502-553`、`js/demo-seed.js:557-587`、`js/demo-seed.js:589-590`、`js/demo-seed.js:665-667` | 是 | 版本號 `demo-2026-11-29.1`（`js/demo-seed.js:12`） |
| UC31 | 重設 Demo 資料 | 訪客 | `login.html` | Login → Reset demo data → confirm → 頁面 reload | `smileSunshine_orders` 重建 16 張；demo 用戶重建；currentUser 清空 | `login.html:96`、`js/demo-seed.js:606-623` | 是 | **唔會**清購物車（只刪 orders／reviews／demo 用戶），見 R15 |
| UC40 | 語言切換 | 所有 | 任何頁 | navbar 右側「中文」→ 同一頁 | 文字變繁中、`localStorage.ss_lang = "zh-HK"`、`<html lang="zh-Hant-HK">`、按鈕變「EN」 | `js/i18n.js:281-283`、`js/i18n.js:245-258`、`js/i18n.js:211-216`、`js/i18n.js:233-243` | 是 | 動態注入內容靠 MutationObserver 補譯（`js/i18n.js:348-377`） |
| UC41 | 越權訪問攔截 | 訪客／會員／銷售 | 直接輸入 URL | 訪客開 `orders.html` → `login.html`；customer 開 `pages-sales/sales-dashboard.html` → `index.html`；sales 開 `pages-sales/...` 以外的顧客頁 → dashboard | toast 後 700ms redirect；只會 redirect 一次 | `js/ui.js:503-529`、`js/ui.js:538-546`、`orders.html:508`、`js/ui.js:519-520` | 是 | 三個方向都可即場示範，見第 6 節步驟 1 |
| UC42 | 修改個人資料／密碼 | 會員 | `pages-customer/customer-profile.html` | 首頁 Edit Profile → 改電話 → Save；再改密碼 | `smileSunshine_users` 與 `smileSunshine_currentUser` 同步更新；密碼錯會提示 | `customer-profile.html:181-210`、`customer-profile.html:213-243`、`js/storage.js:149-173` | 是 | `docs/03` 說「冇 handler」係過時（`docs/03-frontend.md:326`） |
| UC43 | 再購同一訂單（Buy Again） | 會員 | `orders.html` | Orders → Delivered 單 → Buy Again → `cart.html` | 該單 items 加入購物車；alert 顯示加入數量；跳 cart | `orders.html:705-709`、`orders.html:881-905` | 是 | 只對 delivered 且 id 不含 DEMO 的單顯示（`orders.html:705`） |
| UC44 | 訪客購物車合併 | 訪客→會員 | `toys.html`（未登入） | 加車 → `login.html` → Demo Customer → `cart.html` | `smileSunshine_cart_guest` 消失；`smileSunshine_cart_USER_DEMO_CUSTOMER` 含該商品 | `js/storage.js:574-607`、`js/auth.js:263-265`、`js/demo-seed.js:648-650` | 是 | 同類商品會累加數量（`js/storage.js:589-598`） |

---

## 4. 頁面轉換表

### 4.1 公開／瀏覽頁

| 由 | 觸發 | 到 | 條件 | 證據 |
|---|---|---|---|---|
| `index.html` | hero CTA／navbar／Quick Action | `toys.html` | 無 | `index.html:72,40,86` |
| `index.html` | navbar Cart／Quick Action | `cart.html` | 無 | `index.html:42,107` |
| `index.html` | navbar About Us | `about.html` | 無 | `index.html:47` |
| `index.html` | guest Login（navbar／Custom CTA／Profile CTA） | `login.html` | 未登入 | `index.html:50,96,117` |
| `index.html` | guest Register | `register.html` | 未登入 | `index.html:51` |
| `index.html` | member Customize Now | `pages-customer/customer-customize.html` | customer | `index.html:98`、`js/ui.js:130-136` |
| `index.html` | member Edit Profile／greeting | `pages-customer/customer-profile.html` | customer | `index.html:119`、`js/ui.js:125` |
| `index.html` | customer navbar Wishlist／My Orders | `wishlist.html`／`orders.html` | customer | `index.html:41,46`、`js/ui.js:130-136` |
| `index.html` | greeting（sales） | `pages-sales/sales-profile.html`（不存在） | sales | `js/ui.js:125` |
| `index.html` | Logout | `index.html` | 已登入 + confirm | `index.html:58`、`js/ui.js:139-142`、`js/auth.js:309-314` |
| `index.html` | featured card View details | `toy-detail.html?id=TOYxxx` | 無 | `js/app.js:69` |
| `toys.html` | 卡片 Details | `toy-detail.html?id=TOYxxx` | 無 | `js/app.js:382` |
| `toys.html` | Add to cart | `toys.html`（留在原頁） | 有庫存、非 sales | `js/app.js:408-428`、`js/cart.js:31-34` |
| `toys.html` | ❤️（訪客） | `login.html` | 未登入 | `js/app.js:439`、`js/ui.js:506-513` |
| `toys.html` | ❤️（會員） | `toys.html`（toggle） | customer | `js/app.js:443-445` |
| `toys.html` | Reset Filters | `toys.html`（重繪） | 無 | `js/app.js:122-138` |
| `toys.html`（sales） | navbar「Sales Dashboard」等 | `sales-dashboard.html`（根目錄 → 404） | sales | `js/ui.js:90-94` |
| `toy-detail.html` | Back to product list | `toys.html` | 無 | `js/app.js:635,651,662` |
| `toy-detail.html` | Add to cart | `toy-detail.html`（留在原頁） | 有庫存、非 sales | `js/app.js:525-530` |
| `toy-detail.html` | Wishlist（訪客） | `login.html` | 未登入 | `js/app.js:534` |
| `toy-detail.html` | 評價區「log in」 | `login.html` | 未登入 | `toy-detail.html:287` |
| `toy-detail.html` | Manage products | `pages-sales/sales-toys-manage.html` | sales | `js/app.js:659` |
| `toy-detail.html` | 相關商品卡 | `toy-detail.html?id=...` | customer 有訂單史 | `js/app.js:705-717,740` |
| `toy-detail.html` | 壞 id／缺 id | `toys.html`（2 秒後） | 無 | `js/app.js:466-471,477-483` |

### 4.2 購物、訂單、顧客頁

| 由 | 觸發 | 到 | 條件 | 證據 |
|---|---|---|---|---|
| `cart.html` | Go to Checkout | `login.html` | 訪客 | `js/cart.js:533-539` |
| `cart.html` | Go to Checkout | `checkout.html` | customer + 購物車有效 | `js/cart.js:547-558` |
| `cart.html` | 進入頁面（sales） | `pages-sales/sales-dashboard.html` | sales | `js/cart.js:493-498` |
| `cart.html` | Continue Shopping | `toys.html` | 無 | `js/cart.js:519` |
| `cart.html` | Clear／加減數量 | `cart.html`（重繪） | 無 | `js/cart.js:506-513,422-468` |
| `checkout.html` | 進入頁面（訪客／sales） | `login.html`／dashboard | 非 customer | `checkout.html:146`、`js/ui.js:506-525` |
| `checkout.html` | 進入頁面（空車） | `cart.html` | 購物車空 | `checkout.html:154-157` |
| `checkout.html` | Confirm Order 成功 | `order-success.html?orderId=...` | customer、表單齊、庫存夠 | `checkout.html:340-342` |
| `checkout.html` | （app.js 舊路徑） | `order-confirmation.html?id=...` | **永不觸發**（被 inline `submitOrder` 覆蓋） | `js/app.js:883`、`checkout.html:261-343` |
| `order-success.html` | View Order Details | `order-detail.html?id=...` | customer | `order-success.html:378` |
| `order-success.html` | 10 秒倒數 | `orders.html` | customer | `order-success.html:381-390` |
| `order-success.html` | Continue Shopping | `toys.html` | 無 | `order-success.html:281` |
| `order-success.html` | 缺 id／找不到單 | `orders.html` | 無 | `order-success.html:326-341` |
| `orders.html` | View Details | `order-detail.html?id=...` | customer | `orders.html:692` |
| `orders.html` | 訂製單 View Details | `order-detail.html?orderId=...` | customer | `orders.html:809` |
| `orders.html` | Buy Again | `cart.html` | delivered 且非 DEMO 單 | `orders.html:705-709,881-905` |
| `orders.html` | 空狀態 Start Shopping | `toys.html` | 無 | `orders.html:614` |
| `orders.html` | 進入頁面（訪客／sales） | `login.html`／dashboard | 非 customer | `orders.html:508`、`js/ui.js:506-525` |
| `order-detail.html` | Back to My Orders | `orders.html` | customer | `order-detail.html:1020-1023` |
| `order-detail.html` | 缺 id／找不到／非本人 | `orders.html` | 無權 | `order-detail.html:979-983,1002-1008,1026-1030` |
| `order-detail.html` | Back to Order Management | `pages-sales/sales-orders-manage.html` | sales（實際不可達） | `order-detail.html:1015-1018` |
| `wishlist.html` | 進入頁面（訪客／sales） | `login.html`／dashboard | 非 customer | `js/wishlist.js:375`、`js/ui.js:506-525` |
| `wishlist.html` | Continue Shopping／空狀態 | `toys.html` | 無 | `wishlist.html:387`、`js/wishlist.js:263` |
| `wishlist.html` | Add to cart | `wishlist.html`（留在原頁） | 有庫存 | `js/wishlist.js:344-351` |
| `wishlist.html` | Remove／Clear | `wishlist.html`（重繪） | customer | `js/wishlist.js:320-341,384-395` |
| `pages-customer/customer-customize.html` | 提交成功 | `orders.html`（1.2 秒後） | customer | `js/customize.js:301-303` |
| `pages-customer/customer-customize.html` | 進入頁面 | `login.html`／dashboard | 非 customer | `js/customize.js:30`、`js/ui.js:506-525` |
| `pages-customer/customer-profile.html` | 無 currentUser | `login.html` | 訪客 | `customer-profile.html:161-164` |

### 4.3 認證頁

| 由 | 觸發 | 到 | 條件 | 證據 |
|---|---|---|---|---|
| `login.html` | Login 成功 | `index.html` | customer | `js/auth.js:281-283` |
| `login.html` | Login 成功 | `pages-sales/sales-dashboard.html` | sales | `js/auth.js:284-285` |
| `login.html` | Register Now（按鈕／連結） | `register.html` | 無 | `js/auth.js:432-435`、`login.html:80` |
| `login.html` | 已登入時開頁 | `index.html`／dashboard | 已登入 | `js/auth.js:400-407` |
| `login.html` | Reset demo data | `login.html`（reload） | confirm | `login.html:96` |
| `login.html` | Demo Customer／Demo Sales | `index.html`／dashboard | 無 | `js/demo-seed.js:626-654` |
| `register.html` | Register 成功 | `index.html` | customer | `js/auth.js:171-173` |
| `register.html` | Register 成功 | `pages-sales/sales-dashboard.html` | sales | `js/auth.js:174-176` |
| `register.html` | Login now（連結／按鈕） | `login.html` | 無 | `register.html:167`、`js/auth.js:476-479` |
| `register.html` | 已登入時開頁 | `index.html`／dashboard | 已登入 | `js/auth.js:443-453` |
| 任何頁 | Logout | `index.html`／`../index.html` | confirm | `js/auth.js:307-314`、`js/ui.js:101-104` |

### 4.4 守衛、別名、全域

| 由 | 觸發 | 到 | 條件 | 證據 |
|---|---|---|---|---|
| 任何需登入頁 | 未登入 | `login.html`（子目錄 `../login.html`） | 訪客 | `js/ui.js:506-513`、`js/ui.js:468-479` |
| `pages-sales/*` | 未登入 | `../login.html` | 訪客 | `js/ui.js:538-539`、`js/auth.js:563-565` |
| `pages-sales/*` | 已登入但非 sales | `../index.html` | customer | `js/ui.js:516-520` |
| `pages-customer/*` | sales | `../pages-sales/sales-dashboard.html` | sales | `js/ui.js:519-520,541-542` |
| 根目錄顧客頁（`orders`／`checkout`／`order-detail`／`order-success`／`wishlist`） | sales | `pages-sales/sales-dashboard.html` | sales | `orders.html:508`、`checkout.html:146`、`order-detail.html:968`、`order-success.html:318`、`js/wishlist.js:375` |
| `pages-customer/customer-home.html` | 載入 | `../index.html` | 無條件 | `customer-home.html:24` |
| `pages-customer/customer-orders.html` | 載入 | `../orders.html` | 無條件 | `customer-orders.html:24` |
| `pages-customer/customer-wishlist.html` | 載入 | `../wishlist.html` | 無條件 | `customer-wishlist.html:24` |
| `order-confirmation.html` | 缺 `?id=`（app.js 初始化） | `orders.html`（2 秒後） | 無條件 | `js/app.js:900-905` |
| 任何頁 | 語言切換按鈕 | 同一頁（重譯） | 無 | `js/i18n.js:281-283,245-258` |
| 任何頁 | 新 DOM 插入 | 同一頁（補譯） | 無 | `js/i18n.js:348-377` |

---

## 5. 風險與缺口

> 這一節列出「今天示範不到」或「示範時會出醜」的地方。等級：高 = 主流程斷、中 = 要避開、低 = 美觀／資料問題。

| # | 缺口 | 影響（為何不能示範） | 證據 | 等級 |
|---|---|---|---|---|
| R1 | 訂單狀態機只實作 `pending` 一個 key | `statusFlow` 被同行 `//` 註解吞掉其餘狀態；實測值 = `{"pending":["processing","cancelled"]}`。任何單只可 `pending → processing/cancelled`；`processing` 之後完全鎖死，**新單永遠去不到 shipped／delivered**；UC23 只可示範第一步；自訂單 approved 後亦鎖死 | `js/orders.js:355-361`（`355` 為單一物理行）、`js/orders.js:359`、對話框仍提供 shipped／delivered `js/orders.js:647-662` | 高 |
| R2 | 銷售打不開任何訂單詳情 | `order-detail.html` 一開頭用 `checkPermission('customer')`，sales 登入後 0.7 秒被送去 dashboard；下方為 sales 而寫的返回連結、營運面板、審批／改價按鈕全部係死碼 | `order-detail.html:968`、`js/ui.js:516-520`、`order-detail.html:1011-1023`、`order-detail.html:1088-1101`、`order-detail.html:1313-1335` | 高 |
| R3 | UC14 取消訂單完全冇入口 | `orders.html` 用自家 renderer，卡片只有 View Details／Buy Again；`order-detail.html` 亦冇取消鍵；`cancelOrder()` 只綁在 `renderOrdersList`，而該 renderer 的顧客入口 `customer-orders.html` 一載入即跳走 | `orders.html:622-716`（全段無 cancel）、`order-detail.html`（全檔無 cancel）、`js/orders.js:1146-1158`、`js/orders.js:1321`、`customer-orders.html:24` | 高 |
| R4 | `order-confirmation.html` 係孤兒＋假資料 | 頁面硬編碼 `ORD20251129001`／`2025-11-29`，冇任何 JS 由 localStorage 讀單；唯一入站連結在 `customer-orders.html`，但該頁即跳；`app.js` 的 renderer 又找 `#orderId/#orderTotal`，與頁面的 `#orderNumber` 對不上 | `order-confirmation.html:79-90`、`order-confirmation.html`（全檔無 `<script>` 讀單）、`pages-customer/customer-orders.html:153,228,24`、`js/app.js:893-942` | 高 |
| R5 | 註冊頁雙重 handler，成功後仍顯示錯誤 | `auth.js` 與 `register.html` 都綁 `#registerBtn`；第一次建立帳號，第二次撞「email 已註冊」，用戶見到成功 toast 同時見到紅字 | `js/auth.js:457-460`、`register.html:283-394`、`js/auth.js:63-68` | 中 |
| R6 | UC23 的「搜尋」不存在 | `initSalesOrdersPage` 綁 `#searchOrders`，但 `sales-orders-manage.html` 只有 `#statusFilter`，冇 search input | `js/orders.js:1277-1281`、`sales-orders-manage.html:65`（全檔無 `searchOrders`） | 中 |
| R7 | UC25 改價不可達 | 唯一價格輸入在「Request Modification」modal，唯一入口是 `order-detail.html` 的 sales 面板，而 sales 被 `968` 擋；Approve modal 只有備註欄 | `order-detail.html:1493-1538`、`order-detail.html:1321-1327`、`order-detail.html:968`、`order-detail.html:1434-1456` | 高 |
| R8 | 銷售 navbar 在根目錄全部 404 | `ui.js` 的 sales 選單寫死 `sales-dashboard.html` 等，冇加 `pathPrefix`；sales 在 `toys.html`／`toy-detail.html` 點 navbar 會去 `/sales-dashboard.html` | `js/ui.js:90-94`（對比 guest／customer 有用 `${pathPrefix}`，`62-84`） | 中 |
| R9 | `sales-profile.html` 不存在 | 首頁把 sales 的「會員」連結指向 `pages-sales/sales-profile.html`，但 `pages-sales/` 只有 5 個檔 | `js/ui.js:125`；`pages-sales/` 目錄只有 dashboard／orders／reports／stock／toys | 中 |
| R10 | 「Role play」篩選永遠 0 結果 | 篩選選項有 `value="Role play"`，但 20 個商品只有 6 個 category，冇 Role play | `toys.html:91`、`js/toys-data.js:107-297` | 低 |
| R11 | 新訂製單格式與時間線 | 新單 id 係 `CUSTOM<epoch>`（文件寫 `CUSyyyymmdd###`）；新單冇 `statusHistory`，詳情頁時間線對 `pending-review` 顯示零步完成 | `js/customize.js:252-286`（`253` id、冇 statusHistory）、`order-detail.html:1656-1663` | 中 |
| R12 | 成功頁狀態與實際不符 | 成功頁寫死「Processing」，但新單係 `pending`；orders 列表會顯示 Pending | `order-success.html:229`、`js/orders.js:164` | 中 |
| R13 | `order-success.html` 無擁有權檢查 | 任何已登入 customer 改 `?orderId=` 就可讀他人收件人姓名、電話、地址 | `order-success.html:333-375`（只按 id 找單，冇 `userId` 比對）；對比 `order-detail.html:1012,1026` | 中 |
| R14 | 付款方式顯示原始值 | checkout 存 `credit`／`paypal`／`cod`，成功頁 map 只有 `credit_card`／`cash`／…，會顯示 `credit` | `checkout.html:77-79`、`order-success.html:356-366` | 低 |
| R15 | Reset 唔清購物車 | `resetDemoData` 只刪 seed key／orders／reviews／demo 用戶；`clearAll()` 從未被呼叫；第二次 demo 可能帶舊車 | `js/demo-seed.js:606-623`、`js/storage.js:773-782`（無呼叫者） | 中 |
| R16 | 訂單管理頁有死 UI | 頁面內建硬編碼 2025 假資料 modal、`#updateStatusBtn` 冇 handler、`viewOrderDetail()` 冇呼叫者 | `sales-orders-manage.html:92-137`、`sales-orders-manage.html:245`、`sales-orders-manage.html:317-318` | 低 |
| R17 | 訂單管理統計寫入不存在的節點 | `initSalesOrdersPage` 找 `#totalOrders/#pendingOrders/#totalRevenue`，頁面只有 `#statusFilter`／`#ordersContainer` | `js/orders.js:1264-1267`、`sales-orders-manage.html:65,82` | 低 |

---

## 6. 5 分鐘 demo 腳本

> 前置：Chrome、DevTools → Application → Clear site data（**唔好只按 Reset**：Reset 唔清購物車，見 R15）。每一步都假設上一步已完成。

1. **（未登入）** 直接開 `orders.html` → 見到黃色 toast，約 0.7 秒後跳 `login.html`。→ 示範 UC41 訪客攔截（`js/ui.js:506-513`）。
2. 在 `login.html` 按 **Demo Customer** → 落 `index.html`；navbar 見到「Demo Customer」、Wishlist、My Orders。
3. 按 navbar **Browse Toys** → 搜尋框輸入 `teddy` → 結果數變 1（Teddy bear）→ 按 **Details**。
4. 數量改成 **2** → 按 **Add to cart** → toast「Added to cart」，navbar badge 變 2。
5. 按 navbar **Cart** → 見到 Teddy bear ×2、小計 HK$598、免運 → 按 **Go to Checkout**。
6. 收件人／電話／地址已預填；付款選 **Credit Card** → 按 **Confirm Order** → 成功頁顯示 `ORD2026...` 與總額。**（10 秒倒數會自動跳，先按 View Order Details）**
7. 在 `order-detail.html` 見到 status **Pending**、收件資料、Order Tracking 第一步已完成 → 按 **Back to My Orders**。
8. 在 `orders.html` 按 **Pending** tab → 只剩 pending 單；再按 **All Orders** 回復 10 張（9 張種子 + 步驟 6 新單）。
9. navbar **Wishlist** → 3 件種子商品（TOY001／TOY008／TOY019）→ 按其中一件 **Remove** → 確認後少一件，`user.wishlist` 更新。
10. 回 `index.html` → Quick Action **Customize Now** → 揀玩具／尺寸／顏色、勾「刻字」輸入名字 → 按 Submit → toast 後跳 `orders.html`，頂部出現新 **Under Review** 訂製單。
11. navbar **Logout** → confirm → 回 `index.html`（badge 消失、Login／Register 出現）。
12. `login.html` → **Demo Sales** → `sales-dashboard.html`：Total Orders 18（16 種子 + 步驟 6 + 步驟 10）、Pending 5（4 種子 + 步驟 6 新單）、Total Toys 20、Recent Orders 5 張。
13. navbar **Order Management** → status 選 **Under Review** → 會有 2 張（1 張種子 + 剛才那張），揀最頂最新嗰張按 **Approve order** → confirm → 該卡由 Under Review 名單消失；把 filter 改去 **Approved (Custom)** 就見 status = Approved。
14. status 選 **Pending** → 會有 3 張（2 張種子 + 步驟 6 新單）→ 任選一張按 **Update status** → 揀 **Processing** → toast 成功；該卡由 Pending 名單消失，改 filter 去 **Processing** 就見。**（唔好揀 Shipped／Delivered：會被狀態機擋，見 R1）**
15. navbar **Inventory** → 搵 Teddy bear → **Adjust stock** → 選 Increase、數量 5、原因 → Submit → 再按 **View history** 見到 `+5` 記錄；最後按 navbar **Sales Reports** → All Time，確認收入只計 delivered，再按右上角 **中文** 切換語言。

---

## 附：與 `docs/02`、`docs/03` 不一致之處（以 code 為準）

| 文件說法 | 實際 code | 證據 |
|---|---|---|
| UC11 成功後跳 `order-success.html` | 正確（inline `submitOrder`）；`app.js` 另有一條去 `order-confirmation.html` 的死路 | `checkout.html:341`、`js/app.js:883` |
| UC16 訂單 id 為 `CUSyyyymmdd###` | 實際 `CUSTOM<timestamp>` | `js/customize.js:253` |
| UC23 可「搜尋」訂單 | 頁面冇搜尋框 | `sales-orders-manage.html:65`、`js/orders.js:1277` |
| `docs/03` 說「5 個舊版顧客頁」 | 實際只有 3 個係即跳別名（home／orders／wishlist）；`customer-profile`、`customer-customize` 係正式頁 | `docs/03-frontend.md:5,84-89`、`pages-customer/customer-home.html:24`、`customer-orders.html:24`、`customer-wishlist.html:24`、`index.html:98` |
| `docs/03` 說 `customer-profile.html` 表單冇 handler | 已有 profile 與密碼 handler | `customer-profile.html:181-243` |
| `docs/02` 說權限只在瀏覽器檢查 | 正確；而且 sales 連 `order-detail` 都被擋，比文件寫的權限矩陣更嚴 | `docs/02-use-cases.md:280`、`order-detail.html:968` |
