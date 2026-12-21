# 專用 Supabase 正式啟用紀錄

專案：`https://vdqqeppajiaguxqsluxe.supabase.co`。正式網址：<https://larinastudy01-lab.github.io/larina_portfolio/home/>。

本人已在 SQL Editor 執行完整 `journal_studio_setup.sql`，雲端建表與三篇原文遷移已確認。公開連線只管理 Little Journal，其他已完成頁面、14 個既有作品路由及原功能沿用 Repository 資料。

## 已實際驗證

| 檢查 | 結果與範圍 |
| --- | --- |
| 正式專案連線 | PASS，Auth、文章 REST、Journal RPC 及媒體表均可達 |
| 公開註冊關閉 | PASS，最新非快取 `/auth/v1/settings` 回傳 `disable_signup=true`，已與本人 Dashboard 確認一致 |
| 三篇原文遷移 | PASS，逐篇比對標題、摘要、全文、作者、日期、分類、標籤、副標題、V7.3 摘要、參考資料與封面欄位 |
| 公開清單 | PASS，只回傳 metadata；開啟文章才載入全文 |
| 匿名讀取 | PASS，草稿、私人文章、工作草稿、修訂及管理角色無可見資料或被拒絕；空資料本身不能證明所有角色組合，仍需登入驗收 |
| 真實 API 拒絕測試 | PASS，共 6 項：匿名不能取得管理角色、不能新增／修改／刪除文章、不能上傳圖片、錯誤帳密不能取得 Session |
| 真實雲端預覽 | PASS，14 項：三篇全文與重整、分類及關鍵字、登入介面、原有分頁及作品路由、6 種寬度、無腳本／HTTP 錯誤 |
| Python／建置 | PASS，27 項測試、30 個路由、73 個本機資產、1069 個翻譯字串；以正式 CI 快照設定匯出 44 頁、91 個本機 URL |
| SQL 隔離測試 | PASS，5 項完整安裝、重跑及 RLS 檢查；環境為隔離 PostgreSQL，與真實雲端驗證分開 |
| 正式站驗收 | PASS，2026-12-21 正式網址 14 項瀏覽器檢查通過，包含真實雲端資料、登入入口、舊作品路由及 6 種寬度 |
| 管理者登入、CRUD、圖片及跨裝置 | **待驗收**，尚未取得本人實際管理者 Session；沒有使用模擬登入、假發布或私人管理金鑰 |

