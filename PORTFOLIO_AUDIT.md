# Portfolio 2.0 現況稽核與實作計畫

稽核日期：2026-12-09（Asia/Taipei）。修改前 Git 工作目錄乾淨；基準為 `app.py`、Jinja templates、JSON、原生 CSS/JS 與 `build_pages.py`，不進行框架遷移。

## 原始內容與功能清冊

- 入口、Home、About、Research、Projects、11 個公開 Case Study、Publications、Journey、Contact、404；另有 2 個下架作品，保留原始資料並維持不公開。
- 6 個 JSON 來源：profile、projects、research、research_updates、publications、timeline。
- 一份搭配詞研討會論文 PDF、2 張研討會照片、證件照、插畫頭像、3 張花朵素材、4 份中英文架構 SVG。
- 中英字典切換、分類篩選、外部影音與 PDF 預覽、表單預覽、案例章節導覽、動畫與靜態匯出。
- GitHub Actions 透過 Python 驗證及匯出 `_site/` 後發布；既有 `/home/`、`/projects/<id>/` 等網址必須保留。

## 發現

- 首頁在作品前有多個敘事區段；缺少訪客目的導向的資訊優先順序。
- 所有卡片以黑膠唱片呈現，難以直接理解系統；原始作品畫面不足。
- 共用版型載入 12 份以上 CSS 與 9 份 JS；兩張約 1.7 MB 的花朵被全站預載，頭像約 2 MB，且副檔名與實際格式不符。
- 多個 CSS 層互相覆蓋；裝飾性頁面轉場、深度效果與主要內容耦合。
- 缺少搜尋、主題、Projects query 狀態、Lab、Garden、CV 預覽、能力證據關聯。
- Email、LinkedIn、正式履歷 PDF 未提供。自動通知的收件偏好不能視為公開聯絡授權。
- 原始資料已明確保留研究限制；不可將規劃、邀請延伸投稿或研究原型改寫為已驗證成果。

## 修改前驗證

`verify.py`：19 頁、58 個本地連結／資源通過。`test_i18n.cjs` 與 `test_previews.cjs` 通過。此為程式／替身測試，沒有視覺或效能分數。

## 重構順序

1. 共用資料關聯、Design Tokens、導航、首頁與核心作品；保留所有既有內容及舊路由。
2. Projects Explorer、Command Center、三種主題、中英切換、訪客身分模式、CV 列印。
3. 研究關聯、能力證據、六種互動 Lab、公開筆記與 backlinks、論文引用、Now／Changelog。
4. 僅公開資料的本地搜尋問答；真正 AI 後端、完整 3D 世界及個人 Obsidian Vault 接入依相依條件列入 Roadmap。
5. 路由／資料／子路徑檢查、演算法測試、實際瀏覽器驗證、文件與逐階段 Git 提交。

## 來源與參考

已唯讀檢視 [Sirui Tao](https://dylantao.github.io/projects/)、[Brittany Chiang](https://brittanychiang.com/)、[Daye Kang](https://www.dayekang.com/)、[Rauno Freiberg](https://rauno.me/)、[Maggie Appleton](https://maggieappleton.com/)、[Bruno Simon](https://bruno-simon.com/)、[Josh W. Comeau](https://www.joshwcomeau.com/)、[Emil Kowalski](https://emilkowal.ski/)、[Paco Coursey](https://paco.me/) 與 [Dennis Snellenberg](https://dennissnellenberg.com/) 的公開內容。採用貢獻／成果／資源分層、可操作概念與知識連結原則；未複製程式或素材。頁面文字擷取不足以驗證其動畫與所有操作。

核心作品使用作者提供網址與公開 repository 的 README、RACE、release metadata 核實。外部專案的測試聲明只屬來源記錄，不當作本次實測。EF 文件目前使用 ARI，舊案例使用 SSG、需求提及 ART；保留代碼差異與來源日期，依現行文件說明，不自行假定相同實作。
