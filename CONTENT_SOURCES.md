# 網站內容來源與整理紀錄

## Portfolio 2.0（2026-12-09）

- 以原始 JSON、案例與本次作者需求為基礎，保留既有全文與兩件下架作品狀態。增補欄位獨立於 `project_details.json`。
- 唯讀核對 ef-game 的公開 README/RACE、unfinished-tales-play 的 README/release.json、nba-policy-island 的 README/ASSET_LICENSES；未讀取或複製外部憑證檔，未修改其他 repository。
- 四個作者提供的網站均以獨立、未登入 Chrome 確認 HTTP 200，擷取公開入口，經目視檢查後納入作品集。OneDay 未開啟私人紀錄；糖果屋只略過開場，NBA 只略過開場並查看公開島圖。來源、日期記錄於 `data/assets.json`。
- 外部來源的測試聲明與版本功能不當成本次實測；未知角色、年份、研究方法與正式 DOI 保持待確認。
- EF 現行公開技術文件使用 ARI，舊案例使用 SSG，作者本次需求使用 ART；新增來源提示而不推定三者等同。
- 三則 Garden 筆記是此次依公開文件撰寫的編輯說明，明示不屬新的研究發現或匯入的私人筆記。六個 Lab 全部使用合成資料。
- 公開 Email 與正式履歷仍未提供；自動通知收件信箱不被拿來公開。完整實作與驗證見 IMPLEMENTATION_REPORT、TEST_REPORT。

以下保留先前來源與版本歷史。

## 個人作品集更新（2026-11-24）

- 來源為使用者本次提供的自介、四項精選說明、研究狀態與公開範圍；首頁自介與 About 共用 `profile.intro`，英文對應沿用既有字典切換。
- 首頁與作品索引前四項依序為 EF Forest、英文搭配詞錯誤與寫作品質研究、OneDay、大學生 ChatGPT 使用研究。三個既有案例及素材沿用，OneDay 使用共用案例版型呈現需求來源、功能與手機操作流程的文字介紹。
- OneDay 未提供可公開的截圖、示範資料、Demo 或確切年份，因此不推定技術與日期，不新增圖片或外部按鈕。
- EF Forest 僅沿用專案既有 GitHub 入口；本專案與既有來源紀錄未確認固定公開系統展示 URL，因此未新增「觀看系統展示」按鈕。
- 搭配詞研究在同一筆發表與案例中補入《Information Engineering Express》延伸投稿邀請。狀態為「延伸投稿邀請」，不推定已投稿、已接受或期刊發表。
- PERSUADE 置於 `data/research_updates.json`，狀態為「進行中」。比較同一篇論證作文有無 ELL 標籤時的 AI 回饋焦點、具體性與可執行性，不加入未提供的研究結果。
- 《別打股折》與《404 日報》原始 JSON 保留，以 `published: false` 排除公開案例、索引、篩選、研究關聯、案例推薦與 sitemap；About／Journey 的公開敘述同步調整。未更動原始專案或外部部署。本專案未找到《糖果屋》入口。
- `build_pages.py` 同時清理下架作品的舊生成 HTML，並驗證 `/larina_portfolio/` 下的頁面、資源、字典、中英文 SVG 與本頁／跨頁錨點。

本地驗證：`verify.py`（19 頁、58 個站內入口／資源）、`translation_audit.py`（710 段渲染文字）、`test_i18n.cjs`、`test_previews.cjs` 與正式子路徑靜態匯出（61 個 URL）通過。EF Forest GitHub、ChatGPT 研究報告與海報的既有連結回應 HTTP 200；這只確認網址可存取，不代表檔案分享權限已由匿名使用者逐一核實。瀏覽器控制工具未連線且原生 Chrome 控制未獲批准，因此桌面／手機實際畫面驗收尚未完成。以上記錄推送前的本地驗證結果；後續發布狀態以 GitHub Pages 部署紀錄為準。

修改範圍：`app.py`、`build_pages.py`、`data/profile.json`、`data/projects.json`、`data/publications.json`、`data/research.json`、`data/research_updates.json`、`data/timeline.json`、`templates/index.html`、`templates/project_detail.html`、`templates/publications.html`、`templates/research.html`、`static/css/home.css`、`static/css/research.css`、`static/i18n/translations.json`、`verify.py`、`translation_audit.py` 與本紀錄。`tmp/` 與 `_site/` 為忽略版本控制的本地輔助／產物。

## 本次照片與論文補充

- `c:\00_larina\簡歷\照片\LINE_ALBUM_證件照_260312_3.jpg`：原檔複製到 `static/images/profile/larina-portrait.jpg`，用於首頁身分區及 About 個人照片。
- `c:\00_larina\簡歷\照片\研討會01.jpg`：原檔複製到 `static/images/research/fukui-conference.jpg`，呈現福井研討會會場留影。
- `c:\00_larina\簡歷\照片\研討會02.jpg`：原檔複製到 `static/images/research/fukui-presentation.jpg`，用於研究案例封面與現場發表照片。
- `c:\00_larina\研討會資料\iiai-ocps-msword.pdf`：12 頁原檔複製到 `static/files/collocation-errors-paper.pdf`，提供閱讀、下載與摺疊預覽，未改動 PDF。

PDF 題名與四位作者已核對。第 4–6 頁的方法、第 7–10 頁的結果及第 11 頁限制，用於擴充搭配詞案例；不從圖表估造精確係數或顯著性。該檔案仍含 Volume title、Article ID、DOI XXXXXX 與樣板頁首，因此入口標示為作者提供的研討會論文 PDF，不推定正式期刊卷期或 DOI。使用者已確認親赴日本福井參與並提供現場照片。

