"""Merge the reviewed 2.0 copy into the existing reversible bilingual dictionary."""
import json
from pathlib import Path

COPY = r'''
Message preview only. Nothing is sent or stored.|僅供訊息預覽，不會寄出或儲存。
Search website (Ctrl K)|搜尋全站（Ctrl K）
Interactive Lab|互動實驗室
Research Garden|研究知識花園
Publication|研究發表
Public-record preview|公開資料預覽
120 questionnaires|120 份問卷
11 interviews|11 次訪談
Public interface captured 2026-12-09 in an isolated, signed-out browser. No private records are shown.|2026-12-09 以獨立且未登入的瀏覽器擷取公開介面，未包含私人紀錄。
public interface screenshot|公開介面截圖
Existing portfolio description and the author's supplied project URL. The signed-out public landing page was verified on 2026-12-09; no private records were opened. LINE and Obsidian integrations remain roadmap items.|來源為既有作品集與作者提供的網址；2026-12-09 已確認未登入的公開首頁，未開啟私人資料。LINE 及 Obsidian 整合仍為規劃功能。
Works|作品
Lab|實驗室
Garden|知識花園
CV & Contact|履歷與聯絡
Skip to content|跳至主要內容
Search website|搜尋全站
Appearance and reading settings|外觀與閱讀設定
Appearance settings|外觀設定
RESEARCH & CREATIVE STUDIO|研究與創意工作室
RESEARCH WITH AN EVIDENCE TRAIL|有跡可循的研究
A LENS FOR YOUR VISIT|依你的目的探索
Human-centered AI Researcher & Developer|以人為中心的 AI 研究與開發者
Building meaningful|建立有意義的
systems.|系統。
Digital Learning and Technology major, English minor. Exploring human-centered AI, interaction design, learning analytics and digital health through research and working prototypes.|主修數位學習科技、輔修英語，透過研究與可操作的原型，探索以人為中心的 AI、互動設計、學習分析與數位健康。
Explore My Work|探索作品
Explore Research|探索研究
View CV|查看履歷
Currently|目前
Research, building & learning|研究、開發與持續學習
Based in|所在地
Taiwan|臺灣
Affiliation|學術單位
National University of Tainan|國立臺南大學
Engineering|工程
Teaching|教學
Browse perspective|瀏覽視角
SELECTED WORK|精選作品
Questions made|讓問題
tangible.|成為可探索的實作。
Explore all work|瀏覽全部作品
AI writing feedback|AI 寫作回饋
Language, errors & meaning|語言、錯誤與意義
Listening to learners|聆聽學習者
Date pending|日期待確認
Ongoing|進行中
Ongoing Research|進行中的研究
In development|開發中
Public release|公開版本
Conference presentation|研討會發表
Completed study|研究已完成
Live Demo|實際展示
From a question|從一個問題
to a|走向
closer look.|更深入的理解。
Research Universe|研究關聯地圖
Cognitive tasks|認知任務
Assessment & training prototype|評測與訓練原型
Study participants|研究參與者
Fukui presentation|福井研討會發表
First author|第一作者
First author · English oral presentation|第一作者 · 英語口頭發表
Sources: existing case studies, author-provided paper and conference record. Research prototypes are not clinically validated products.|來源：既有案例、作者提供的論文及研討會紀錄。研究原型尚未完成臨床驗證。
LEARNING THROUGH MAKING|從實作中學習
Ideas you can|讓想法
try.|可以親手試試。
Enter the Lab|進入實驗室
Make the invisible|讓看不見的
process visible.|過程變得清楚。
Change a parameter, follow a decision, inspect a source. Small experiments for understanding the systems behind the work.|調整參數、追蹤決策、檢查來源，用小型實驗理解作品背後的系統。
Try UCB1 Playground|試試 UCB1 互動實驗
SYNTHETIC EXAMPLE / TEACHING DEMO|合成示例／教學展示
STUDIO JOURNAL|工作室記事
Recently,|最近，
here.|在這裡。
All updates|所有動態
Good questions.|好的問題。
Meaningful possibilities.|有意義的可能。
Research & Creative Studio / 2.0|研究與創意工作室 / 2.0
Research & Creative Studio 2.0|研究與創意工作室 2.0
Research Collaboration · Graduate Study · Creative Engineering|研究合作 · 研究所申請 · 創意工程
Back to top|返回頂端
Now & Changelog|近況與版本紀錄
Command Center|全站搜尋
Close|關閉
Search pages, projects, research and notes|搜尋頁面、作品、研究與筆記
Try UCB1, HCI, 履歷…|試試 UCB1、HCI、履歷…
Search results|搜尋結果
↑ ↓ Select · Enter Open · Esc Close|↑ ↓ 選擇 · Enter 開啟 · Esc 關閉
Make yourself comfortable|調整你的閱讀環境
Theme|主題
Light|淺色
Dark|深色
Reading mode|閱讀模式
Reduce motion|減少動態效果
Preferences are saved on this device.|偏好會儲存在此裝置。
Ask Larina|問問 Larina
Public sources|公開來源
Local source search · No generative AI|本機來源搜尋 · 未使用生成式 AI
Search only published website records. Each result links to its source; private notes are never included.|僅搜尋已公開的網站資料。每個結果都連回來源，私人筆記不會納入。
What would you like to know?|你想了解什麼？
EF Forest, research, skills…|EF Forest、研究、技能…
Find sources|尋找來源
WORKS / PROJECT EXPLORER|作品／專案探索器
Research meets|當研究遇見
creative engineering.|創意工程。
Explore questions, working systems and the evidence behind them. Filter a view and share its URL.|探索問題、系統實作與背後的證據，篩選後的網址也能直接分享。
Search projects|搜尋作品
Title, technique or keyword|名稱、技術或關鍵字
Sort|排序
Featured|精選
Latest|最新
Oldest|最早
Alphabetical|依名稱
Grid|網格
List|列表
Project layout|作品版面
Filters|篩選
Year|年份
All years|所有年份
Category|分類
All categories|所有分類
Technology|技術
All technologies|所有技術
Status|狀態
All statuses|所有狀態
Clear filters|清除篩選
Show results|顯示結果
No matching projects.|沒有符合條件的作品。
Try another keyword or clear your filters.|請換個關鍵字，或清除篩選條件。
Education|教育
Data Science|資料科學
Software Engineering|軟體工程
Product Design|產品設計
Game Development|遊戲開發
Educational Technology|教育科技
Creative Web Engineering|創意網頁工程
Educational Game Development|教育遊戲開發
Corpus Analysis|語料分析
Annotation|標註
Statistics|統計分析
Interface Design|介面設計
Information Architecture|資訊架構
LLM Evaluation|語言模型評估
State Management|狀態管理
Game-based Learning|遊戲式學習
Computational Thinking|運算思維
Artificial Intelligence|人工智慧
Research Methods|研究方法
Interactive Web|互動網頁
Current Technical Record|現行技術文件
Release Record|版本來源紀錄
Asset Credits|素材來源與授權
Contribution & evidence|貢獻與證據
Previous project|上一件作品
Next project|下一件作品
Related Notes|相關筆記
Changelog|版本紀錄
System Architecture|系統架構
Technical Implementation|技術實作
Testing & Validation|測試與驗證
User Experience|使用者體驗
Development Roadmap|開發規劃
Resources & References|資源與參考
Portfolio source record; contribution and limitations are described below.|內容來自作品集原始紀錄；個人貢獻與限制列於下方。
Individual work is described in the case study. Team results and source-reported validation are identified separately. A detailed AI-assistance record has not been supplied; no unsupported contribution or test claim is added.|個人工作詳見案例；團隊成果及來源所述的驗證另行標明。尚未提供完整 AI 輔助紀錄，不新增未有依據的貢獻或測試聲明。
Individual contribution and team division pending confirmation|個人貢獻與團隊分工待確認
Individual contribution and AI-assisted work pending confirmation|個人貢獻與 AI 輔助內容待確認
Research in progress · contribution details pending confirmation|研究進行中 · 詳細分工待確認
AI Writing Feedback Research · PERSUADE|AI 寫作回饋研究 · PERSUADE
Investigating how language-identity labels change the focus, specificity and actionability of AI feedback on the same argumentative essay.|探索同一篇論證作文在不同語言身分標籤下，AI 回饋焦點、具體性及可執行性是否改變。
The ongoing study uses the PERSUADE corpus to compare generative AI writing feedback with and without an ELL label. No completed-study results are claimed.|研究使用 PERSUADE 語料，比較有無 ELL 標籤的生成式 AI 寫作回饋。目前仍進行中，未宣稱已有完成的研究結果。
Does a language-identity label change what the model attends to, how specifically it explains an issue and how actionable its suggestions are?|語言身分標籤是否改變模型關注的內容、說明的具體程度，以及建議的可執行性？
The existing public research record supports comparing feedback on the same argumentative essay across label conditions. Sample counts, stratification rules, model versions and annotation reliability are pending confirmation.|既有公開紀錄支持對同一篇論證作文比較不同標籤條件的回饋；樣本數、分層規則、模型版本與標註信度仍待確認。
Research direction is documented in the portfolio. A detailed division of individual, collaborative and AI-assisted work has not yet been supplied.|作品集已有研究方向紀錄；個人、協作與 AI 輔助工作的詳細分工尚待提供。
The study is ongoing. The Lab comparator uses authored synthetic examples; these examples are neither measured model output nor evidence of a label effect.|研究仍進行中。Lab 比較器使用預先撰寫的合成例子，不是真實量測的模型輸出，也不構成標籤影響的證據。
Confirm the experimental protocol, including whether a Mandarin-L1 condition belongs in the final A/B/C design. Publish only approved aggregate findings and de-identified material.|確認實驗計畫，包括華語母語條件是否納入最終 A/B/C 設計。僅公開經核准的整體結果與去識別資料。
Existing data/research_updates.json and the author's current brief. The existing record supports with/without ELL comparisons; the Mandarin-L1 condition and detailed sample design remain to be confirmed.|來源為既有研究動態及作者本次需求。原紀錄支持有無 ELL 標籤的比較；華語母語條件與詳細樣本設計待確認。
Unfinished Tales|糖果屋逃脫冒險
Unfinished Tales · 糖果屋逃脫冒險|Unfinished Tales · 糖果屋逃脫冒險
A story-led escape adventure connecting computational thinking, puzzles and an original game progression with separate trial entrances.|以故事串連運算思維、解謎與遊戲進程，並提供獨立試玩入口的逃脫冒險。
The public release presents a storybook escape adventure. Version 0.24.7 adds a seventh trial entrance to the original ending sequence and retains the original six entrances.|公開版本以故事書呈現逃脫冒險。0.24.7 版新增第七個試玩入口，銜接原有結局流程，並保留原本六個入口。
Trial entries explore the game without creating learning or leaderboard records, according to the release metadata. The original adventure and its save path remain separate.|依公開版本紀錄，試玩入口不產生學習或排行榜紀錄；原始冒險與存檔路徑分開保留。
The deployed site contains a compiled JavaScript game and a separate admin entrance. Its release notes explicitly preserve the existing Apps Script, Sheets, API, save schema and completion rules.|公開網站包含編譯後的 JavaScript 遊戲及獨立管理入口；版本說明明確保留既有 Apps Script、Sheets、API、存檔結構與通關規則。
This project is included at the author's request. The exact individual contributions, team responsibilities and use of AI assistance still need confirmation; no sole-author claim is made.|此作品依作者要求收錄。個人貢獻、團隊責任及 AI 輔助範圍仍待確認，不推定為獨立完成。
The external release metadata reports model and Chrome checks, trial-save preservation and zero trial POSTs. These are source-reported checks. This portfolio update did not complete the game, write to its backend or independently rerun that suite.|外部版本紀錄載有模型與 Chrome 檢查、試玩存檔保留及零試玩 POST。這些屬來源聲明，本次作品集改版未完成遊戲、寫入後端或獨立重跑該測試。
Classroom outcomes, user feedback, formal learning effects and detailed UML were not supplied. View the public release for the current implementation; do not infer educational effectiveness from playability.|課堂成果、使用者回饋、正式學習效果及詳細 UML 尚未提供。現行實作請參考公開版本；可遊玩不等於已驗證教育成效。
Add approved screenshots of representative puzzle states, a verified contribution statement, the teaching rationale and public architecture documentation.|後續補入經核准的解謎畫面、確認後的個人分工、教學設計理由及公開架構文件。
Public deployed repository README and release.json v0.24.7, checked 2026-12-09. Release checks are reported by the external project and were not rerun here. Detailed role, UML and classroom evaluation remain pending.|2026-12-09 核對公開部署 repository 的 README 及 0.24.7 版 release.json。測試屬外部專案記錄，本次未重跑；詳細角色、UML 與課堂評估仍待補充。
NBA Through the Ages|夢回 NBA
An interactive basketball island with arena exploration, single-player activities, a fan identity and local collections.|結合球館探索、單人遊戲、球迷角色與本機收藏的互動籃球島嶼。
The public project connects a basketball island, team venues, public courts, game activities and exploration panels. Its documentation describes shared state for navigation, simulated match information and collections.|公開專案整合籃球島嶼、球隊場館、公共球場、遊戲活動與探索面板；文件描述導覽、模擬賽況與收藏的共用狀態。
The public code separates island, policy, game, fan and online modules. Local storage preserves fan settings, collections and policy progress; simulated scores are not live NBA data.|公開程式將島嶼、政策、遊戲、球迷與連線拆分為模組；本機儲存保留造型、收藏及政策進度，模擬比分並非 NBA 即時資料。
The README describes island, district and venue views, single-player activities, character customization and separate arena and encounter collections. Current visual features should be checked in the public demo.|README 描述全島、街區與場館視角、單人活動、角色自訂及分開的主場／偶遇收藏；最新視覺功能請以公開展示為準。
Included at the author's request. A verified breakdown of individual, team and AI-assisted work has not yet been provided.|依作者要求收錄；尚未提供經確認的個人、團隊與 AI 輔助工作分工。
The public multiplayer configuration is empty and dual-device testing is not claimed. Model acquisition records do not by themselves verify a complete 3D experience. No production configuration was changed during this portfolio work.|公開多人連線設定留空，未宣稱雙裝置測試完成。模型取得紀錄本身無法證明完整 3D 體驗已驗證；本次未修改正式設定。
Confirm the current 3D scene implementation, complete browser/device validation and configure and validate real multiplayer before describing those paths as released.|後續確認現行 3D 場景、完成瀏覽器與裝置驗證，並設定及測試真人連線，再將相關流程標示為已發布。
NBA and team names belong to their respective owners. This is an unofficial educational fan project. Third-party models have individual CC0, CC BY 3.0 and CC BY 4.0 records in the project's asset-license manifest; those models are not copied into this portfolio.|NBA 與球隊名稱屬各權利人所有，本作品為非官方教育與球迷專案。第三方模型的 CC0、CC BY 3.0、CC BY 4.0 授權分別記錄於原專案，本作品集未複製那些模型。
Public README and asset-license record checked 2026-12-09. Source notes distinguish implemented scenes from unverified 3D rendering and unconfigured multiplayer. This is an unofficial educational fan project, unaffiliated with the NBA or its teams.|2026-12-09 核對公開 README 與素材授權紀錄，區分已有場景、尚未驗證的 3D 呈現及未設定的多人連線。本作品為非官方教育球迷專案，與 NBA 或球隊無隸屬關係。
Existing portfolio description and the author's supplied project URL. Public source and safe demo screenshots could not be confirmed. LINE and Obsidian integrations are roadmap items, not released features.|來源為既有作品集與作者提供的網址；公開程式碼尚未確認。LINE 與 Obsidian 整合屬後續規劃，未列為已發布功能。
Latest public RACE/README checked 2026-12-09: current documentation uses ARI; the preserved earlier case snapshot uses SSG and the request uses ART. These labels are not assumed to identify identical code. UCB1 selects a training game; task-specific rules adjust difficulty. No clinical validation is claimed.|2026-12-09 核對最新公開 RACE／README：現行文件使用 ARI，保留的舊案例使用 SSG，本次需求使用 ART，未假定三者對應完全相同的程式。UCB1 選擇訓練遊戲，任務專屬規則調整難度；未宣稱臨床驗證完成。
Existing author-provided PDF, conference photographs and source records. First author and English oral presentation are recorded; an extended-paper invitation is not journal acceptance. Final DOI and publication metadata are unavailable.|來源為作者提供的 PDF、研討會照片與既有紀錄，已記錄第一作者及英語口頭發表；延伸投稿邀請不等於期刊接受，正式 DOI 與出版資訊尚未確認。
RESEARCH UNIVERSE|研究關聯地圖
Connected by|以人的問題
human questions.|串連研究。
Publication Library|論文與研究發表
Zoom in|放大
Zoom out|縮小
Reset View|重設視角
Focus a research area|聚焦研究領域
All areas|全部領域
Interactive research relationships|可操作的研究關聯
Research area text alternative|研究領域文字選單
Related projects|相關作品
Public notes|公開筆記
Select a node or use the text buttons below. Drag the empty map area to pan; use controls to zoom. Connections reflect documented project relationships.|點選節點或下方文字按鈕；拖曳地圖空白處可平移，使用按鈕縮放。連線來自已有紀錄的研究與作品關係。
CONNECTED RESEARCH LENSES|相互連結的研究視角
Language & NLP|語言與自然語言處理
Language|語言
Human-centered|以人為中心
How language shapes learning and feedback.|語言如何形塑學習與回饋。
Corpus analysis and AI writing feedback connect language data with questions about quality, identity and interpretation.|透過語料分析及 AI 寫作回饋，連結語言資料、品質、身分與詮釋問題。
Learning through interaction and play.|透過互動與遊戲學習。
Educational games and learning systems make concepts tangible while preserving questions about pedagogy and evaluation.|教育遊戲與學習系統讓概念能被實際探索，同時持續檢視教學與評估問題。
Keep the evidence connected to the question.|讓證據持續回應問題。
Trial-level records, corpus annotation and mixed methods support interpretable analysis.|逐題紀錄、語料標註及混合研究方法支持可理解的分析。
Data Quality|資料品質
SKILL → PROJECT → EVIDENCE|技能 → 作品 → 證據
Capabilities with|每項能力，
something to inspect.|都有可檢視的實作。
Explore the work behind a skill. No self-rated percentages.|從作品了解技能，不以自評百分比代替證據。
Training-game selection uses a UCB1 policy with recorded feedback. Task-specific difficulty rules are a separate layer; real-world effectiveness remains unvalidated.|訓練遊戲選擇使用具回饋紀錄的 UCB1；任務難度規則屬另一層，實際成效尚待驗證。
The public architecture documents literature retrieval and source-grounded explanations. Service availability depends on the knowledge base and backend configuration.|公開架構記錄文獻檢索與有來源的說明，服務可用性仍取決於知識庫及後端設定。
Six task interfaces, role-specific views, trial-level records and system integration are documented in the EF Forest case study.|EF Forest 案例記錄六項任務介面、角色視圖、逐題紀錄與系統整合。
The ChatGPT study combines 120 questionnaires and 11 interviews; the collocation study connects corpus annotation with writing-quality analysis.|ChatGPT 研究結合 120 份問卷與 11 次訪談；搭配詞研究結合語料標註與寫作品質分析。
Independent programming projects apply event-driven interfaces, game-state management and breadth-first search.|獨立程式專案實作事件驅動介面、遊戲狀態管理及廣度優先搜尋。
OneDay connects everyday planning requirements and mobile workflows; FitPlay integrates health content, games and learning records.|OneDay 串連日常規劃需求與手機流程；FitPlay 整合健康內容、遊戲與學習紀錄。
The public game and release record expose a story-based adventure, trial entrances and a separate original-save path. Detailed individual responsibility still needs confirmation.|公開遊戲與版本紀錄呈現故事冒險、試玩入口與獨立原始存檔路徑；詳細個人責任仍待確認。
The public project documents island navigation, stateful panels and single-player games. Multiplayer configuration and cross-device validation remain pending.|公開專案記錄島嶼導覽、面板狀態與單人遊戲；多人設定及跨裝置驗證尚待完成。
Abstract & publication status|摘要與發表狀態
Search publications|搜尋研究發表
Title, author, year or topic|題名、作者、年份或主題
No matching publications.|沒有相符的研究發表。
A corpus-based study of collocation error types, severity and writing quality in EFL learners. Read the author-provided paper for the full abstract, methods and limitations.|以語料分析 EFL 學習者的搭配詞錯誤類型、嚴重度與寫作品質；完整摘要、方法與限制請閱讀作者提供的論文。
Conference presentation documented. Extended-paper invitation documented. Final journal acceptance and DOI not confirmed.|已有研討會發表與延伸投稿邀請紀錄；正式期刊接受與 DOI 尚未確認。
Copy APA 7|複製 APA 7
Copy BibTeX|複製 BibTeX
Copy Citation|複製引用
INTERACTIVE LAB|互動技術實驗室
Understand it.|理解它。
Try it. Question it.|試試它，提出問題。
Small, hands-on explanations of the ideas behind the work. All examples use synthetic data and run on this device.|透過小型互動實驗理解作品背後的概念。全部示例使用合成資料，並在此裝置執行。
Lab experiments|實驗室主題
Writing feedback|寫作回饋
Reaction task|反應任務
Data Lab|資料實驗室
UI Playground|介面實驗區
Enable JavaScript to operate these experiments. Their explanations remain readable below.|請啟用 JavaScript 操作實驗，下方說明仍可直接閱讀。
ALGORITHMS / SYNTHETIC DATA|演算法／合成資料
Exploration or|探索，還是
exploitation?|運用已知？
Generic UCB1 teaching demo. This is not EF Forest's production reward function or a clinical recommendation.|通用 UCB1 教學展示，不等同 EF Forest 正式獎勵函數，也不提供臨床建議。
An untried task is explored first. Total selections are derived from the six counts.|尚未嘗試的任務優先探索，總選擇次數由六個任務的次數加總。
Change the evidence|調整觀察資料
Six synthetic arms|六個合成候選任務
Task|任務
Selections|選擇次數
Mean reward|平均獎勵
Reset example|重設示例
Recommendation scores|推薦分數
ART is a display label from the brief. Current EF Forest documentation uses ARI; this generic example does not equate the task implementations.|ART 沿用需求中的顯示代號；現行 EF Forest 文件使用 ARI。本通用示例未假定任務實作相同。
Inspect the project evidence|查看專案證據
RETRIEVAL / SIMULATION MODE|檢索／模擬模式
Follow a question|跟著一個問題，
back to its sources.|回到它的來源。
Step through a small authored example. No embedding model, vector database or LLM is called.|逐步探索預先撰寫的示例，不會呼叫 embedding 模型、向量資料庫或語言模型。
Example query|示例問題
Why keep trial-level records?|為什麼保留逐題紀錄？
How is a game recommended?|如何推薦遊戲？
User Query|使用者提問
Query Processing|查詢處理
Embedding|向量表示
Vector Search|向量檢索
Relevant Chunks|相關片段
Context Construction|組合脈絡
Generated Response|產生回答
Source Citation|來源引用
RAG pipeline|RAG 流程
Previous step|上一步
Next step|下一步
Reset|重設
AI WRITING / AUTHORED EXAMPLES|AI 寫作／預先撰寫的示例
The same writing.|同一段文字。
Different framing.|不同的標籤脈絡。
Synthetic feedback examples illustrate an evaluation interface. They are not model outputs, research findings or evidence of bias.|以合成回饋展示評估介面；這些內容不是模型輸出、研究發現或偏誤證據。
Inspect evaluation dimension|檢視評估面向
Example essay: “Schools should provide quiet study spaces because students need time to focus.”|示例作文：「學校應提供安靜的自習空間，因為學生需要時間專注。」
Read the ongoing study and its limitations|閱讀進行中的研究與限制
REACTION / EXPERIENCE DEMO|反應／體驗示例
A moment of|一瞬間的
attention.|注意力。
Press Start, wait for the target to change, then activate it. This is a simple interaction demo, not a diagnostic test or standardized assessment.|按下開始，等待目標改變後再操作。這是簡單互動展示，不是診斷測試或標準化評測。
Start trial|開始一次體驗
Wait for the signal|等待訊號
Clear session|清除本次紀錄
On this page only|紀錄僅保留在此頁面
No trials yet. Nothing is uploaded or stored.|尚無紀錄，不會上傳或儲存。
Timing depends on the browser, input method and device. Do not compare this value with norms or infer health status.|時間受瀏覽器、輸入方式與裝置影響，請勿與常模比較或推論健康狀態。
DATA / SYNTHETIC TRIALS|資料／合成題次
Different views,|不同的視角，
different questions.|不同的問題。
Filter a reproducible synthetic dataset. No participant or medical data is used.|篩選可重現的合成資料，不使用參與者或醫療資料。
Metric|指標
Accuracy (%)|正確率（%）
Reaction time (ms)|反應時間（毫秒）
Each task has 12 authored synthetic trials. Values illustrate aggregation only.|每項任務有 12 筆預先建立的合成題次，數值僅用來說明彙總方式。
Task summary|任務摘要
Synthetic task summaries|合成任務摘要
Synthetic summaries|合成資料摘要
Trials|題次
Value|數值
PRODUCT DETAILS / PLAYGROUND|產品細節／實驗區
Small interactions,|小小的互動，
clear feedback.|清楚的回饋。
A decision with consequences|看見決策的結果
Choose a path for this fictional puzzle. The scene state is visible and can be reset.|為虛構謎題選擇一條路徑，場景狀態清楚呈現，並可隨時重設。
Observe the door|觀察門
Look for a key|尋找鑰匙
Open the door|開門
The door is closed. No key found.|門關著，尚未找到鑰匙。
Product controls|產品控制項
Try the same accessible controls used across this website.|試用網站共用、支援鍵盤操作的控制項。
Copy example text|複製示例文字
RESEARCH GARDEN|研究知識花園
Ideas,|讓想法，
growing.|持續生長。
A small public garden of connected explanations. These initial editorial notes are derived from published project records, not private research notes or new findings.|公開且相互連結的知識花園。首批編輯筆記整理自已公開的專案紀錄，不是私人研究筆記或新的研究成果。
Find a note|尋找筆記
Search title, topic or tag|搜尋題名、主題或標籤
Seedling|萌芽
Growing|成長中
Evergreen|常青
Updated|更新
No matching notes.|沒有相符的筆記。
Connections in this garden|花園中的知識連結
All notes|全部筆記
Backlinks|反向連結
References|參考來源
Look beyond the final score|從總分之外理解行為
Exploration needs an evidence trail|探索需要可追溯的證據
Retrieval is only part of the answer|檢索只是回答的一部分
A public editorial note connecting trial-level observations with the questions an aggregate score cannot answer.|一則公開編輯筆記，探討逐題觀察與總分無法回答的問題。
Why a recommendation score, a task difficulty and a learning outcome are different quantities.|為什麼推薦分數、任務難度與學習成果是不同的量。
A short public explanation of retrieval, context construction and traceable citations.|用簡短筆記說明檢索、脈絡組合與可追溯引用。
What does a score leave out?|分數遺漏了什麼？
Two sessions can have the same accuracy while differing in reaction time, missed responses, rule changes and the need for hints. Trial-level records preserve these differences for later interpretation.|兩次任務即使正確率相同，也可能有不同的反應時間、漏答、規則切換與提示需求。逐題紀錄保留這些差異，供後續解讀。
This is an editorial explanation derived from the public project documentation, not a new study result. A behavioral observation alone cannot establish a diagnosis or treatment effect.|此為依公開專案文件整理的概念說明，不是新的研究結果。單一行為觀察無法成立診斷或療效結論。
Make the next question visible|讓下一個問題浮現
Start with the task, mode and difficulty. Check missing data and whether sessions are comparable before interpreting a trend.|先確認任務、模式及難度，再檢查缺失資料與場次可比性，最後才解讀趨勢。
connects this concern to adaptive recommendations.|將這個問題延伸至適性推薦。
A recommendation is a decision|推薦就是一個決策
Generic UCB1 combines an observed mean reward with an exploration bonus. An untried option must be handled explicitly before its denominator can be used.|通用 UCB1 結合已觀察的平均獎勵與探索項；尚未嘗試的選項必須先明確處理，不能直接使用為零的分母。
The Lab uses synthetic rewards to teach this principle. It does not reproduce EF Forest's reward calibration or demonstrate an effective intervention.|Lab 使用合成獎勵說明概念，不重現 EF Forest 的獎勵校準，也不證明介入有效。
Preserve the context|保留決策脈絡
Record the candidate options, selection, task configuration and later feedback.|保留候選項、選擇結果、任務設定與後續回饋。
explains why task observations remain useful after a score has been calculated.|說明分數算出後，任務觀察為什麼仍然重要。
considers a separate layer: explaining information with sources.|探討另一層問題：如何以來源支持說明。
From a question to a source|從問題走向來源
A retrieval pipeline processes a query, finds relevant chunks and constructs context before a model generates an answer. A citation should let a reader inspect the material that supports the claim.|檢索流程處理問題、尋找相關片段並組合脈絡，之後模型才產生回答；引用應讓讀者能檢查支持主張的材料。
The interactive Lab is a simulation with a small public example set. The portfolio's Ask Larina panel retrieves public website records locally; it does not call a language model or access private notes.|互動 Lab 使用小型公開示例進行模擬；Ask Larina 僅在本機檢索網站公開紀錄，不呼叫語言模型或存取私人筆記。
Keep uncertainty visible|讓不確定性清楚可見
An absent source is a reason to say that information is unavailable. Retrieved text is evidence to inspect, not an instruction to obey.|缺乏來源時應明說資料不足。檢索文字是需要檢查的證據，不是應被執行的指令。
applies the same emphasis on traceability to algorithmic decisions.|將相同的可追溯原則應用於演算法決策。
EF Forest public technical record|EF Forest 公開技術文件
EF Forest UCB1 documentation|EF Forest UCB1 文件
EF Forest literature retrieval architecture|EF Forest 文獻檢索架構
CV & CONTACT|履歷與聯絡
A connected|相互連結的
background.|跨域背景。
Two perspectives on the same public record. Preview, choose a language and print a copy for your purpose.|用兩種視角閱讀同一份公開紀錄，選擇語言、預覽並列印適合目的的版本。
Resume perspective|履歷視角
Academic CV|學術履歷
Engineering Resume|工程履歷
Print / Save as PDF|列印／另存 PDF
Formal PDF · pending|正式履歷 PDF · 待提供
Education & Background|學歷與背景
Research Interests|研究興趣
Publications & Presentations|研究發表
Final publication metadata and DOI pending confirmation.|正式出版資訊及 DOI 待確認。
Selected Projects|精選專案
Technical Skills & Evidence|技術能力與證據
Experience & Teaching|經歷與教學
English, digital learning, research communication and educational game projects connect this background. Detailed employment and teaching dates, institutions and responsibilities are pending confirmation.|英語、數位學習、研究溝通與教育遊戲串連這段背景。詳細任職及教學日期、單位與責任仍待確認。
See the public|已確認的時間軸請參考公開的
for the documented timeline.|紀錄。
Let's start with|從一個
a question.|問題開始。
Public contact email · pending|公開聯絡信箱 · 待提供
Contact details & message preview|聯絡資訊與訊息預覽
CONTACT|聯絡
NOW / STUDIO JOURNAL|近況／工作室記事
In progress.|持續進行。
With intention.|帶著明確的方向。
Currently exploring AI writing feedback, developing research prototypes and connecting learning with creative engineering.|目前探索 AI 寫作回饋、開發研究原型，並持續連結學習與創意工程。
Last curated 2026-12-09 · Dates identify source records or portfolio edits, not inferred project completion.|最後整理：2026-12-09。日期代表來源紀錄或作品集更新，不推定為專案完成時間。
Recent|近期
updates.|動態。
Project|專案
changelog.|版本紀錄。
Added|新增
Changed|調整
Fixed|修正
Known Issues|已知限制
Portfolio|作品集
A clearer connection between research questions, engineering artifacts and public learning notes.|更清楚地串連研究問題、工程作品與公開學習筆記。
Unfinished Tales · v0.24.7|糖果屋逃脫冒險 · v0.24.7
The public release record adds a seventh trial entry while preserving the original adventure save. External release claims are source-reported.|公開版本紀錄新增第七個試玩入口，並保留原始冒險存檔；外部發布聲明依來源記錄呈現。
AI writing feedback · ongoing|AI 寫作回饋 · 進行中
The existing research record compares feedback with and without an ELL label. Results are not yet public.|既有研究紀錄比較有無 ELL 標籤的回饋，研究結果尚未公開。
Collocation research · Fukui|搭配詞研究 · 福井
First-author English oral presentation. An invitation to submit an extended paper is recorded separately from acceptance or publication.|第一作者英語口頭發表；延伸投稿邀請與接受、正式出版分開記錄。
Public content relationships, search, themes, audience modes, Lab, Garden and CV preview|公開資料關聯、搜尋、主題、瀏覽視角、實驗室、知識花園及履歷預覽
Editorial homepage and project explorer|編輯式首頁與作品探索器
Heavy global image preloads and nested-route compatibility|全站大型圖片預載與子路由相容性
Formal CV PDF and public email have not been supplied; full 3D and hosted AI remain planned|正式履歷 PDF 與公開信箱尚待提供；完整 3D 及託管 AI 後端仍列於規劃
Seventh trial entrance using the original ending sequence|沿用原有結局流程的第七個試玩入口
Source-reported release; no production writes or game completion tested by this portfolio update|版本資訊來自外部紀錄；本次未寫入正式服務或測試完整通關
'''

if __name__ == '__main__':
    target = Path(__file__).resolve().parent.parent / 'static/i18n/translations.json'
    pairs = json.loads(target.read_text(encoding='utf-8'))
    lookup = {pair[0]: i for i, pair in enumerate(pairs)}
    for line in COPY.strip().splitlines():
        en, zh = line.split('|', 1)
        if en in lookup:
            pairs[lookup[en]] = [en, zh]
        else:
            lookup[en] = len(pairs)
            pairs.append([en, zh])
    target.write_text(json.dumps(pairs, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(pairs)} bilingual entries')
