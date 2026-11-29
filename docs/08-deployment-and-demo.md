# 08 — 部署與 Demo 指南

## 8.1 現況

| 項目 | 值 |
|---|---|
| **正式網址** | https://smile-sunshine.vercel.app |
| GitHub | https://github.com/ManShingYip/smile-sunshine |
| Vercel 專案 | `manshingyips-projects/smile-sunshine` |
| 框架 | 無（純靜態，`vercel` 判定為 Other） |
| Build command | 無 |
| Output directory | 專案根目錄 |
| 內容大小 | 約 3.0 MB（圖片已壓縮至 1.84 MB） |

---

## 8.2 部署架構

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif
left to right direction

node "本機\nD:\\…\\SmileAndSunshine" as local {
  artifact "HTML / CSS / JS / image / docs" as files
  note right of files
    git repo root = 這個資料夾
    docs/ 亦會一齊部署（靜態 .md）
  end note
}

cloud "GitHub" as gh {
  artifact "ManShingYip/smile-sunshine\nmain 分支" as repo
}

node "Vercel" as vc {
  artifact "Production\nsmile-sunshine.vercel.app" as prod
  artifact "Preview（每次 CLI 部署）" as preview
}

node "Reviewer 瀏覽器" as client {
  database "localStorage\n（每人獨立）" as ls
}

local --> gh : git push
local --> vc : vercel --prod（CLI 上傳）
gh ..> vc : 自動部署（需先授權 GitHub App）
vc --> client : HTTPS
client --> ls : 種子資料 + 操作紀錄

note bottom of ls
  每位 reviewer 的資料只存在
  自己的瀏覽器，互不影響。
end note

@enduml
```

### 兩種部署方式

| 方式 | 何時用 | 現況 |
|---|---|---|
| `vercel --prod`（CLI 上傳） | 現在的主要方式 | ✅ 已可用 |
| GitHub push 自動部署 | 想 `git push` 就上線 | ⚠️ 需要你在瀏覽器授權 Vercel GitHub App |

CLI 曾嘗試自動連接 GitHub，回傳：

```text
Error: Failed to connect ManShingYip/smile-sunshine to project.
```

原因是 Vercel 的 GitHub App 未授權 `ManShingYip` 這個帳號的 repo。
解法：到 Vercel → Project → Settings → Git → Connect Git Repository，
在彈出的 GitHub 授權頁面允許 `smile-sunshine`。授權後 `git push` 就會自動部署。

---

## 8.3 一次性設定（已完成）

```text
1. git init -b main（在 SmileAndSunshine/）
2. git config user.name "ManShingYip" / user.email 240060236@stu.vtc.edu.hk
3. git commit
4. gh repo create ManShingYip/smile-sunshine --public --source=. --push
5. vercel link --project smile-sunshine --scope manshingyips-projects
6. vercel --prod --yes
```

### 為什麼 repo root 是 `SmileAndSunshine/` 而不是上層

- Vercel 直接以 repo root 作為網站 root，不需要 `Root Directory` 設定。
- 上層的 `AGENTS.md`、`.cursorrules`、`4506_2C_G4.docx` 不會被部署
  （Colab 工具已搬到 `~/.colab-agent/`，不在 repo 內）。
- 少一層路徑 → 所有 `.html` 相對連結保持原樣（`css/main.css`、`js/app.js`）。

---

## 8.4 之後如何更新

```bash
cd "D:\New folder\Fyp\4506study\4506project copy 3\SmileAndSunshine"

git add -A
git commit -m "update docs"
git push

vercel --prod --yes      # 若未授權 GitHub App，仍需要這一步
```

### 改了 demo 資料記得 bump 版本

```js
// js/demo-seed.js
const DEMO_SEED_VERSION = 'demo-2026-11-29.1';   // ← 改這裡
```

否則已開過網站的瀏覽器不會重新種子（詳見 05-cache）。

---

## 8.5 Vercel 設定要點

| 設定 | 值 | 原因 |
|---|---|---|
| Framework Preset | Other | 沒有 build step |
| Build Command | （空） | 純靜態 |
| Output Directory | （空 / 根目錄） | `index.html` 在 root |
| **Clean URLs** | **不要開** | 全站用 `.html` 相對連結；開了會 404 |
| Trailing Slash | 預設 | 不影響 |
| Node.js Version | 不適用 | 沒有 server code |

> `vercel.json` 目前**不需要**。若日後要加 security headers 或 cache-control，
> 再建立一個最小版本即可，但不要動 `cleanUrls`。

---

## 8.6 Demo 帳號（一 click 登入）

登入頁 https://smile-sunshine.vercel.app/login.html 底部有兩個按鈕：

| 按鈕 | 帳號 | 密碼 | 進入 |
|---|---|---|---|
| Demo Customer（Lucide `user` 圖示） | `customer@demo.com` | `demo123` | 首頁（顧客視角） |
| Demo Sales（Lucide `user` + `briefcase` 圖示） | `sales@demo.com` | `demo123` | 銷售儀表板 |

圖示是 `<i data-lucide="user">` / `<i data-lucide="briefcase">`（`login.html:89-90`），
不是 emoji。

兩個帳號都有預置資料：

- **Customer**：9 張訂單（涵蓋 delivered / shipped / processing / pending / cancelled +
  3 張訂製訂單 approved / pending-review / rejected）、3 個願望清單、商品評價。
- **Sales**：16 張全站訂單、20 個玩具、可審批訂製訂單。

> 密碼是明文存在 localStorage，**只作教學 demo**，不要輸入真實資料。

---

## 8.7 給 Reviewer 的 5 分鐘路線

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

start
:開 https://smile-sunshine.vercel.app;
note right: 首頁已載入 6 個精選商品
:按 Login → 「Demo Customer」;
:My Orders;
note right: 看到 9 張不同狀態訂單
:點一張 Delivered 訂單 → View Details;
note right: 時間線、收件資料、金額
:返回 → 開一張「Under Review」訂製訂單;
note right: 自訂內容、對話訊息
:登出 → Login → 「Demo Sales」;
:Sales Dashboard;
note right: 16 張訂單、$3,312 收入、4 張待處理
:Order Management → 篩選 Pending;
:開一張訂單 → Update Status;
note right: 狀態機會限制可選項
:回 Dashboard → Toy / Inventory Management;
note right: 庫存、低庫存警示、調整紀錄
stop
@enduml
```

