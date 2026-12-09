# LARINA Portfolio 2.0 實作報告

日期：2026-12-09（Asia/Taipei）。範圍僅限 `larina_portfolio`；外部作品只作為唯讀來源與公開展示。

## 實際完成

| 項目 | 實作結果 |
| --- | --- |
| Phase 1 核心作品集 | 新首頁、七個主導覽目的地、六大核心案例、14 件公開作品、About、歷程、論文及雙履歷預覽；沿用 Flask/Jinja 與 JSON |
| Phase 2 操作體驗 | Grid/List/Featured、關鍵字／年份／分類／技術／狀態／排序、URL query 還原、手機篩選抽屜；Command Center、模糊／中英搜尋、最近操作、Ctrl/Cmd+K、Esc、焦點管理；Light/Dark/System、閱讀與減少動態設定；四種訪客視角 |
| Phase 3 公開知識與互動 | 七領域研究關聯 SVG（選取、縮放、拖曳、重設、篩選與文字替代）、技能→作品→證據、六種 Lab、三則明確標示的編輯筆記、wiki links/backlinks、論文引用、Now/Changelog |
| Phase 4 基礎與邊界 | 公開 Markdown 發布格式與明確納入條件；Ask Larina 的本機來源檢索。完整 3D、真正生成式 RAG、完整 Obsidian 發布工具未實作 |

首頁採 sage 色系、編輯式字級與旗艦作品雙欄。四張作品畫面直接擷取未登入的公開介面，轉為 WebP；研究項目使用明確的文字封面，不以生成圖偽裝系統畫面。頭像由原始約 1.98 MB 素材產生約 45 KB 衍生圖，保留原檔。移除全站花朵預載及多層裝飾腳本，改以單一語意 token 系統及依路由載入的功能腳本。

預設繁體中文在 HTML 階段直接輸出，避免載入字典後的首次版面位移。中英切換保留同一份公開資料。未啟用 JavaScript 時，正文、案例及導航連結仍可閱讀；互動 Lab 明示需要 JavaScript。

## 保留內容與可信度

- `data/projects.json` 原始全文未修改；11 件既有公開作品保留，另加入 AI Writing Feedback、Unfinished Tales、NBA Through the Ages 的可追溯案例。兩件下架作品保持不公開。
- Profile 原始個人介紹、跨域歷程、學歷、研究動機，Timeline、既有研究動態與 Publications 紀錄保留。
- 原始插畫／花朵、證件照、兩張研討會照片、論文 PDF、中英文架構 SVG 與原有影音／文件入口保留。
- 研討會發表、延伸投稿邀請及未知的正式 DOI 分開呈現；AI 寫作仍標為進行中。
- EF Forest 仍為研究原型，不宣稱臨床效度；SSG／ART／ARI 的來源差異明示，未推定同一實作。
- 新作品的詳細個人／團隊／AI 分工未確認時明說待補；外部專案聲稱的測試不當成本次實測。
- OneDay 僅擷取未登入首頁，未開啟私人任務、健康、財務或行程。
- 公開 Email、LinkedIn、正式履歷 PDF 仍未提供。自動通知收件偏好沒有被轉為公開聯絡資訊。聯絡表單僅預覽，不寄送。

## 主要修改位置

| 類別 | 檔案 |
| --- | --- |
| 路由／內容／初始語言 | `app.py`、`content.py`、`localization.py`、`requirements.txt` |
| 靜態建置／CI | `build_pages.py`、`.github/workflows/pages.yml` |
| 公開資料 | `data/project_details.json`、`research.json`、`skills.json`、`updates.json`、`changelogs.json`、`assets.json`、`content/notes/*.md` |
| 新版共用介面 | `templates/base.html`、`index.html`、`projects.html`、`_studio_components.html`、`static/css/studio.css` |
| 新頁面 | `templates/lab.html`、`garden.html`、`note.html`、`cv.html`、`now.html` |
| 既有頁面整合 | `about.html`、`research.html`、`project_detail.html`、`publications.html`、`contact.html`、`intro.html`、`_components.html` |
| 互動／翻譯 | `static/js/preferences.js`、`studio.js`、`explorer.js`、`universe.js`、`lab.js`、`i18n.js`、`previews.js`、`static/i18n/translations.json` |
| 舊元件相容 | `static/css/case-content.css`、`previews.css` |
| 素材 | `static/images/brand/avatar.webp`、`projects/captures/*`、照片 WebP 衍生檔、`og-cover.png` |
| 驗證與維護 | `verify.py`、`translation_audit.py`、`tests/test_public_content.py`、`scripts/*` |
| 文件 | README 與本次要求的八份 Markdown 文件、CONTENT_SOURCES 的增補紀錄 |

舊 CSS／裝飾 JS 保留在 repository，未當作活動主題繼續疊加。`.venv/`、`tmp/`、`_site/` 保持忽略；瀏覽器測試工具僅安裝在 `tmp/browser-tools/`，不是正式網站相依。

## 驗證與部署狀態

30 個頁面與自訂 404、正式子路徑匯出、翻譯覆蓋、公開內容隔離、UCB1 邊界、瀏覽器互動、八種寬度與 axe 檢查已實際執行。數量、效能實測及限制詳見 TEST_REPORT。

可產生 GitHub Pages 相容的 `_site/`，原有 `/home/` 與案例 URL 保留。CI 增加公開內容與翻譯驗證。此次沒有推送、觸發遠端 workflow 或發布；遠端部署狀態沒有被宣稱為成功。

本機提交依功能、測試與文件分開：核心功能 `6ff5cd3`、初版測試工具 `6403557`；後續文件提交亦保留於 Git 歷史。

## 未完成與待提供

完整 3D、生成式 AI 後端、Obsidian 發布 CLI、Garden LaTeX/Mermaid/語法高亮與進階圖形、更多論文分類及完整實機／輔助科技驗收列於 ROADMAP。需要作者提供：正式公開履歷與聯絡方式、工作教學細節、核心專案分工、AI 寫作完整方法與可公開成果，以及 EF 任務代碼對照。現有版本沒有以虛構資料填補這些空缺。
