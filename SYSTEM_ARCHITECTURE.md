# System Architecture

保留 Flask/Jinja、JSON、原生 JavaScript 與 GitHub Pages 靜態匯出；不加入 React、Node 後端或新的託管服務。

```mermaid
flowchart LR
  JSON[Public JSON records] --> Adapter[content.py adapters]
  Notes[Explicitly published Markdown] --> Adapter
  Adapter --> Flask[app.py / Jinja]
  Adapter --> Search[Public search documents]
  Flask --> Export[build_pages.py]
  Search --> Export
  Export --> Static[_site: HTML / CSS / JS / JSON]
  Static --> Pages[Existing GitHub Pages workflow]
  Browser[Browser] --> Static
  Browser --> Local[Local preferences and page-only demos]
```

## 資料與模組

| 實體 | 來源／關聯 |
| --- | --- |
| Profile | `data/profile.json`；未提供的 Email、CV、LinkedIn 保持 null |
| Project | `projects.json` 保留既有全文；`project_details.json` 補充分類、技術、狀態及新核心案例 |
| Research | `research.json`，related IDs 連至公開 Project |
| Publication | `publications.json`，project_id 連案例；DOI 未確認則不建立 |
| Skill | `skills.json`，project_ids → 可檢視的案例證據 |
| Experience | `timeline.json`，保留既有跨域時間軸 |
| Note | `content/notes/*.md`，publish + status 雙重檢查、wiki links、tags、references、projects、backlinks |
| Changelog | `changelogs.json`，project_id → 公開版本紀錄 |
| Asset | `assets.json` 追蹤四張公開截圖的來源與日期；原始素材不覆寫 |
| LabExperiment | `templates/lab.html` + `lab.js`，僅頁面記憶體與合成示例 |
| Search | `search_documents()`，由公開 adapter 建立，不爬 filesystem 或私人 vault |

`localization.py` 在回應 HTML 時預先輸出繁體中文，保留 script JSON、code 與語言獨立的篩選值，避免預設語言的初次版面位移。`i18n.js` 負責前端可逆切換。

`studio.js` 管理導航、偏好、dialog、搜尋、模式、引用及共用行為。`explorer.js`、`universe.js`、`lab.js` 依路由載入。既有影音／文件預覽保留在 `previews.js`。舊裝飾腳本保留檔案但不再全站載入。

## 路由與部署

保留 `/` 互動入口、`/home/`、`/projects/`、`/projects/<id>/`、`/publications/`、`/journey/`、`/contact/`。新增 `/works/`、`/lab/`、`/garden/`、`/garden/<id>/`、`/cv/`、`/now/`。本機同時支援無尾斜線 URL。`/projects/` canonical 指向 `/works/`。

建置依指定 base URL 改寫資源、站內路由、搜尋索引位置與 canonical，產生 sitemap、robots、404 與 `.nojekyll`。每次先確認 `_site` 的絕對路徑仍在 repository，再清空此生成目錄；避免已取消發布的筆記留在舊產物。外部六個作品的 repository 只作為唯讀來源。

GitHub Pages 沒有伺服器秘密儲存層。Ask Larina 為本機公開來源搜尋，沒有 LLM、API key 或服務端生成。完整 RAG 後端需要另行部署與權限設計。