| 步驟 | 看什麼 | 展示的能力 |
|---|---|---|
| 1. 首頁 | 6 個精選商品（卡上有分類標籤）；搜尋與分類篩選在 `toys.html` | 資料驅動的列表 |
| 2. Demo 登入 | 一 click 進入角色 | demo 體驗設計 |
| 3. 我的訂單 | 8 種狀態都有 | 狀態機、篩選 |
| 4. 訂單詳情 | 時間線 + 狀態歷史 | 資料關聯 |
| 5. 訂製訂單 | 自訂內容 + 訊息 | 雙向流程 |
| 6. 銷售儀表板 | 收入只計 delivered | 報表邏輯 |
| 7. Order Management | 改狀態被規則限制 | 業務規則 |
| 8. Inventory | 庫存變動紀錄 | 審計追蹤 |

---

## 8.8 重設 Demo

任何人想回到初始狀態：

1. Login 頁最底 → **Reset demo data** → 確認
2. 頁面自動重新載入，重新種子

或者開 DevTools → Application → Clear site data。

---

## 8.9 部署檢查清單

每次部署前：

- [ ] `node --check` 所有改過的 JS
- [ ] 本地開一次（`python -m http.server` 或 `npx serve`）實際點擊
- [ ] 冇 `.env`、`endpoints.json`、`*.key` 被 `git add`
- [ ] `git status` 乾淨
- [ ] 改過 demo 資料 → 已 bump `DEMO_SEED_VERSION`
- [ ] 圖片總大小 < 3 MB（`Get-ChildItem image -Recurse | Measure-Object Length -Sum`）
- [ ] `vercel --prod` 後開正式網址，跑一次 7 步路線

---

## 8.10 已知限制（展示時要主動講）

| 限制 | 影響 | 誠實說法 |
|---|---|---|
| 資料存在 localStorage | 換瀏覽器／裝置就看不到自己的訂單 | 「這是前端 demo，冇後端」 |
| 密碼明文 | 不安全 | 「教學專案，唔會用真實密碼」 |
| 沒有伺服器 | 不能多人同時協作、不能真收款 | 「付款只是模擬」 |
| 沒有 build step | 沒有 minify / tree-shaking | 「刻意保持可直接開檔」 |
| GitHub 自動部署未授權 | `git push` 不會自動上線 | 「用 `vercel --prod` 部署」 |
| 舊版顧客頁仍在 | `pages-customer/customer-{home,orders,wishlist}.html` 已改成 redirect stub（`customer-orders.html:24`），只剩 `customer-customize.html`、`customer-profile.html` 是完整頁 | 「舊連結會自動跳去新頁」 |
| 部分 console.log | DevTools 會有噪音 | 「demo 用，未清理」 |

---

## 8.11 成本與配額

| 項目 | 用量 | 費用 |
|---|---|---|
| Vercel Hobby | 靜態 hosting、100 GB/月 bandwidth | $0 |
| GitHub public repo | 117 個檔案（`git ls-files`），約 3.0 MB | $0 |
| 網域 | 用 `*.vercel.app` 子網域 | $0 |
| Colab（寫 code 時才開） | 另計，見 `~/.colab-agent/README.md` | 按 GPU 時間 |

---

## 8.12 一句話總結

```plantuml
@startuml
!theme plain
skinparam shadowing false
skinparam defaultFontName "Microsoft JhengHei", "PingFang TC", sans-serif

rectangle "Reviewer 開網址" as a
rectangle "Vercel 回靜態檔" as b
rectangle "demo-seed.js 寫入展示資料" as c
rectangle "localStorage 保存操作" as d
rectangle "重新整理仍然在" as e

a --> b
b --> c
c --> d
d --> e

note bottom of d
  沒有後端、沒有資料庫連線、
  沒有 API key。
  所有狀態都在 reviewer 自己的瀏覽器。
end note
@enduml
```
