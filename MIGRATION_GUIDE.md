# 內容遷移與回復

基準版本 `62592aa`；來源與素材 SHA-256、44 個既有路由探測及 22 個有效外部 URL 記錄於 `reports/v2-baseline.json`。來源盤點當時 22 個 URL 均回應 200；這不代表外部服務永久可用或授予再發布權。

既有資料：14 個公開作品、7 個研究方向、1 個學術紀錄、6 個歷程、3 篇公開筆記。所有原始資料與素材保留。四項新構想均標為 Idea／未來規劃。未新增不實的學術狀態或研究數據。

```powershell
.\.venv\Scripts\python.exe scripts/seed_v2.py
```

此命令產生公開唯讀資料及 `supabase/seeds/portfolio.sql`；不連接資料庫。匯入 SQL 使用穩定 UUID 與 `(kind,slug)` 唯一鍵，遇到原有項目跳過，避免覆寫與重複匯入。

第一次設定時依序執行 Migration、Seed、管理員初始化。先在專用空白專案或 staging 驗證數量與原始連結，再把該專案的 URL/Publishable Key 設入 GitHub Actions。不要對不明資料庫執行 reset 或清空資料。

`sync_public_content.py` 使用 Publishable Key 分頁讀取公開資料，失敗即停止建置；不以舊公開內容掩蓋新的權限或服務錯誤。無 Supabase 設定時才使用原有唯讀公開內容。

Studio 可匯出 JSON 與 Markdown。私人內容與來信須明確勾選；Session、管理密鑰與密碼雜湊不匯出。媒體備份目前包含 metadata，原始檔案請另由 Storage 下載與備份。

還原採「預覽 → 核對 → 插入缺少資料」，不自動覆寫現有列。使用 `scripts/restore_backup.py` 預覽筆數；對內容套用前需重新驗證管理員並確認。密碼文章回復為私人草稿並重新設定密碼；私人附件需另外回復。來信與完整資料庫災難回復使用 Supabase 的資料庫備份流程，不開放瀏覽器任意插入來信。

網站程式回復：保留升級分支，將正式發布的 Git commit 回復到既有基準或已驗證的階段，再重跑 Pages workflow。不要刪除外部資料庫來回復視覺程式；資料庫回復先做備份、差異預覽與獨立專案演練。

已公開內容可能已被下載或快取。從 public 改為 private 後，API 會立即拒絕；靜態檔、搜尋索引、舊 Garden 別名與 Metadata 必須等成功重建後才從網站移除。重新建置前不要把已公開過的內容視為已全面撤回；GitHub 歷史與外部快取也不可能以 RLS 消除。
