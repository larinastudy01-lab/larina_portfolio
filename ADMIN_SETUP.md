# Larina Studio 管理員設定

入口：`/larina_portfolio/admin/`。尚未設定 Supabase 時，登入按鈕停用；沒有本機假管理員或假儲存模式。

1. 在專用 Supabase Dashboard → Authentication → Users 建立並確認管理員帳號。不要開放公開註冊。
2. 在該專案 SQL Editor 執行以下一次性初始化；Email 請替換成實際管理員 Email，不能把通知收件信箱自動視為管理員。

```sql
insert into public.admin_roles(user_id)
select id from auth.users where email = '<實際管理員 Email>'
on conflict(user_id) do update set active = true;
```

3. 確認只影響預期的一筆帳號，使用網站登入。一般已登入帳號仍不具管理權限。
4. 文章先填 slug、至少一種語言的標題；編輯器支援區塊、行內粗體／斜體／底線、Markdown、圖片、PDF、影片、公式與程式碼。草稿停止輸入後自動儲存至資料庫。其他發布狀態需手動儲存。
5. 發布狀態與瀏覽權限獨立設定。發布或排程須填發布時間。密碼文章須先建立草稿並設定至少 10 字元的伺服器密碼；正文與雜湊不放入公開 JS。
6. 未翻譯正文保留原文並標示。構想的私人規劃只填在「私人規劃」欄位，不要填入公開摘要或 JSON。
7. 原有案例細節在「結構化資料」保留，常用欄位另有輸入框。新增作品預設私人草稿；研究發表的學術狀態請依真實紀錄填寫。
8. 儲存資料庫後，公開 Journal/Ideas 可讀到新資料；原有頁面與 SEO 請按「重建公開網站」，到 Actions 確認完成。若重建失敗，介面不會顯示已部署。

Unlisted／密碼文章使用 `/larina_portfolio/journal/article/?slug=<文章代號>` 分享；構想使用 `/larina_portfolio/ideas/view/?slug=<構想代號>`。公開固定 slug 深連結在重建後產生。Unlisted 只是取消列出，知道網址仍能閱讀。

Session 存於目前分頁的 sessionStorage，操作前檢查到期並透過 Auth 刷新。閒置 30 分鐘需重新登入；登出會呼叫伺服器撤銷，網路失敗時明確區分本機清除與伺服器撤銷。管理員密碼可透過 Supabase 帳號管理流程重設。

帳號與安全頁提供 TOTP 設定。掃描驗證器 QR Code，輸入六位代碼並按「驗證並強制啟用」後，`admin_roles.require_mfa` 會要求 JWT 的 `aal2`；之後登入須填驗證碼，只有第一因素的 Token 不能讀寫管理資料。請先妥善保存驗證器備份。若遺失因素，由專案擁有人在 Supabase Dashboard 核對身分並處理因素／安全復原，勿新增公開恢復權限的 API。

MFA 的 PostgreSQL 權限邊界已於隔離測試驗證；真實 Auth QR、挑戰與 Session 升級仍須在專用 Supabase 專案完成雲端驗收。不要只把隱藏網址當作權限保護。
