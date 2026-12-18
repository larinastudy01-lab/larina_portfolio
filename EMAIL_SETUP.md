# 郵件設定與私人收件匣

目前尚未建立郵件供應商、驗證寄件網域或設定寄送 Secrets。聯絡表單、通知、回覆的真實雲端寄送均待設定，未寄出任何測試信。

1. 在 Resend 驗證自己的寄件網域，完成所需 DNS，取得具寄信權限的 API Key。寄件者使用已驗證網域，例如 `Portfolio <contact@your-domain.example>`；勿冒用訪客地址。參考 [Resend Send Email](https://resend.com/docs/api-reference/emails/send-email)。
2. 在 Supabase Edge Secrets 設定：

| Secret | 設定 |
| --- | --- |
| `RESEND_API_KEY` | Resend 的寄信 Key |
| `MAIL_FROM` | 已驗證網域的寄件者 |
| `NOTIFICATION_TO` | 使用者指定的唯一通知收件信箱，只能一個地址 |
| `RATE_LIMIT_SECRET` | 至少 32 個隨機字元 |
| `ALLOWED_ORIGINS` | 正式網站 Origin，測試時明確加本機 Origin |

使用者的實際通知地址只放入 Secrets；不要將管理員私人信箱寫入公開前端或設定檔。通知程式只傳單一 `to` 陣列，不建立 CC/BCC，也不接受訪客提供通知收件者。回覆則由私人來信資料庫的寄件地址決定，不能由 API 任意指定第三方。

3. 建立自己的有效測試來信。送出會先儲存私人資料庫，再呼叫郵件服務。資料庫收件成功與通知成功是不同狀態；沒有郵件 Key 時只會顯示「已收件，通知未完成」。
4. 登入 Studio → 私人收件匣，確認來信、通知紀錄、標為已讀、重要、封存與搜尋。
5. 回覆前按預覽，確認寄件者、收件者、主旨與完整內容；再確認寄送。供應商接受後才記錄 `sent`，這代表已送交服務，最終投遞仍應查供應商紀錄。未設定時寄送按鈕停用。
6. 用無效 Email、空白、重複 idempotency key、Honeypot 與頻繁請求驗證拒絕行為。測試僅寄給管理員自己的測試地址，勿使用無關第三方。

預設防護：伺服器欄位檢查、長度限制、Honeypot、最短填寫時間、以雜湊 IP／Email 範圍計數的資料庫 Rate Limit、重複請求鍵、Resend Idempotency-Key。若另設 `TURNSTILE_SECRET_KEY`，也必須完成對應前端 CAPTCHA 整合後才啟用該 Secret。

來信預設最多保存 12 個月，由管理員定期審閱並刪除過期資料；目前未建立外部定期刪除排程。私人收件與紀錄不提供匿名 API 或公開匯出。
