# GitHub Pages 部署

保留原 Repository 與 `.github/workflows/pages.yml`，不改用其他網站平台。`main` 的 push 或手動 `workflow_dispatch` 會測試、取得匿名公開快照、匯出 `_site/`、驗證連結，再部署 Pages。

本機：

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe verify.py
.\.venv\Scripts\python.exe -m unittest discover -s tests
.\.venv\Scripts\python.exe build_pages.py --base-url https://larinastudy01-lab.github.io/larina_portfolio
.\.venv\Scripts\python.exe scripts/serve_preview.py
```

預覽為 `http://127.0.0.1:5070/larina_portfolio/home/`，管理入口為同一前綴的 `/admin/`。Flask 開發環境則用 `python app.py` 與 `http://127.0.0.1:5000/home/`。

正式網址保留：`https://larinastudy01-lab.github.io/larina_portfolio/home/`；根目錄現在直接顯示作品集，原插畫入口保留於 `/welcome/`。既有作品、Lab、Garden、CV 等連結保留。首頁、文章／構想列表、固定 slug、404、Base Path 與圖片均由建置檢查。

Supabase 尚未建立時可部署唯讀公開網站，Studio 登入與聯絡送出停用。設定後在 GitHub Variables 加 `SUPABASE_URL`，Secrets 加 `SUPABASE_PUBLISHABLE_KEY`；失敗的 CMS 同步會阻止建置。

若要在 Studio 觸發重建，Edge Secrets 另設：

- `GITHUB_REPOSITORY=larinastudy01-lab/larina_portfolio`
- `GITHUB_TOKEN`：只授予此 Repository 的 Actions write、必要的 metadata read；勿放入前端。

排入重建只代表 GitHub 接受請求，須到 Actions 確認 deploy succeeded。固定文章 URL 的標題、摘要、Canonical、Open Graph 在建置階段生成；JavaScript 動態內容不保證外部爬蟲與社群即時擷取。Unlisted／受保護內容使用不收錄的泛用閱讀頁。

此次開發是否已推送／發布，以最終交付與 `TEST_REPORT.md` 為準；本機建置成功不能視為遠端網站已更新。

## 回復舊網站

升級前基準為 `62592aa`。先保留未提交的工作，建立回復分支並查看提交清單。若 V2 以單一 merge commit 合併，可在回復分支執行 `git revert -m 1 <V2-merge-commit>`；若保留本分支的線性提交，使用以下方式建立反向變更，再檢查與建置：

```powershell
git switch -c rollback/portfolio-v1
git log --oneline 62592aa..feature/larina-portfolio-v2
git revert --no-commit 62592aa..feature/larina-portfolio-v2
git diff --cached
git commit -m "revert: restore portfolio before V2"
```

回復分支需經正常合併／Pages workflow 才影響正式站；本機切換舊版本不會自動部署。不要同時 reset 或刪除 Supabase 資料庫。資料庫另採備份、差異預覽與專用測試專案演練，見 `MIGRATION_GUIDE.md`。
