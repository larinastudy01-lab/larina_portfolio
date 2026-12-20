# 專用 Supabase 專案｜正式啟用進度

專案：`https://vdqqeppajiaguxqsluxe.supabase.co`。Repository 基準：`d01cad319d5bb44fe634d5de61e252663d514665`。

## 已完成與目前阻擋

已把本人提供的 Project URL 與 Publishable Key 填入 `static/config/supabase.json`，沒有要求或使用私人 Key、資料庫密碼或管理者密碼。

實際呼叫雲端 API 的結果：

| 檢查 | 結果 |
| --- | --- |
| `/auth/v1/settings` 與公開 Key | PASS：HTTP 200，Email Auth 可用 |
| 公開註冊 | 尚未關閉，`disable_signup=false` |
| `journal_list` | BLOCKED：HTTP 404／PGRST202，函式不存在 |
| `content_items`、`journal_media` | BLOCKED：HTTP 404／PGRST205，資料表不存在 |
| 草稿、私人文、版本與角色之匿名存取檢查 | BLOCKED：必要 Schema 尚未建立，不能把不存在當成權限驗證成功 |
| 管理者登入、文章 CRUD、媒體及跨裝置 | BLOCKED：Schema／管理帳號尚未可驗收 |

原始證據在 `reports/supabase-live/preflight.json` 與 `readiness.json`。新的檢查只用公開 Key 執行唯讀請求；沒有匿名新增文章、建立帳號或試探管理 API。

目前沒有已授權的 Supabase 管理連線；CLI 未安裝，Dashboard 操作工具因本機沙箱錯誤無法啟動。已提供 Supabase 連接入口，連接後可以繼續套用現有 SQL。也可由本人按下列步驟操作，不必提供私人金鑰。

為維持現有網站正常，連線設定先保存在整合分支及 Draft PR；**尚未合併或部署至 `main`**。目前正式網站仍提供原有公開文章。設定檔若直接部署，會把文章來源切至尚不存在的資料庫，現有建置的快照步驟也會失敗，因此須先完成 SQL。

## Dashboard 剩餘步驟

### 1. 建立 Schema、RLS、Storage 並遷移三篇原文

在專案 `vdqqeppajiaguxqsluxe` 開啟 **SQL Editor → New query**，將 [`supabase/journal_studio_setup.sql`](../supabase/journal_studio_setup.sql) 完整貼上執行。

這份檔案已在實際 PostgreSQL 引擎執行通過，整份可重跑，不覆寫管理者修改。它會建立既有資料表、RLS、私人 `journal-media` Bucket、分類與三篇完整原文，並記錄遷移版本；沒有刪表或清空資料。

執行後可用以下唯讀 SQL 確認：

```sql
select slug, title, status, visibility, published_at
from public.content_items
where kind = 'article'
order by published_at, slug;

select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'journal-media';
```

預期三篇原文，Bucket `public=false`，大小上限 `5242880`。SQL Editor 管理角色可讀到資料，不能代替匿名 RLS 驗收。

### 2. 建立本人管理帳號並授權

在 **Authentication → Users** 建立本人選定的 Email／強密碼並完成確認，複製該帳號 UUID。不要把密碼貼到聊天或 Git。

在 SQL Editor 執行，只替換 UUID：

```sql
insert into public.admin_roles(user_id, active)
values ('替換為本人 Auth User UUID'::uuid, true)
on conflict(user_id) do update set active = true;
```

管理者 Email 由本人決定；自動化通知收件者不會被當成管理者。本人不需要在前端填寫管理帳號或密碼。

### 3. 關閉公開註冊並設定 Auth

在 Authentication 的註冊設定關閉 **Allow new users to sign up**。本次實際查詢仍為開啟，須在遠端 Dashboard 修改；本機 `config.toml` 不會自動變更遠端。

在 **Authentication → URL Configuration**：

- Site URL：`https://larinastudy01-lab.github.io/larina_portfolio/home/`
- Redirect URLs：加入上述 `/home/`，以及 `https://larinastudy01-lab.github.io/larina_portfolio/admin/`。

在 **Email Templates → Reset Password** 內文包含 `{{ .Token }}`。本版使用驗證碼重設，參考 [完整設定教學](SUPABASE_SETUP.md)。必須實際收到信才能認定寄送成功。

### 4. 驗證後啟用部署

SQL 完成後執行：

```powershell
.\.venv\Scripts\python.exe scripts/check_supabase_ready.py
.\.venv\Scripts\python.exe scripts/sync_public_content.py
```

第一個工具檢查公開 API、關閉註冊、metadata、不含正文的列表、三篇來源欄位，以及匿名無法讀取私人資料；不輸出私人列值或金鑰。新專案原文比對用於首次遷移，後續本人修改文章後內容不同不代表遺失，需人工比較。

所有建置必要項目通過後，合併整合 PR 至 `main`，原 Pages workflow 會自動部署，不需再次填寫 URL／Key。後續文章發布直接寫入 Supabase，不需重建網站。

### 5. 管理者實際驗收

部署後請本人以真實帳號從 Footer「···」登入，確認 Dashboard 真實數量，建立測試草稿、上傳私人圖片、發布、編輯、下架、設私人、刪除，並用另一個裝置驗證同步及衝突提示。匿名視窗不得讀取草稿、私人圖片或修改文章。

此步驟不能以公開 Key 或測試 fixture 代替。可由本人直接在瀏覽器操作，不需要把密碼交給 Codex。跨裝置、重設信送達及私人 Storage 權限，在實際執行前維持 BLOCKED。

## 本次已實際執行的本機測試

- PASS：24 項 Python 功能／安全邊界測試。
- PASS：44 頁靜態匯出，91 個本機 URL；這不代表雲端資料已就緒。
- PASS：5 項隔離 PostgreSQL 完整 SQL 安裝、重跑、原文狀態保留與 RLS 檢查。
- PASS：真實 Auth 設定 API 接受提供的公開 Key。
- BLOCKED：雲端 Schema／Seed／Storage 尚未套用，管理者與 CRUD 尚無法驗收。

沒有修改其他研究專案、建立付費服務、改變通知收件者或啟用外部寄信排程。
