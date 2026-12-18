# Larina Portfolio V2

保留 Flask / Jinja / JSON / Vanilla JavaScript。GitHub Pages 僅提供靜態 HTML、CSS、JS 與既有公開素材；不執行 Flask，也不持有管理密鑰。

```mermaid
flowchart LR
  Source[既有公開 JSON / Markdown] --> Build[Flask 靜態建置]
  DB[Supabase PostgreSQL + RLS] -->|匿名公開快照| Build
  Build --> Pages[GitHub Pages]
  Pages -->|真實 Auth Session| Studio[Larina Studio]
  Studio -->|管理員 RLS| DB
  Pages --> Edge[Edge Functions]
  Edge --> DB
  Edge --> Storage[私人 Storage / 短效簽署 URL]
  Edge --> Email[Resend]
```

- `content_items` 共用雙語標題、摘要、區塊正文、發布狀態與權限。`kind` 區分文章、作品、研究、發表、構想、里程碑、技能、興趣與履歷，避免重複九套表格。
- `data` 保存既有案例的完整結構。種子資料先合併原有補充資料，再匯入；舊 JSON 與 14 個作品網址均保留。
- 私人構想規劃在 `idea_private_details`；密碼雜湊在不公開的 `private.article_secrets`；來信及寄信紀錄只允許管理員讀取。
- `cms.py` 與 `sync_public_content.py` 只接受匿名可讀、到期的公開內容。公開建置不使用 Service Role Key。管理備份不會作為公開快照使用。
- Journal 與 Ideas 在瀏覽器直接讀取最新公開資料。原有作品案例、研究頁、履歷、SEO 與社群卡片由 GitHub Actions 重新建置；Studio 可排入重建並提供 Actions 進度，排入不等於部署完成。
- `/journal/article/?slug=...`、`/ideas/view/?slug=...` 可供新內容及 Unlisted 分享。公開內容另產生有固定 Metadata 的靜態深連結。泛用閱讀頁與 `/admin/` 不加入 Sitemap。
- 狀態 `draft/scheduled/published/archived` 與 `public/unlisted/password_protected/private` 分離。排程內容到期後由資料庫讀取條件自動開放，無須公開草稿。SEO 靜態頁在下次重建後更新。

先前版本的系統說明仍保留於 `SYSTEM_ARCHITECTURE.md`；本文件描述此次 V2 的資料庫與管理功能。
