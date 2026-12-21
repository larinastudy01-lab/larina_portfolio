# 專用 Supabase 驗證證據

- `readiness.json`：最新真實公開 API、原文欄位及匿名讀取檢查；管理者驗收另列 BLOCKED。
- `anonymous-permissions.json`：6 項真實 API 拒絕測試，未對既有文章操作，也未寄信或建立帳號。
- `signup-status.json`：較早 `disable_signup=false`、本人確認與最新 `true` 的狀態紀錄。
- `preview-browser.json`、`preview-login-*.png`：真實雲端資料的本機靜態預覽，14 項檢查。
- `local-checks.json`：已執行的本機 CI、SQL 與雲端驗證範圍。
- `ci-checks.txt`：正式 Actions 的公開快照、測試、路由、翻譯與靜態匯出結果。
- `actions-deployment.json`、`formal-browser.json`、`formal-login-*.png`：正式部署收據及正式站驗證。

歷史診斷保留：`preflight.json` 為本人執行 SQL 前的缺少 Schema 狀態；`readiness-after-sql.json` 的原文比對當時將缺少的封面與資料庫空字串誤判為不同，後續已修正比較規則；`ci-before-scope-fix.txt` 顯示修正 Journal 範圍前路由降為 16 個，最終已恢復 30 個。這些檔案不代表目前狀態。

沒有真實管理者 Session 的項目不標示 PASS。隔離 PostgreSQL、HTTP fixture 與真實 Supabase 結果分開記錄。
