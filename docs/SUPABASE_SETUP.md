# V8.1｜Supabase 正式設定教學

首次啟用需先完成專用資料庫、RLS、Storage 與管理帳號，再填寫一份公開設定檔的兩個值。未設定時網站保留三篇公開原文，登入表單會顯示缺少設定並停用登入；沒有模擬登入、上傳或發布。本人已提供專案公開設定，本次雲端實測及剩餘操作見 [正式啟用進度](SUPABASE_ACTIVATION_STATUS.md)。

正式網站：<https://larinastudy01-lab.github.io/larina_portfolio/home/>。

## 1. 建立專用專案

開啟 [Supabase Dashboard](https://supabase.com/dashboard)，選擇本人的 Organization，建立獨立的 `Larina Portfolio` 專案，選擇合適地區及 Free 方案。不要使用蒐秘蜜、OneDay 或其他研究資料庫。資料庫密碼由本人保存在密碼管理器，不要貼到前端、Git 或聊天。

不需要升級付費方案。依 Dashboard 及[官方方案](https://supabase.com/pricing)檢查資料庫、圖片儲存、傳輸、郵件與閒置暫停限制。預期專案可用，能開啟 SQL Editor、Authentication 與 Storage。

## 2. 取得 Project URL

在專案的 **Connect** 面板複製 Project URL，形式為 `https://你的專案-ref.supabase.co`。不是 Dashboard 網址，也不是資料庫連線字串。本版驗證接受 Supabase 託管的 HTTPS 專案網址。

## 3. 取得 Publishable Key

在 **Connect** 或 **Settings → API Keys → Publishable and secret API keys** 取得 `sb_publishable_...`。既有 Anon JWT 專案請先產生現代公開金鑰，本版避免接收可能混入 Service Role 的 JWT。

不要複製 `sb_secret_...`、Service Role、資料庫密碼或 GitHub Token。[官方 API Keys 說明](https://supabase.com/docs/guides/getting-started/api-keys)說明公開 Key 與使用者身分的差異；權限仍由 Auth 及 RLS 決定。

## 4. 一次執行完整 SQL

新專案使用 [`supabase/journal_studio_setup.sql`](../supabase/journal_studio_setup.sql)：

1. 在 Repository 開啟該檔，選 **Raw**，複製完整內容。
2. 在專用專案的 **SQL Editor → New query** 貼上。
3. 再次確認選的是 `Larina Portfolio`，按 **Run**。
4. 預期沒有錯誤；Table Editor 出現 `content_items`、`taxonomy`、`admin_roles`、`article_revisions`、`journal_working_copies`、`journal_media` 等表。

整份檔案在一個交易中執行，失敗會回滾；`portfolio_schema_migrations` 記錄已套用版本，整份可以重跑。它整合原本四份 Migration 及三篇原文 Seed，沒有另建重複系統。Seed 依唯一 `(kind, slug)` 跳過既有文章，不覆寫修改內容或公開狀態。

可在 SQL Editor 確認三篇文章：

```sql
select slug, title, status, visibility
from public.content_items
where kind = 'article'
order by published_at;
```

SQL Editor 使用資料庫管理角色，能讀到資料不代表匿名 API 也有相同權限。

**已有 V8 Schema 的資料庫**不要直接使用新專案完整檔。若既有 Schema 沒有本版紀錄，完整檔會拒絕並回滾。先備份、對照 `supabase/migrations/`，只執行尚未安裝的 Migration。不要偽造紀錄、刪表或清除資料。

CLI 使用者仍可依序套用四份原 Migration，再先匯入 `supabase/seeds/journal_v8.sql`；如需 V2 其他模組才再執行 `portfolio.sql`。完整檔與 CLI 路徑擇一，避免重跑已套用的原始 Migration。修改來源 SQL 後，用 `python scripts/build_journal_setup.py` 更新完整檔。

## 5. 建立管理者帳號

到 **Authentication → Users** 使用建立使用者功能，填入本人決定的 Email 與強密碼，依 Dashboard 選項完成 Email 確認。帳號不會因為 Email 名稱而自動取得角色。

在 Auth 註冊設定關閉公開註冊（Allow new users to sign up）。Repository 的 `supabase/config.toml` 只管本機 CLI，遠端也要自行檢查。預期 Users 出現本人帳號，複製該列的 **User UID／UUID**。

## 6. 授予管理者權限

在 SQL Editor 執行，只替換 UUID：

```sql
insert into public.admin_roles(user_id, active)
values ('替換為本人 Auth User UUID'::uuid, true)
on conflict(user_id) do update set active = true;
```

預期 `admin_roles` 有本人 UUID 且 `active=true`。不要填 Email 或密碼。一般登入者不能自行新增／修改角色。

既有 `/admin/` 的帳號設定可啟用 TOTP，Little Journal Studio 支援後續六位驗證器代碼，詳見 [ADMIN_SETUP.md](../ADMIN_SETUP.md)。

## 7. 設定 Auth 網址及重設信

在 **Authentication → URL Configuration** 將 Site URL 設為：

```text
https://larinastudy01-lab.github.io/larina_portfolio/home/
```

Redirect URLs 加入上述完整 `/home/` 網址及 `https://larinastudy01-lab.github.io/larina_portfolio/admin/`，不必開放廣泛萬用字元。

本版使用 recovery OTP：回到網站輸入驗證碼，不把登入權杖放進網站 Hash。在 **Authentication → Email Templates → Reset Password** 的內文加入：

```html
<p>你的 Little Journal Studio 密碼重設驗證碼：{{ .Token }}</p>
<p>請回到原網站的忘記密碼視窗輸入。</p>
```

實際寄送受郵件供應商、收件者與限流設定影響，參考[官方密碼與重設文件](https://supabase.com/docs/guides/auth/passwords)。申請已受理不代表收到信，必須本人檢查收件匣。

## 8. 檢查 Storage Bucket

到 **Storage** 確認完整 SQL 已建立 `journal-media`，且 **Public 關閉**。允許 JPEG／PNG／WebP，上限 5 MB；前端先解碼、縮圖與轉 WebP。

不需再建 `journal-public`／`journal-private`。同一私人桶由文章引用關係及 RLS 管理。文章保存穩定媒體 ID，不保存 Blob URL 或有期限的簽名。

## 9. 檢查 RLS 與 Storage Policies

完整 SQL 已設定 Policies，不要另加「所有人可讀寫」，不要停用 RLS 或將 Bucket 改為 public。

匿名只能讀取到期已發布且公開的文章、相關分類／標籤，以及仍被這類文章引用的圖片。草稿、私人文章、工作草稿、版本紀錄與未公開圖片不對匿名開放。管理者由 `is_admin()` 驗證，引用中的圖片不能刪除。

公開圖片也以短效 Signed URL 讀取；下架後不能簽發新連結，已簽發連結最多仍有效 300 秒。已下載內容不能收回。參考[官方 Storage 存取控制](https://supabase.com/docs/guides/storage/security/access-control)。

## 10. 填寫唯一公開設定檔並部署

只編輯 [`static/config/supabase.json`](../static/config/supabase.json) 的兩個值：

```json
{
  "url": "https://你的專案-ref.supabase.co",
  "publishableKey": "sb_publishable_你的公開金鑰"
}
```

保留合法 JSON 的雙引號及逗號，不要加註解。設定檔會公開，絕不能填私人金鑰。

可在 GitHub 開啟此檔 → Edit → 修改 → Commit changes 至 `main`。既有 **Deploy portfolio to GitHub Pages** 自動重建並部署；等 Actions 成功後重新整理正式網站。不是在 LocalStorage 填設定。

同一 REST/Auth Client 只初始化一次，不依賴外部 Supabase SDK CDN。`window.LARINA_SUPABASE_CONFIG` 及 HTML 的 `cms-config` 是建置產物，來源都是同一 JSON，不需分別設定。

舊環境輸入 `SUPABASE_URL`／`SUPABASE_PUBLISHABLE_KEY` 僅在 JSON 兩欄都空白時備援，新設定建議只用 JSON。程式不自動讀 `.env`。缺少一欄會停用登入並指出缺項，私人 Key 會被建置拒絕。

完成 SQL、帳號及設定後，首次需要一次網站部署。之後文章儲存、圖片上傳與發布直接寫入 Supabase，不需修改 HTML 或重跑 Actions。

這次專用連線只管理 Journal。建置快照標示 `scope=journal`，只包含已到發布時間的公開文章；其餘作品、個人介紹、經歷與其他頁面沿用 Repository 原資料。空的 Journal 不會恢復下架文章，也不會刪除原有 14 個作品路由。

## 11. 確認原文與舊本機資料

公開頁應由資料庫讀取三篇原文：從總分之外理解行為、探索需要可追溯的證據、檢索只是回答的一部分。保留原摘要、較長英文正文、日期、分類、標籤與參考資料。

V8 六個分類已加入，舊版一般分類也保留，管理者可刪除未使用項目。公開端的動態分類／標籤只讀取與公開文章相關的資料。

個人 LocalStorage 的其他文章需在原裝置、原瀏覽器、同一網址操作 Settings 匯出／預覽匯入。依 ID／Slug 去重，預設私人草稿，不清除舊資料。JSON 不含圖片二進位檔，Storage 請另行備份。

## 12. 實測登入、Session 與密碼重設

點 Footer「···」應直接顯示 Email、密碼、顯示密碼、登入、忘記密碼與關閉按鈕。連線設定完成後登入按鈕可用。

先測錯誤密碼有可重試的錯誤，再以本人帳號登入，確認 Dashboard 的真實數量。用沒有 `admin_roles` 的一般帳號確認不能進入。重新整理會經 Auth 及角色檢查恢復目前分頁 Session；登出後管理區清空。

Session 只保留於目前分頁的 SessionStorage，依專案 URL 分開，閒置 30 分鐘到期。手機、平板、其他瀏覽器需各自登入。由 V8 更新後請重新登入。

忘記密碼必須確認信件真正收到，再輸入郵件驗證碼及至少 12 字元的新密碼。重設不會自動授予管理角色。

## 13. 實測文章與圖片

先建立測試草稿，填標題、摘要及正文，等待自動儲存；在另一個授權 Session 確認可讀。上傳、設定封面並插入正文，此時匿名視窗不得讀取草稿或圖片。

確認後發布，匿名重新整理應可讀，不需重新部署。編輯已發布文章時，自動儲存只更新工作草稿，手動確認發布前訪客仍見舊版本。再測下架、私人與刪除。圖片被其他文章引用時不可刪除。

儲存失敗時原文應仍在編輯器，先匯出再重試。登入到期時可由 Footer 重新登入，將保留的內容存為工作草稿。兩台裝置同時修改會以 `updated_at` 拒絕舊版本，請先匯出比較，不要直接覆寫。

## 14. 跨裝置驗收及目前狀態

| 操作 | 應確認 |
| --- | --- |
| 電腦建立草稿，手機／平板登入 | 相同文章與工作草稿可繼續編輯 |
| 手機儲存，電腦重新開啟 | 取得新內容、封面及修改時間 |
| 兩台同時修改 | 舊版本儲存被拒，不無提示覆寫 |
| 私人文與圖片 | 匿名、一般登入者及直接 API 都不能讀／寫 |
| 發布／下架 | 訪客更新，不回退到離線舊文 |
| 登出／密碼重設 | Session 清除，郵件實際收到 |

真實雲端驗收在 Schema、RLS、Storage 與管理帳號都完成前維持 **BLOCKED**，本次實測狀態見 [正式啟用進度](SUPABASE_ACTIVATION_STATUS.md)。隔離 PostgreSQL 與 HTTP fixture 只驗證 SQL、介面、請求及失敗處理，不等同雲端成功。完成設定並實際操作後才能改為 PASS。

通知唯一收件者仍為 `larina.study02@gmail.com`，CC／BCC 空白；這不會自動成為管理者帳號。本次沒有修改外部通知排程，也沒有啟用聯絡表單寄送服務。
