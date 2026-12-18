# Supabase 設定

目前尚無專用 Supabase 專案，未執行任何雲端 Migration。請建立獨立的 **Larina Portfolio** 專案，勿選擇其他研究資料庫。

1. 在 Supabase 建立專案，記下 project ref、Project URL、現代 `sb_publishable_...` Key。
2. 安裝 Supabase CLI 並登入。先確認 CLI 顯示的目標專案，使用 [官方 CLI 說明](https://supabase.com/docs/reference/cli/supabase-db-push) 選擇版本對應參數。
3. 在專案根目錄連結新專案，再預覽與執行遷移。CLI v3 用 `--remote`；舊版使用 `--linked`。以下是 v3 範例：

```powershell
supabase login
supabase link --project-ref <專用專案-ref>
supabase db push --remote --include-seed --dry-run
supabase db push --remote --include-seed
```

Migration 一次建立資料表、索引、觸發器、RLS、RPC 及兩個儲存桶。`supabase/seeds/portfolio.sql` 使用穩定 UUID 與 `ON CONFLICT DO NOTHING`，重跑不覆寫管理員已編輯的資料。

4. 依 `ADMIN_SETUP.md` 建立管理員並關閉 Dashboard 的公開註冊。`config.toml` 的 Auth 設定是本機設定；遠端 Dashboard 也必須確認關閉註冊。
5. 設定 Edge Secrets（只放在 Supabase，或未追蹤的 `tmp/edge.env`）：`ALLOWED_ORIGINS`、至少 32 個隨機字元的 `RATE_LIMIT_SECRET`。正式 Origin 是 `https://larinastudy01-lab.github.io`；本機測試可另外加入 `http://127.0.0.1:5070`，逗號分隔。
6. 部署五個函式：

```powershell
supabase secrets set --env-file tmp/edge.env
supabase functions deploy contact
supabase functions deploy article-access
supabase functions deploy mail-reply
supabase functions deploy publish-site
supabase functions deploy analytics
```

`verify_jwt=false` 是為現代 Publishable Key 與匿名聯絡端點使用；私人函式仍在程式內呼叫 Auth API 驗證 JWT，再查資料庫管理權限。不要移除 `requireAdmin`。

7. GitHub Repository Variables 設 `SUPABASE_URL`；Repository Secrets 設 `SUPABASE_PUBLISHABLE_KEY`。不要放入 Service Role Key。重新執行 Pages workflow。

`portfolio-private` 沒有匿名讀取政策。文章附件使用此桶，通過內容權限後取得 10 分鐘 Signed URL。`portfolio-public` 只放經確認可直接公開的獨立素材。參考 [Supabase Storage 權限](https://supabase.com/docs/guides/storage/security/access-control)。

雲端驗收：以匿名、一般登入者、管理員三種身分重做 `SECURITY.md` 的邊界檢查；實際上傳與短效 URL、跨 Origin、Session 到期也要在此專案驗證。本機 PostgreSQL 測試不等同 Supabase 託管服務驗收。

## 尚缺設定與影響

| 設定 | 存放位置 | 未設定時 |
| --- | --- | --- |
| 專用 Project URL／Publishable Key | GitHub Variables／Secrets；本機環境變數 | Studio、動態內容、聯絡送出停用 |
| 管理員 Email／Auth 帳號與角色 | Supabase Dashboard／SQL 初始化 | 無管理權限；通知信箱不自動成為管理員 |
| `ALLOWED_ORIGINS`／`RATE_LIMIT_SECRET` | Supabase Edge Secrets | 外部呼叫或受限流保護的功能不可用 |
| 寄件網域／`MAIL_FROM`／`RESEND_API_KEY` | Resend DNS 驗證／Edge Secrets | 可先收件，通知與回覆不會宣稱寄送成功 |
| `NOTIFICATION_TO` | Edge Secret；使用已指定的唯一通知地址 | 通知未設定，CC／BCC 保持空白 |
| `GITHUB_TOKEN`／`GITHUB_REPOSITORY` | Edge Secrets，可選 | Studio 無法觸發重建；可手動執行 Actions |
| 正式公開 CV PDF／聯絡信箱 | Studio 公開資料，依本人授權填寫 | 保留列印預覽，不建立空白下載或公開私人信箱 |

本次電腦已在忽略目錄準備 `tmp/portfolio-v2-edge.env.example`，只填指定通知收件者，其餘 Secret 保持空白；不會隨 Git 提交。請複製成 `tmp/edge.env`，填寫後只用 CLI 傳至專用專案。不要貼到聊天或公開 Repository。

本機公開環境變數範例（程式不自動讀取 `.env`）：

```powershell
$env:SUPABASE_URL='https://<專用-ref>.supabase.co'
$env:SUPABASE_PUBLISHABLE_KEY='sb_publishable_<公開金鑰>'
.\.venv\Scripts\python.exe scripts/sync_public_content.py
$env:PORTFOLIO_CMS_SNAPSHOT='tmp/public-cms.json'
.\.venv\Scripts\python.exe app.py
```