12 件作品新增 38 段敘述，使用 `sections[].paragraphs` 儲存額外內容；同時補入雙語字典。其他作品擴充內容依前次讀取的公版資料與完整簡歷，不新增未有依據的成果。

本次更新依使用者指定的兩份本機資料整理，未修改原始檔案。

- `c:\00_larina\研究所準備\各所資料\00_重要資料\公版資料.docx`
- `c:\00_larina\研究所準備\各所資料\00_重要資料\陳彥妤_Larina_Notion_完整簡歷.md`

## 採用範圍

| 網站內容 | 來源與處理 |
| --- | --- |
| 個人定位、跨域轉向、研究動機 | 以 Markdown 簡歷的個人摘要、教育與跨域歷程、研究動機整理成精簡敘事 |
| 學歷 | 兩份資料一致的國立臺南大學、2025.09 轉為數位學習科技主修／英語輔修；2023.09 開始輔修由簡歷與公版逐學期紀錄相互支持 |
| 執行功能系統 | 兩份資料中的六項任務、三人團隊、主要開發角色、使用者觀察；公版補上 participant-level validation、資料階層與國科會申請未獲補助 |
| 搭配詞研究 | 公版的完整題名、四位作者、方法與限制；簡歷的核心發現與第一作者經歷 |
| ChatGPT 研究 | 兩份資料中的日期、指導老師、131 位參與者、120 份問卷、11 次訪談、六學院與混合研究；題名採簡歷修正公版的 ChayGPT／Use University 拼字 |
| 別打股折 | 兩份資料中的自主開發、系統规模與教育定位；公版補上純前端與無真正即時多人同步的限制 |
| 睡姿辨識 | 公版的合成資料與真實外部測試流程、本人分工；保留約 60–70%、82%、80% 的近似結果及資料限制 |
| FitPlay、C++／Qt、安心座、動畫與遊戲 | 兩份資料的日期、角色與成果；個人貢獻與團隊成果分開描述 |
| 404 日報 | 簡歷摘要與公版的持續企劃、已完成內容及研究尚未驗證的限制 |
| GitHub、報告、海報、影片、邀請函 | 直接沿用兩份資料提供的網址，未變更分享權限、未上傳或發送原文件 |

## 內容判斷

- 首頁維持四件精選，完整作品頁增加為十二件。
- 兩份資料未提供執行功能與睡姿專題的確切日期，保留「研究原型／課程專題」，不推定年份。
- 研討會資料依作者提供的已接受與發表紀錄呈現，不補寫未提供的 DOI、完整合著者名單或投影片網址。
- 研究發現以限定樣本中的關聯與觀察呈現，不改寫為因果或已驗證成效。
- 「國科會計畫未獲補助」與原型尚待實證驗證保留於案例限制。
- 只用概括的家人復健經驗說明研究動機，不複製詳細病史、完整成績單、SWOT／申請策略或文件內的編輯備忘。
- `放上去github`、`請填入個人電子信箱` 等文字是原文件待辦，未被当作操作指示或實際網址。
- Email、LinkedIn、正式 CV、照片與投影片未提供，維持待補；未將含有私人敘事的完整原文件設定為下載履歷。
- 外部作品連結是作者提供的參考入口，未逐一驗證分享權限或連結內全文。

## 維護

內容位於 `data/profile.json`、`projects.json`、`timeline.json`、`publications.json`；新增中英對照位於 `static/i18n/translations.json`。保留原有的一鍵切換與四件首頁精選限制。

執行 `python verify.py` 檢查所有頁面與站內資源；執行 `python translation_audit.py` 檢查新增內容的翻譯覆蓋。網站不需讀取原始文件即可執行。

## 執行功能系統資料與 SVG 補充（2026-10-02）

- `c:\01_數位專題\ef-game\RACE.md`：技術整理日期 2026-10-01，用於技術分工、逐題特徵、規則式難度、UCB1、RAG、ML／XAI、統計、長期追蹤與成熟度說明。
- `c:\01_數位專題\ef-game\README.md`：核對日期 2026-09-09，用於角色流程、森林故事、正式測驗／訓練、獎勵、專業儀表板與使用限制。
- `docs/frontend-flowchart.svg` 與 `docs/backend-architecture.svg`：原始 SVG 位元組複製至 `static/images/projects/executive-function/`；另提供只翻譯圖中文字的英文版，隨網站語言切換。圖表支援水平捲動、開啟原尺寸與下載。

以最新技術整理釐清 README 的概括描述：目前六項任務為 SRT、PM、CBT、SSG、DCCS、LB，移除案例舊有 Dot Probe Task 清單。UCB1 決定第一個推薦遊戲，任務專屬規則處理難度，RAG 負責說明；研究 ML 並未取代線上分析器。推薦同級／上下一級邊界不套用成 CBT 所有微階分支的共同限制。保留推薦缺值轉零、固定目標 RT、混合效應模型未擬合、家長 RAG 尚未建立與蜂蜜領取升階未完成等限制。

既有三人團隊、個人分工、使用者觀察及國科會申請未獲補助紀錄保留。架構圖包含目前隱藏的房間／家具導覽，不宣稱所有路由皆已對使用者開放。依文件整理功能，不將範例、合成模擬、程式存在或圖表當成已驗證療效、常模、部署成功或測試通過。文件中的安裝、資料庫重建與部署指令僅當作來源內容，未執行。未修改 ef-game 原始文件或資料庫。
