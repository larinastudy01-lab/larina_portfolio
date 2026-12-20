# V8.0 Journal Studio 後端設定

目前沒有提供專用 Supabase URL、Publishable Key 或管理者帳號。本次只建立程式、遷移與本機驗證；**未建立雲端專案、未執行雲端 Migration，也沒有啟用付費服務**。公開三篇文章可先離線閱讀，後台會顯示尚未連線。

## 1. 建立獨立專案

請在 Supabase 建立專用的 Larina Portfolio 專案，勿使用 EF Forest、OneDay 或其他研究專案。選擇免費方案即可先評估。

依 2026-12-20 查閱的[官方方案](https://supabase.com/pricing)，Free 列有 500 MB 資料庫、1 GB 檔案儲存、5 GB egress、兩個活躍專案上限，以及閒置一週後暫停。圖片量、傳輸與登入郵件另受服務限制；以操作當日 Dashboard 與官方方案為準，不需要為本任務升級。

## 2. 套用資料庫與 RLS

新專案依序在 SQL Editor 執行：

1. `supabase/migrations/202612180001_portfolio.sql`
2. `supabase/migrations/202612180002_mfa.sql`
3. `supabase/migrations/202612180003_home_editorial.sql`
4. `supabase/migrations/202612200001_journal_studio.sql`
5. **先執行** `supabase/seeds/journal_v8.sql`。
6. 如需既有 V2 管理模組資料，再執行 `supabase/seeds/portfolio.sql`。

已有前三份 Migration 的**專用作品集資料庫**只需第 4 份。先備份並確認既有 schema；不要在其他專案執行。Seed 使用穩定 ID／Slug 與 `ON CONFLICT DO NOTHING`，不覆寫既有文章或公開狀態。既有 V2 文章若已被管理者修改，請透過編輯器比較 `data/journal_seed.json`，不要直接用 Seed 覆寫。

也可使用 Supabase CLI，確認連結的是專用專案後，先 dry run，再依所安裝 CLI 的[官方 db push 說明](https://supabase.com/docs/reference/cli/supabase-db-push)執行。`supabase/config.toml` 已將 V8 Seed 排在舊 Seed 前面。

沿用 `content_items`（文章）、`taxonomy`（分類／標籤）、`admin_roles`（受保護角色）與 `article_revisions`，新增 `journal_working_copies` 與 `journal_media`。沒有為相同目的再建立第二套 articles／profiles。

## 3. 建立管理者帳號

1. 在 Authentication → Users 建立本人管理帳號，依服務方式完成 Email 確認並設定密碼。
2. 在 Authentication 設定關閉公開註冊。`config.toml` 只管本機設定，遠端 Dashboard 也要確認。
3. 複製該使用者的 UUID，在 SQL Editor 執行：

```sql
insert into public.admin_roles(user_id, active)
values ('替換為該帳號的 UUID'::uuid, true)
on conflict(user_id) do update set active = true;
```

角色表沒有讓一般使用者自行新增或提升權限的政策。不要把密碼寫進 SQL 檔、GitHub、前端或聊天。

既有 `/admin/` 的「帳號與安全」可設定 TOTP；啟用後 V8 登入亦支援六位驗證碼。完整 MFA 操作見 [原管理員設定](../ADMIN_SETUP.md)。

## 4. 忘記密碼與 Email

本版提供 Email＋密碼登入、MFA 與驗證碼重設密碼，不提供公開註冊。

在 Authentication → Email Templates → Reset Password，將內文包含的驗證碼設為：

```html
<p>你的密碼重設驗證碼：{{ .Token }}</p>
<p>請回到 Little Journal Studio 的忘記密碼視窗輸入。</p>
```

此流程使用 recovery OTP，沒有把 Session 權杖放進網站 Hash。設好 Site URL 為 `https://larinastudy01-lab.github.io/larina_portfolio/home/`。郵件供應商、限流及寄件人需在 Supabase 依[官方 Auth 文件](https://supabase.com/docs/guides/auth/passwords)設定並實測。未設定可先以 Dashboard 建立帳號、密碼登入；不可宣稱重設信已成功送達。

管理者 Email 必須由本人選定；自動化通知的唯一收件者偏好 `larina.study02@gmail.com` 不會自動授予管理角色。若另啟用既有自動化通知服務，`NOTIFICATION_TO` 仍僅能設該地址，CC／BCC 空白。本次沒有修改任何外部排程或郵件投遞設定。

## 5. 前端公開設定與部署

GitHub Repository → Settings → Secrets and variables → Actions：

| 類別 | 名稱 | 內容 |
| --- | --- | --- |
| Variable | `SUPABASE_URL` | 專用 `https://<ref>.supabase.co` |
| Secret | `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` 公開金鑰 |

只接受現代 Publishable Key，避免誤放可繞過 RLS 的 Service Role／Secret Key。Publishable Key 最終會出現在公開網站，因此權限必須由 RLS 保護。

設定後重跑既有 **Deploy portfolio to GitHub Pages** workflow。這是首次連線需要的部署；之後新增、編輯、發布 Journal 文章不必重新部署。

若部署因後端錯誤失敗，舊的公開版本會繼續服務；須先修正 Migration／權限，不能將失敗稱為已部署成功。網站保留原 `/home/`。

本機環境變數範例：

```powershell
$env:SUPABASE_URL='https://<專用-ref>.supabase.co'
$env:SUPABASE_PUBLISHABLE_KEY='sb_publishable_<公開金鑰>'
.\.venv\Scripts\python.exe app.py
```

程式不會自動讀 `.env`。不要設定私人 Key 當作公開建置輸入。

## 6. 媒體與權限

Migration 建立 **private** 的 `journal-media` bucket，允許 JPEG／PNG／WebP，上限 5 MB。前端上傳前會解碼、縮圖並轉 WebP。

- 管理者可上傳、讀取及刪除未使用圖片；一般登入者不可上傳。
- 匿名只能讀取已公開文章引用的媒體 metadata，並簽發該圖片的短效 URL。
- 私人文章、草稿、工作草稿、修訂與非公開分類標籤不對匿名開放。
- 不搬到 public bucket，也不把 Blob URL 或有期限的 Signed URL 當作永久圖片來源。文章儲存穩定媒體 ID，閱讀時重新簽名。
- 下架後新讀取立即受 RLS 限制，但已簽發 URL 最多仍有效 300 秒；已下載內容與 Git 歷史不能收回。

不要將 `journal-media` 改成 public。依[官方 Storage 存取控制](https://supabase.com/docs/guides/storage/security/access-control)，public bucket 的公開檔案下載不受 RLS 保護。

## 7. 原文遷移與備份

新資料庫先執行 `journal_v8.sql` 即可保留 V7.3 的摘要、分類／標籤、日期，以及舊 Repository 的較長正文與參考資料。原英文正文保留，不捏造中文長文。

本機舊文章需要本人在原瀏覽器匯出，再透過 Studio Settings 預覽匯入。匯入依 ID／Slug 跳過重複，預設私人草稿，不自動公開；舊 LocalStorage 不會清除。JSON 備份不包含圖片二進位檔，請另外備份 Storage。完整操作見 [使用指南](JOURNAL_STUDIO_GUIDE.md)。

## 8. 雲端啟用後驗收（目前 BLOCKED）

| 實際操作 | 應確認 |
| --- | --- |
| 本人登入、MFA、登出、忘記密碼 | Auth 正確、登出後工作室清空、郵件真正收到 |
| 一般登入者／匿名存取 | 不能寫文章、不能讀草稿／私人文章、不能提升角色 |
| 上傳草稿圖片 | 匿名不能取得該圖片或簽名 |
| 發布後再下架 | 發布可讀，撤稿後新讀取遭拒；留意舊簽名期限 |
| A 裝置自動儲存，B 裝置重開 | 讀到相同工作草稿與圖片 |
| A／B 同時修改 | 舊版本更新被拒，原文可匯出 |
| 編輯、預覽、發布、下架、私人、刪除 | 狀態與實際訪客權限一致 |
| 分類標籤合併、媒體使用檢查 | 文章及工作草稿同步，引用中圖片不可刪 |

本機 PostgreSQL 與 HTTP fixture 測試不等同上述雲端驗收。需要真實 URL／Key、帳號、瀏覽器裝置與服務設定後才能將 BLOCKED 改為 PASS。
