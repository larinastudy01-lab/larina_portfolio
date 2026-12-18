# 安全邊界

- Auth 身分由 Supabase 伺服器驗證；`admin_roles` 不能被匿名或一般登入者寫入。`is_admin()` 以 Auth UID 查資料庫，不採信前端 role。
- 所有應用資料表開啟 RLS。私人收件、寄信紀錄、修訂、構想規劃與稽核紀錄僅管理員可讀。服務專用密碼驗證與 Rate Limit RPC 不授權公開或一般登入者執行。
- 公開查詢只允許到期的公開內容；Unlisted 僅經明確 slug 的 RPC 讀取，不能視為機密保護。密碼文章透過 Edge Rate Limit 與 PostgreSQL bcrypt 驗證，未解鎖正文不送到前端。
- HTML 與不安全 URL 不作為內容執行。區塊以 DOM/textContent 建構，SSR 以 escape 產生；KaTeX 設 `trust:false`、展開上限；YouTube 僅接受 11 碼 ID，經訪客點擊才載入。
- 私人附件在私有桶，內容檢查成功後只簽署同一文章的已登記路徑，10 分鐘到期。公開桶素材需管理員明確確認。上傳限制 MIME、檔案大小、客戶端 magic bytes；管理員以外沒有上傳權限。
- Edge CORS 採精確 Origin 清單；私人端點同時驗證 JWT 與管理員。錯誤不回傳供應商細節、SQL、密碼或 Token。記錄管理操作，避免平台日誌收錄來信正文。
- `.env*`、本機 Session 與 Supabase CLI 暫存不進 Git。公開建置只接受現代 Publishable Key；Service Role、Resend Key、GitHub Token 僅在 Edge Secrets。

本機已以實際 PostgreSQL WASM + pgcrypto 執行 Migration、重複 Seed、匿名／一般登入者／管理員／服務角色、RLS、私人資料隔離、密碼驗證與計數限制。詳見 `reports/v2-database.json`。此測試的 Auth schema 與 Storage 表為隔離測試夾具，未驗證 Supabase 雲端閘道、真實 Session、Storage HTTP 下載或 Resend 投遞。

雲端上線前驗收：匿名查全部表、猜測 UUID、RPC 直接存取、一般帳號權限提升、私人 Storage URL、錯誤密碼與第六次嘗試、跨 Origin、過期 Session、多人同時編輯、同一請求重試、郵件失敗後重試、公開改私人後重建與快取。請只用專用測試資料，勿破壞正式內容。

靜態撤稿與快取限制、備份及回復流程見 `MIGRATION_GUIDE.md`。不聲稱已公開過的資料可以透過更改 RLS 從外部快取消失。