2026-12-21 已以正常 fast-forward 合併至 `main`，部署程式版本為 [`4d21f93985b260b68d2c4d7568067754a0acb121`](https://github.com/larinastudy01-lab/larina_portfolio/commit/4d21f93985b260b68d2c4d7568067754a0acb121)。[Pages Actions 執行 50701008950](https://github.com/larinastudy01-lab/larina_portfolio/actions/runs/50701008950) 的建置與部署均成功，未 force push。其後文件與驗收收據提交使用 `[skip ci]`，不更動網站程式。

收據及正式站結果見 `reports/supabase-live/actions-deployment.json`、`formal-browser.json` 與兩張 `formal-login-*.png`。最新 API 結果為 `readiness.json`；早先註冊設定差異保留在 `signup-status.json`，最新狀態已通過，不需重複關閉設定。

## 本人剩餘操作

### 1. 建立管理者帳號

1. 開啟 [Supabase Dashboard](https://supabase.com/dashboard)，選擇專案 ref **`vdqqeppajiaguxqsluxe`**。
2. 進入 **Authentication → Users → Add user → Create new user**（名稱可能因 Dashboard 版本略有不同）。
3. 使用本人決定的 Email 與強密碼；若有 **Auto Confirm User**，建立本人帳號時勾選，否則依畫面完成 Email 確認。
4. 開啟該使用者，複製 **User UID／UUID**。不需要開回公開註冊。密碼、Session Token 及私密 Key 不需提供給 Codex。

通知收件信箱不會自動成為管理者，Email 相同也不會自動授權。

### 2. 在 SQL Editor 授權

將下列兩處 UUID 文字替換為剛才的 User UID，再執行：

```sql
insert into public.admin_roles(user_id, active)
values ('替換為本人 Auth User UUID'::uuid, true)
on conflict(user_id) do update set active = true;

select user_id, active
from public.admin_roles
where user_id = '替換為本人 Auth User UUID'::uuid;
```

預期得到本人 UUID 與 `active=true`。不要填 Email、專案 ref 或密碼。一般使用者不能自行修改角色。完整 SQL 與三篇原文已完成，不需要為了新增帳號重跑遷移。

### 3. 設定網址、重設信及確認儲存桶

在 **Authentication → URL Configuration**：

- Site URL：`https://larinastudy01-lab.github.io/larina_portfolio/home/`
- Redirect URLs：加入上述完整 `/home/` 網址，以及 `https://larinastudy01-lab.github.io/larina_portfolio/admin/`。

在 **Authentication → Email Templates → Reset Password** 的郵件內文加入：

```html
<p>你的 Little Journal Studio 密碼重設驗證碼：{{ .Token }}</p>
<p>請回到原網站的忘記密碼視窗輸入。</p>
```

本版讓本人回到原網站輸入 recovery OTP。需本人確認真實收信；API 接受請求不能代表郵件送達。參考 [Supabase 密碼與重設文件](https://supabase.com/docs/guides/auth/passwords)。

到 **Storage → journal-media** 確認 **Public 關閉**、5 MB 上限及 JPEG／PNG／WebP 類型。完整 SQL 已建立 Policies，不要另加所有人可寫 Policy 或關閉 RLS。

### 4. 登入並驗收 Little Journal Studio

1. 開啟[正式網站](https://larinastudy01-lab.github.io/larina_portfolio/home/)，點 Footer 右側「···」，填入本人帳密。成功後應進入 **Little Journal Studio**，顯示真實文章數量；若啟用 TOTP，再輸入驗證器代碼。
2. 若顯示無管理權限，檢查授權 UUID 是否就是本次登入使用者、`active=true`；若顯示未確認 Email，在 Dashboard 完成該使用者確認。
3. 新增一篇「驗收用」私人草稿，填標題、摘要、正文，確認雲端儲存狀態後重新開啟。用另一個已登入分頁或裝置確認內容存在。
4. 上傳測試圖片，設為封面並插入正文。此時匿名視窗不得讀取該草稿或取得私人圖片連結。
5. 手動確認發布，匿名重整應看到文章與圖片。編輯已發布文章，先儲存工作草稿，確認訪客仍見原版本；再次發布才更新公開內容。
6. 測試下架、改私人與刪除驗收文；保留原三篇文章。兩台裝置同時修改時應拒絕過期版本，先匯出比較再處理。
7. 測試登出、重登、實際收信及密碼重設。沒有管理角色的一般登入者不得進入工作室、寫入內容或讀取私人資料。

管理者寫入、私人圖片讀取、一般登入者角色隔離、收信及跨裝置目前仍為 **待驗收**，不能以匿名檢查或隔離測試標成成功。建立管理者和角色是一次設定，之後發布文章不需重新部署網站。

## 維護與證據

唯一公開設定檔為 [`static/config/supabase.json`](../static/config/supabase.json)，已填入本人提供的 Project URL 與 Publishable Key，不需要新增 GitHub Actions Secret。程式以 Auth 使用者與 `is_admin()` 驗證管理權限，不由前端 Email 名單決定。

Journal 快照加上 `scope=journal`，避免新資料庫只有 3 篇文章時刪掉原有 14 個作品路由。回歸測試同時確認空 Journal 不會恢復下架文章，既有完整 CMS 快照仍維持原權限邊界。

可重跑只讀診斷與公開端瀏覽器測試：

```powershell
.\.venv\Scripts\python.exe scripts/check_supabase_ready.py
$env:LARINA_LIVE_TEST_BASE='https://larinastudy01-lab.github.io/larina_portfolio'
node scripts/test_supabase_live_browser.cjs
```

瀏覽器測試依 [QA_SETUP.md](../QA_SETUP.md) 使用既有 Playwright／Chrome；測試為本次三篇原文的啟用驗收，日後新增或修改文章時須調整預期。完整建置與 SQL 設定見 [SUPABASE_SETUP.md](SUPABASE_SETUP.md)。診斷報告不保存密碼、使用者 Token 或私人文章。
