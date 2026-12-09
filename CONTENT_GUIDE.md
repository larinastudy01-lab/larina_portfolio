# Content Guide

先更新一份資料，再建置與驗證。避免把同一個專案事實重複寫入多個版型。

## 作品、研究與能力

既有案例全文維持於 `data/projects.json`；新案例與補充欄位位於 `data/project_details.json`。必要欄位為穩定的英文 slug `id`、title、type、year、role、summary、tags、sections 與 links。補充 categories、technologies、perspectives、stage、priority、core、source_note。未確認日期用空字串，來源與限制應明說；畫面自動顯示待確認。

新增研究到 `research.json`，以 `related` 連接公開 project ID。新增技能到 `skills.json`，提供 `status: published`、具體 evidence 及 project_ids；不填自評百分比。更新 profile、timeline 時只加入已確認的學歷、任職或教學資料。

專案 `published: false` 或 `status: draft/archived` 不進公開案例、首頁與搜尋；既有兩個下架作品維持原狀。不要以隱藏按鈕代替取消發布。

## 論文與履歷

論文更新 `publications.json`。作者次序、角色、年份、會議、實際狀態須可核對；邀請投稿、已投稿、接受、正式出版不能互相取代。沒有 DOI／PDF 時保留 null，避免假網址。引用按鈕目前為確認的一份研討會紀錄，新增論文時須同步提供正確引用。

公開履歷由 Profile、Project、Publication、Skill 共用資料生成。Academic／Engineering 只調整優先順序。正式 PDF 提供後，置於 `static/files/`，將 `profile.cv` 設為相對 static 的檔名；未提供時使用預覽與瀏覽器列印。`profile.email` 僅填明確授權公開的聯絡信箱；自動通知收件偏好不等於公開聯絡資訊。

## 公開筆記與 Obsidian 格式

網站只讀 `content/notes/`，不自動讀取任何私人 Vault。建立 UTF-8 Markdown：

```yaml
---
id: stable-note-id
title: A public note
summary: A concise explanation
created: '2026-12-09'
updated: '2026-12-09'
tags: [HCI, Research Methods]
maturity: Seedling
publish: true
status: published
projects: [executive-function]
references:
  - title: Public source
    url: https://example.org/source
---
```

正文支援 Markdown、表格、fenced code、footnotes 與 `[[stable-note-id]]`。只有 `publish: true` 且 `status: published` 會出現在頁面、搜尋或 backlinks。日期使用帶引號的 ISO 字串。圖片放入明確允許公開的 static 路徑；切勿複製整個 Vault、受試者筆記或研究原始資料。LaTeX、Mermaid 與互動 Graph View 尚未加入渲染，請見 ROADMAP。

## 動態、截圖與雙語

`updates.json` 的日期對應實際事件或公開紀錄；`changelogs.json` 記錄已完成版本及 known_issues。不要把來源更新日期當作專案完成年份。

截圖只使用未登入的公開畫面，或已去識別並核准的示範資料。來源與擷取日期加入 `assets.json`。原始照片保留，使用 `scripts/optimize_assets.py` 產生 WebP；該工具需另安裝 Pillow，並非正式建置相依。

雙語字典位於 `static/i18n/translations.json`，每列為 `[English, 繁體中文, optional aliases…]`。新增後執行 `translation_audit.py`。首批新筆記是網站編輯說明，不應改標為先前已有的研究成果。

## 每次更新

```powershell
.\.venv\Scripts\python.exe verify.py
.\.venv\Scripts\python.exe translation_audit.py
node scripts/test_lab.cjs
node test_i18n.cjs
node test_previews.cjs
.\.venv\Scripts\python.exe build_pages.py --base-url https://larinastudy01-lab.github.io/larina_portfolio
```

瀏覽器驗證：啟動 `scripts/serve_preview.py`，再執行 `scripts/test_browser.cjs`。測試工具安裝說明在該腳本頂端。確認通過後以有意義的 commit 提交；推送 main 會觸發既有 GitHub Pages CI。
