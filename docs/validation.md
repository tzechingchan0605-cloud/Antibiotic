# 教師列表與第04步按鈕 · 2026-11-29（香港）

核對VL2網站實際載入的app.js?v=34，與main原始碼SHA-256相同。VL4教師列表改為學生姓名／電郵、班別及學號、進度、觀察準確度、總用時、更新時間、學習報告七欄；進度用獨立標籤，讀數與完成狀態不混為能力分。觀察準確度顯示正確／已確認項數，依VL4原readingCheck及±1mm／無區0mm規則，完整探究最多12項，不複製VL2的16項。未確認或重新編輯的讀數不計。總用時使用已保存的階段有效秒數，日期用Asia/Hong_Kong。紀錄ID仍在報告及查看按鈕提示中保留。

恢復上次被環境啟動失敗阻塞的按鈕修改：「觀看學習重點以回答反思題目 →」，只把「回答反思題目」標紅。以白底維持紅字在深色按鈕上的對比；英文同步。提交確認、缺答導引、答案鎖定、提交後揭示學習重點及反思後PDF閘門保持。

69項Node與8項瀏覽器測試通過，覆蓋準確度容差／缺答／未確認／舊6mm資料、用時與香港日期、HTML跳脫、只讀及語言切換不改資料，七欄雙語列表、桌面及360px手機、查看紀錄與PDF閘門，以及完整學生提交／反思流程。兩語桌面／手機列表與按鈕已截圖視覺檢查。隔離Google-origin收集端測試涵蓋多裝置、教師驗證、完整分頁重讀、錯誤密碼與後頁失敗拒絕部分匯出；沒有寫入正式收集端或讀取正式學生資料。

十份教材下載及三PDF預覽、面板切語言／延遲回應、缺檔／損壞／過期、教師／示範入口與下載前後非空作答、圖像、事件、計時、儲存及真Excel內容一致。沿用v12題目／R4規準，UI字典更新後依現有npm build同步重建bundle、HTML、CSS版本、教材來源、manifest及checksum。兩語學生／答案各4頁、D各4頁，24頁PDF全文、字型≥11pt、選項／提示、四點懸掛縮排、單行板號、姓名欄、色彩、頁界及毫米比例檢查通過。

實際XLSX另經LibreOffice重算：全0為0、滿分29；空白、負數、超限、小數、文字及文字數字均不產生有效總分。既有評分、歷史版本分表、學生原文、研究ID及雲端佇列保持。新環境缺少系統安裝權限，本輪以官方Debian套件在工作區解開可攜式LibreOffice，透過原有SOFFICE_PATH執行，沒有修改系統或專案權限設定。

發佈後須另查遠端commit、Pages部署、網站實際載入bundle及十檔checksum。以下為歷史驗證；本環境現已可讀取GitHub Pages，舊的網域限制描述只屬歷史記錄。

---

# WS4 v12：無編號標籤、可見生長區及需知縮排 · 2026-11-10（香港）

共用圖A取消三個標籤前的編號，保留橙色擴散箭嘴／句子，新增「可見細菌生長區／Visible bacterial growth」。新標示線指向原有點(91,213)，距紙碟中心約75 SVG單位，處於半徑54的清晰區外、半徑91的平板內，沒有指向紙碟或清晰區。WS從同一SVG語言標籤與線端位置重排，標籤字體11pt；沒有新增問題或改模型／評分。

需知四點使用懸掛縮排。修正繁中圓點在LibreOffice為全字寬而Pillow量度較窄的差異；實際PDF逐點核對首字及全部續行的X座標，兩語學生／答案共16點，誤差低於0.2pt。四個紙本版本各四頁、D各四頁；24頁文字、字型、頁界、姓名、色彩、完整選項／提示及毫米比例檢核通過。兩語首頁與原生SVG實際視覺核對，Chromium檢查兩語所有圖A文字在viewBox內且互不重疊。

66項Node及五項教材瀏覽器測試通過，含兩語十檔下載、三PDF預覽、切語言及延遲回應、手機、教師／示範、缺檔／損壞／過期，以及下載前後作答、繪圖、事件、計時、儲存及真Excel內容不變。正式Google請求被攔截。R4／29、WS24、歷史規準、Excel公式、資料模型及學生原文保持。

教材版本、manifest與十檔checksum重新建立。部署及遠端檔案另核對；直接github.io連線仍受環境限制。實際印刷與15–20分鐘試教仍須研究者核對。以下為歷史驗證。

---

# WS4 v11：瓊脂板欄加闊 · 2026-11-10（香港）

2.1第一欄由1.8cm改2.8cm，顯示「瓊脂板 1／2／3」各單行；英文Plate 1／2／3同樣單行。紀錄項欄仍6.4cm，四個樣本欄各2.3cm，樣本格左右各2pt留白，保留12pt文字、完整欄名及整表18.4cm寬度。兩語學生／完整答案PDF與可編輯Word各四頁，D各四頁，下載及預覽依新版本重建。同輪將VL、WS、對照提示、報告及Excel的「獨立變量」統一為「自變量」，英語及iv識別碼保持。資料、量度比例、R4／29及WS24評分不變，不需另改Excel公式。

實際Word轉PDF後，24頁文字、字型、頁界、提示、完整選項、姓名欄、紅字／藍答案及毫米比例檢核通過；在表格第一欄逐項核對三個板號均同列顯示，並視覺檢查兩語學生／答案量度頁。66項程式測試及五項教材瀏覽器測試通過，含十檔下載、三PDF預覽、切語言、手機、缺檔／損壞／過期及下載前後學生紀錄／真Excel內容不變。實際產生及重新讀取的XLSX欄名已確認使用「自變量」，分數／公式未改。沒有正式雲端寫入。

部署及遠端十檔checksum另核對；直接github.io連線仍受環境限制。以下為歷史驗證。

---

# WS4 v10／R4：最後題取消引用要求 · 2026-11-10（香港）

兩語VL與WS最後題刪去引用讀數／數據要求，保留有效樣本選擇與抗性選擇的因果解釋。答案版、教師唯讀／學生報告、D、教學大綱、配對及README同步。R4首範疇改為樣本判斷，其他三個因果範疇不變；反思8／VL29／WS24保持。舊R3證據要求及歷史23／32分規準保留，混合版本Excel分表，不改學生原文、圖像、事件或雲端資料。

66項Node測試、7項瀏覽器測試通過。覆蓋新舊規準、舊題幹、四種版本混合匯出、整數／範圍驗證、空白／0、兩語十份教材下載及三類預覽、切語言含延遲回應、缺檔／損壞／過期、手機、教師／示範與完整VL探究提交／反思／兩語學生PDF流程。教材下載前後非空答案、繪圖、事件、計時、儲存與同一匯出函式產生的真Excel內容一致；正式Google請求被攔截。教師儀表板移除本機Excel匯出與JSON匯入按鈕及處理程式；兩語均不再提供，既有本機／雲端資料保持。隔離Google-origin收集端測試確認剩餘全班Excel每次重新驗證並讀完所有雲端分頁，錯誤密碼或後頁讀取失敗均不下載部分資料，不接觸正式收集端。

實際XLSX經LibreOffice重新計算，R4全0得0、滿分29，空白／負數／9分超限／0.5小數／文字／文字數字均不產生有效總分；混合R3／R2／歷史版本保留分表與原規準。六人工欄仍整數、原有公式閘門與條件色彩保持，題目／評分版本與反思欄名更新。

六份Word實際開啟並轉PDF，兩語學生／答案各四頁、D各四頁；24頁完整文字／選項／提示、字型≥11pt、紅字／藍答案、姓名同列、頁界及灰階通過。最後題與兩語參考答案實際視覺核對。實際量度圖直徑在模型／紙碟0.35mm內，教學容差±1mm保持。教材manifest及十檔checksum均依新來源重建。

部署、遠端commit及十檔checksum另核對；環境不允許直接github.io連線。實際列印與15–20分鐘試教仍須研究者核對。舊下載Excel不會自動更新，須另行保存已評版本後重新匯出。

以下為歷史版本。

---

# WS4 v9：橫排變量、模型讀數及最新文字 · 2026-11-10（香港）

圖A四箭嘴及②句橙色，取消②引線；VL／報告／WS共用圖源。照片旁需知置中下移，編號、符號及方格續行懸掛縮排。WS情境依授權精簡並標紅三詞組，變量改三列橫排表，完整七個候選因素／順序保留。表內紀錄名稱為「清晰區的存在」／「清晰區的總直徑 (mm)」。2.2改「清晰區的總直徑平均值計算」；有效樣本選項含C並以逗號分隔；「抑制效能」與刪去不用位置的指示標紅；整合題／VL共用來源改「引用數據支持你的判斷」。兩語同步。

第三紙本種子改1982，沿用原generateResult，三板X18.7／18／17.7、Z26.1／27.8／26.1，Y／C皆0；均值X18.1、Z26.7。圖、參考讀數及D均從同一來源建立。原模型、評分、學生紀錄及雲端功能保持。

實際LibreOffice打開六份可編輯Word並輸出PDF，兩語學生／完整答案及D各四頁。24頁PDF文字、字型≥11pt、姓名同列、完整選項與提示、紅字／藍答案、頁界及灰階通過；四份學生／答案全部頁面視覺核對。每份實際PDF十二個圖的直徑在模型／紙碟0.35mm內，學生容差仍±1mm。65項Node及5項教材瀏覽器測試通過：十檔下載、三PDF預覽、切語言及延遲舊回應、手機、教師／示範、缺檔／損壞／過期。下載前後學生非空作答、繪圖、事件、計時、儲存與真Excel內容一致，正式Google請求被攔截；本輪未改Excel評分公式。另通過一項完整VL學生流程：跨語言探究、鎖定、反思及兩語學生PDF匯出。

教材版本v9與內容checksum隨來源重建。部署、遠端commit及十檔checksum另核對；本環境限制直接github.io連線，不以GitHub原始檔代稱直接網站測試。實際印刷比例及15–20分鐘試教仍須研究者核對。

以下為歷史驗證，舊種子、行距、頁數與文字不適用v9。

---

# WS4 v8：按頁分配行距 · 2026-11-08（香港）

兩語學生／答案保持四頁，依各頁實際剩餘空間調整正文、選項、表格及題間距。繁中正文22–25pt、選項22–25pt、表格按頁20–28pt；英文較滿頁面不強行加距，第2／3頁小幅增加。保留12pt正文、11pt單行括號提醒、全部題目及作答區，量度圖不縮放。

學生版正文末端（不計頁尾）繁中約794／744／774／769pt，英文795／765／795／802pt，減少前版第2–4頁大片空白。24頁實際PDF文字、字型、完整選項、頁界、姓名、灰階、毫米比例及單行提醒通過；兩語學生／答案全部頁面視覺核對。五項教材瀏覽器測試通過，含十檔下載、三PDF預覽、切語言、手機、缺檔／損壞／過期以及資料、繪圖、事件、計時及真Excel內容不變；正式Google請求被攔截。評分、模型及原紀錄未改。

以下為歷史版本。部署及遠端檔案另核對；本環境仍限制直接github.io連線。

---

# WS4 v7：回復四頁及括號解說調整 · 2026-11-08（香港）

依最新要求，兩語學生／答案PDF及Word均回復四頁，部分1回到首頁；刪WS的指定MRSA抗性補充句。照片的真菌、清晰區及菌落括號解說統一#607D85。繁中無可見生長提醒11pt、獨立一行，為擴散說明第3行。正文及選項仍12pt，必要位置改18pt行距、表格20pt，保留所有題目、選項與作答區。圖A及量度圖的實際比例、連線、來源與評分不變；英文括號說明維持11pt，依英文長度換行。

兩語十份教材及預覽同步更新，manifest頁碼和checksum重建。24頁實際PDF完整文字、字型、頁界、色彩、灰階及毫米比例檢查通過，四份學生／答案逐頁視覺核對；驗證部分1在首頁、已刪句不出現，以及繁中括號提醒單行11pt。65項Node及5項教材瀏覽器測試通過，含十檔下載、三PDF預覽、手機、語言切換、過期／缺檔／損壞及學生資料／真Excel內容不變。正式Google寫入被測試攔截。

以下為歷史版本，六頁或舊行距說明不適用v7。直接github.io連線仍受環境HTTP政策限制；部署與遠端檔案另核對。

---

# WS4 v6：WS1行距、需知編排及標示線 · 2026-11-08（香港）

依本輪連續批註調整：照片8.6cm、右側收窄並只放第1／3／4點，擴散第2點放在下方A圖旁，Word文字仍可編輯。照片菌落線直接接到「菌落」詞旁；清晰區標籤在其連線上方。VL及紙本圖A的①接紙碟中央、③接清晰區內；紙本連線目標直接從共用VL SVG讀取，避免兩份手抄。實際Chromium中兩語標籤均在圖框內，沒有Cairo預覽器不支援textLength造成的假裁切。

量度提示逐字改為「請用直尺通過圓心量度總直徑（包括紙碟）；無紙碟外清晰區時記錄為0 mm。量度容差：±1 mm。」並同步英文；學生／答案移除100%列印提示及20mm校準線，保持原清晰區／6mm紙碟的實際毫米比例。教師印前仍以6mm紙碟檢查，指引保留實際大小列印說明。

實際讀取WS1學生Word中的Reference Normal樣式（1.5倍、段後5pt），改用同一正文／MC設定；表內1.2倍、段後3pt。中文實際PDF連續單行選項起點距超過37pt（WS1為38.05pt），不再以固定18pt聲稱相同。保留12pt正文、11pt提示及圖字、原作答空間與完整題目；較寬行距版本學生／答案兩語均六頁。D繁中六頁、英文五頁，下載README標明中／英頁數。沒有新增題目或改模型、題型、配分及學生紀錄。

`npm run build`、`npm run paper:check`、65項Node及5項教材瀏覽器測試均通過。實際打開全部Word並輸出PDF，35頁全數檢查完整文字／選項／提示、姓名同列、紅色概念、藍色答案、灰階、字型及頁界；全部頁面視覺核對。從四份實際PDF量度全部十二圖中直徑，輪廓線補償後仍在模型／紙碟數值0.35mm內，教學容差維持±1mm。兩語十檔、三類PDF預覽、切語言的延遲回應、手機、教師／示範入口及缺檔／損壞／過期均通過。測試攔截正式Google寫入；下載前後非空作答／繪圖、事件、計時、儲存及真Excel內容相同。本輪沒有改Excel公式，先前重算檢查見下方v5記錄。

Pages沿用main根目錄，自動部署及正常非強制push。遠端commit與教材checksum另核對；本環境不允許直接連線github.io，不能以替代來源冒稱直接網站驗證。實際紙本印刷與15–20分鐘試教仍由研究者核對。

以下為歷史版本記錄，舊頁數、檔名及校準線不適用v6。

---

# WS4 v5：實體尺及需知重排驗證 · 2026-11-08（香港）

兩語學生／完整答案PDF及可編輯Word均四頁，D兩語各四頁。照片標籤重新分道，歷史附註／來源從學生頁撤去並留在D；MRSA定義只在部分1情境。需知四點與VL原圖A列印重排版，括號保留無可見生長不代表全死；抗性比例上升已可能降低效果，不必完全佔滿群落。結論移第4頁，括號中列X/Y/Z/C/沒有樣本；VL同步加入C，仍能讀取舊組合字串。

第3頁三張量度圖放大，去除內置尺。圖中的清晰區及6mm紙碟按1:1印刷大小，學生自備毫米尺，提示100%／實際大小與±1mm容差，並有20mm列印校準線。實際四份PDF共48個直徑的灰階像素邊緣經印刷單位換算，補償輪廓線寬後均在模型／紙碟數值0.35mm內；不是只檢查SVG宣告。外觀灰階可分辨。三組固定種子／generateResult及其原有結果不變；均值依自身數據±0.1mm，量度不重複扣分。印刷縮放不算學生能力錯誤。

實際打開兩語Word並經LibreOffice輸出同份PDF，24頁全數通過文字、字型、頁界、姓名同列、完整題目／選項／提示、紅色概念、藍色參考、無答案洩漏及灰階圖檢查，全部頁面視覺核對。正文及選項12pt、圖字／提示最少11pt，正文與MC18pt行距、數值表20pt，自由作答線深灰1pt／26pt；整合題四行。沒有縮字以湊頁。

`npm run build`、`npm run paper:check`與PDF檢查通過；65項Node及完整22項瀏覽器測試通過（2.4分鐘）。真XLSX經LibreOffice重算，0／29分滿分／空白／負數／超上限／小數／文字／數字文字均通過；混合新舊29／23／32分、資料驗證、色彩、圖像及公式保留。C誤選不會被忽略，分數與舊紀錄不改。兩語十檔、六預覽、面板切語言、手機、教師／示範／學生入口、舊語言延遲回應、缺檔／損壞／過期均通過；下載前後作答、繪圖、事件、計時、localStorage及實際Excel內容相同，測試攔截正式Google寫入。

Pages仍沿用main根目錄與既有自動部署；先核對遠端未有新提交，正常非強制push，保留既有雜湊bundle。部署另核對遠端commit／Actions；本環境對github.io的HTTP403限制不應被描述為已直接開啟線上頁面。研究者仍需試印100%比例、試教15–20分鐘、共同測驗及評分者一致性；程式測試不能證明實際教學成效。舊下載Excel不會自動更新。

以下為歷史版本檢查，舊版頁數與檔名不適用本版。

---

# WS4 v4 修訂檢查

依本輪截圖重新排版：照片與標籤在左、課題需知在右；部分1採用完整VL研究情境；原需知量度段落刪除；1.4取消包含第一次及1–20列舉，合併次數／原因問題並修正VL共有的字誤；變量為有框線三欄全選項表。2.1每板兩列、四樣本欄，存在判讀為✓／✗；排序改四個手寫欄與／刪去不用位置。VL有效樣本改多選方格，「沒有樣本」與其他選項互斥，舊組合字串仍保留讀取及評分。

固定紙本種子1001、123456789、4294967；結果直接由未改動的VL generateResult取得：X[18.7,18,18.9]、Z[26.1,27.8,27.9]，Y/C無區0。均值18.5/0/27.3/0mm。並非把所有學生的隨機VL改成固定數字；原有結果不重算。課題需知補齊敏感者受抑制、抗性者存活繁殖及遺傳、選擇壓力與比例／藥效可能改變，沒有新增作答題目。

兩語學生及答案Word經LibreOffice實際開啟並輸出PDF，均四頁。D繁中5頁、英文4頁，共25頁PDF內容／字型／頁界／姓名／選項／提示／灰階圖通過檢查；學生與答案逐頁視覺核對。字型12pt、提示及圖內字最少11pt；正文1.15倍、表格與選項20pt、數值表16pt、提示16.5pt參照WS2；自由作答線仍26pt、深灰1pt。已特別處理「、」的CJK字型映射。

65項程式測試及真XLSX重算測試通過；多選陣列與舊字串評分相同，總分仍29，歷史23／32不改。完整22項瀏覽器測試通過（2.4分鐘），涵蓋複選空白閘門、互斥選項、提交後鎖定、雙語、PDF／Word下載及資料不變；Google正式寫入被攔截。下列為上版驗證紀錄，不代表本版頁數或檔名。

---

# 現行 WS4／R3 檢查 · 2026-11-08

兩語學生／完整連答案均四頁，D繁中3頁、英文4頁；十份檔案含原生可編輯Word及由同一Word輸出的真PDF。已檢查23頁實際PDF的字型（最少11pt）、姓名同列、完整候選因素／選項／提示、紅色概念、藍色答案、頁邊界及圖像；三板圖重新繪製，與尺共同1.5pt/mm，灰階像素辨識也檢查。所有四頁學生／答案已逐頁視覺核對。

`npm test` 64項通過。`npm run test:xlsx`以真XLSX經LibreOffice重算，檢查0、29分滿分、空白、負數、超上限、小數、文字及數字文字。混合R3/29、R2/23及歷史32分分表，原資料、圖像、公式、驗證與條件色彩亦有檢查。R3人工整數；歷史版本保留半分規則。實際總分仍需反思提交及全部適用人工欄合法。

教材瀏覽器測試涵蓋兩語十檔、六次PDF預覽、手機、學生／教師、延遲舊語言預覽、缺英文檔不代用中文、損壞／過期、非空繪圖／答案／計時／事件／localStorage與真Excel ZIP內容不變。所有Google正式收集請求在測試中被攔截，沒有真學生雲端寫入。完整 `npx playwright test` 22項通過（2.3分鐘），零失敗；舊「必定失效」文字測試已更新。

已讀取同系列VL1與VL2 repo現行教材與生成來源；先前聊天附件已無法解析，並未假稱讀取該附件。Git讀取main成功，但GitHub Pages與api.github.com被環境HTTP政策403阻擋；已保存網域設定草稿，未經啟用前不能宣稱已驗證線上部署。實際完成時間15–20分鐘、共同測驗、評分者一致性及官方課程資料仍需研究者核對。

以下為歷史驗證紀錄，頁數、教材入口及配分不適用本版。

---

# Current concept-first paper validation (14 October 2026)

WS v2 (`VL4-WS-concept-first-2`, content `e608cf069b6e`) implements self-study without a pre-lesson lecture or VL operation. Concepts and separate worked examples precede guided practice and independent application; C is provided only after B. Both groups use the researcher's 15–20 minute window, with a suggested common 20-minute allocation. Software tests do not establish student completion time.

Both languages have A 2 pages, B 7, C 2, D 8, and a 19-page complete teacher pack. All ten actual PDFs (76 pages including complete packs) passed text, font/glyph, margins, pagination, two-line writing, A/C-first-page identity, staged answers, approved glossary and all 23 alignment rows. Every page was visually reviewed in bilingual contact sheets. Twelve independent static rulers per language retain the fixed seeds 1001/1002/1003 and original `generateResult`, with 41 ticks over 0–40 mm, a geometrically calibrated 6 mm disc, and no clipped ruler text. Actual grayscale evidence was checked for each plate. A/B contain the necessary images, not the independent numeric answers.

Executed results:

- `npm run build` and `npm run paper:check`: passed; all ten PDFs match the current source and checksums.
- `python tests/paperwork_pdf.py`: all 76 actual PDF pages passed.
- `npm test`: 64 passed, zero failures/skips.
- Full `npx playwright test`: all 20 passed. Coverage includes ten bilingual PDF downloads/checksums, five previews, 360 px mobile materials, independent material language, absent student entrance, stale/corrupt rejection, and the existing student, teacher, experiment, startup and isolated cloud workflows.
- Download/preview snapshots retained nonempty canvas drawings, original answers, local records/queue, events and timing; actual Excel ZIP entry contents were identical before and after. Production Google requests were blocked in these tests.
- SHA-256 comparison against the pre-revision baseline confirmed all 14 learner, model, assessment, record, cloud, ruler and glossary source files were unchanged. No Apps Script was added or changed.
- `git diff --check`: passed.

WS task checking is 38 marks for this version's practice; it is not interchangeable with VL's 23-mark activity. Group outcomes require separate common assessments. Researcher checks remain: printed readability, actual 15–20 minute feasibility, common conceptual scope/qualifiers, clarification and feedback consistency, assessment validity and scorer agreement. See [paper instructions](../paperwork/README.md) and [research alignment](paper-research-alignment.md). Live deployment is checked separately after pushing the completed release.

---

# Historical paper-material validation (12 October 2026, Hong Kong)

The teacher paper feature uses the current VL4 activity, not the older activity described below. Current materials: A 3 pages, B 2, C 2, D 6; complete teacher pack 13. Both languages have five real PDF files. All 52 pages across ten PDFs passed content, glyph/font resources, pagination, exact two-line writing areas, identity location, margins and glossary checks; actual pages and grey B renderings were visually reviewed. See [paper instructions](../paperwork/README.md) and [proposal alignment](paper-research-alignment.md).

`npm test`: 63 passed. Full `npx playwright test`: 20 passed (2.7 minutes), including all ten downloads/checksums, preview, mobile, stale/corrupt rejection and unchanged student storage, answers, drawings, timing/events and actual Excel ZIP contents. The blank material builder uses isolated static resources; browser tests block production Google requests. No Apps Script was added or changed.

The older 7 October validation below records a prior task version and network access at that time. Its extension/chart statements and proxy limitation do not describe the current revised task or this release. Live publication of this release is checked separately after pushing the completed materials.

---

# Validation record

Validation was performed in the actual cloud workspace on 7 October 2026 (Hong Kong time), using Node.js 24.19.0 and system Chromium 151 through Playwright. The frontend is a functioning local development application. Saving its reusable environment instructions is separate from publishing a site or a cloud environment snapshot.

Current validation result: **54 Node tests + all 16 browser cases passed**, including eight workflow cases, three staged-preparation cases, the isolated multi-browser collector case and four startup regression cases. The full browser run against `app.bundle.b2cfb2753363.js` passed in 1.8 minutes. A subsequent blank-label restoration fix was checked by rerunning all three staged cases against the final `app.bundle.1db572669172.js`; they passed in 40.1 seconds. The context revision was checked in Chinese, English and at 360 px: only the initial observation is required to continue, the two removed questions are absent from the interface and reports, and the four background facts appear in the learning review notes after submission.

The five numbered VL2 design panels and their answer controls are retained. Chinese and English context/design views were inspected, including 360 px widths. The supplied photo has plain label lines with horizontal label ends and no arrowheads, following the teacher’s annotated screenshot; the label reads 清晰區（沒有可見細菌生長的區域）. Current interface/report/rubric terms use 清晰區 and 菌落, and describe the same type of bacteria without the term 菌株. The control question now asks how to design a control group to investigate whether samples affect bacterial growth; its carrier explanation has been removed. The requested disclaimers, JSON download button and two extra hypothesis fields remain removed. Array-based variable answers preserve original snapshots and grade correctly, while legacy scalar answers remain readable.

## Executed checks

| Check | Outcome | Evidence |
| --- | --- | --- |
| Frozen installation, build and unit/integration tests | Passed | Frozen installation was verified earlier using `bash scripts/install.sh`. This revision completed `npm run build` and all 49 Node tests with zero failures/skips. |
| GitHub Pages startup and recovery | Passed | Reproduced the blank screen with historical HTML/JavaScript from different releases. A content-hashed bundle prevents stale unversioned assets from loading; old caption markup remains compatible. Four tests at the intercepted production HTTPS origin and `/Antibiotic/` path covered successful login/photo loading, cached markup, a missing script and a runtime failure. The reload control preserved saved records. |
| Supplied photograph and bilingual annotations | Passed | The uploaded 352 × 347 JPEG loads successfully with the current server’s `image/jpeg` response. Label endpoints were checked against the photograph; Chinese/English desktop and 360 px mobile views were reviewed with no page overflow. The desktop inquiry/PDF and mobile workflow tests passed after integration. |
| Student, teacher, mobile and PDF browser workflow | Passed | All 8 `workflow.spec.js` cases passed in the final full run. |
| Isolated cross-browser collection and dashboard export | Passed | The additional `cloud-browser.spec.js` case used independent desktop student, mobile student and teacher contexts with an intercepted Google-origin iframe. It verified true save acknowledgement, complete images, failed-save queue/retry, authenticated multi-page reads, fresh real XLSX download and prevention of partial-class export. No live Google request was made and the checked-in endpoint remained empty. |
| Original hypothesis/design/repeat snapshots and independent plate results | Passed | Unit tests and browser revisions retained first/latest answers, original proposal of 2 tests, actual 3 plates, and fixed results. |
| Staged preparation, spreading and disc placement | Passed | Browser and unit cases checked bottom markings, unique labels, loaded dropper and centre placement, vertical-only spreading with rotation, incomplete-coverage gates, correct labelled disc centres, covering/inversion, sequential unlock and independent fixed results. |
| Student measurements, arithmetic and graph behavior | Passed | No-zone 0 mm rule, reading revisions, own-data mean/graph checks, hover without recording, numeric/Enter traversal and wrong-but-complete answer progression tested. |
| Optional extension | Passed | Prediction/reason/fair-comparison gate, fixed results and original extension prediction retained across revisions. Unstarted extension does not block the main flow. |
| Language switching and accounts | Passed | Raw records/current/backup/queue snapshots remained equal across Chinese/English toggles; reload returned to blank Chinese login; separate inquiries remained for repeated emails. |
| Teacher demonstration | Passed | Demonstration produced no student record, queued snapshot or student telemetry. |
| Mobile controls | Passed | 360 px viewport had no unintended page overflow. Manual first-plate preparation, later automatic preparation, magnification, sample selection and table scrolling verified. |
| Real bilingual PDF output | Passed | Actual Chinese and English A4 PDFs generated in Chromium, original Chinese answers preserved, embedded CJK fonts and extracted text checked. Visual review included the shared science diagram. Active-time units were corrected and regression-checked. |
| Actual XLSX output | Passed | Workbook ZIP contents and round-trip images, six sheets, original/latest evidence, formulas, validation, conditional formatting and pending manual scores tested. Chinese contents identical across UI languages. Local/class filenames are distinct. |
| Cloud/backend isolated checks | Passed | 17 tests exercised local-first queue, offline/failure retry, correct save acknowledgements, version order/idempotency, strict message validation, teacher password and complete paging, Unicode-safe image chunks and checksum failures. |
| Corrupt local storage | Passed | Browser and unit checks retained damaged raw values and displayed a storage warning rather than overwriting them. |

## Remaining outside this validation

- Direct verification of the published `https://tzechingchan0605-cloud.github.io/Antibiotic/` site is blocked by this workspace’s network proxy (HTTP 403 / tunnel connection failure). The production-origin tests intercept requests and serve the checked-in static files; they do not claim that the live GitHub Pages deployment has completed.

- `CLOUD_ENDPOINT` is intentionally empty. A new owner-controlled Google spreadsheet and Apps Script `/exec` deployment must be configured, and the actual deployed Google sandbox-frame and cross-device collection verified. The isolated browser test uses an intercepted single Google-origin iframe; the real HtmlService nested-frame deployment remains unverified. Isolated service tests are not a Google deployment.
- A live website deployment and a new cloud environment snapshot are not verified by these checks. The reusable `install_script` and `start_skill` were saved as a configuration draft for environment settings review/publication.
- The revised 23-point rubric (and legacy 32-point rubric) are teaching/research drafts; pilot feasibility, scoring calibration, inter-rater agreement and learning outcomes need researcher assessment.
- The five supplied scientific/history URLs returned proxy HTTP 403, so there is no claim of current live source verification. See the access record in `design-rationale.md`.
- Browser verification uses desktop Chromium and its mobile viewport/touch emulation, rather than a physical iPhone/Android device or a cross-browser Safari/Firefox study.

Screenshots and PDF artifacts under `artifacts/` use generated test identities and simulated data, not real student research records. The distributable ZIP includes the built static app, sources, tests, Google backend and deployment documentation.

## Original repeat-plan wording follow-up

Removed the yes/no repeat question from the interface, completion gate, reports and spreadsheet question columns. The count question now identifies X, Y, Z and the control; the reason question uses the requested wording. Neither answer field has the generic evidence placeholder. English wording is synchronized, and stored original counts/reasons are retained. Validation: build, all 39 Node tests and 3 targeted desktop/completion-gate/mobile browser cases passed.

## Teacher-annotated photo label routing

The three leader lines follow the teacher’s yellow routes in the latest screenshot: horizontal ends near the labels and direct diagonals toward the photographed features. Removed perimeter detours and moved the colony endpoint to the lower white colony (photo coordinates 141.4, 312.2). English explanatory text wraps clear of the leader line. The source photo remains unchanged. Build, bilingual visual review and the desktop inquiry/PDF plus 360 px mobile browser cases passed.

## History attribution, predictions and revised variables

Added the teacher-specified CBS News image-source link and the MRSA note below the 1928 historical paragraph. Updated the hypothesis builder to select individual or combined samples forming clear zones and the sample with the largest zone, including not applicable when no zone is predicted. The no-zone/not-applicable sentence, original/latest prediction export, agar-diffusion hint and bilingual reflection summary were checked. Chinese terminology now uses 瓊脂板 and 樣本. The seven factors follow the requested order with the repeated agar-composition item consolidated; the observation-conditions option was removed as confirmed by the teacher. Five control factors score 0.4 each; old six-control records retain their original grading. Build, all 40 Node tests and all 13 browser cases passed. Desktop Chinese/English and 360 px hypothesis views were visually reviewed, including source placement, link wrapping, no raw translation keys and no page overflow.

## Tool-based preparation and common incubation

Updated the phase-02 materials to match the procedure, including diluted bacterial suspension, four sterile forceps, nutrient-containing agar plates, a marker, dropper and incubator. Generated transparent triangular-loop spreader and open grooved-forceps illustrations appear in the materials, toolbar, cursor and operation animations. Desktop and 360 px materials/bench screenshots were inspected; neither viewport overflowed or raised a JavaScript error. Flip/cover controls sit directly beneath the plate, and the sidebar shows the current hint and eight numbered instructions.

The first plate requires manual preparation. Later plates unlock only after the preceding plate is covered and inverted; assisted spreading and optional automatic steps 1–5 are restricted to plates 2–3. No new result is generated during preparation. All three must be ready before the interface enables the 30°C and 24-hour settings and common incubation. Tests exercise incorrect placement, duplicate labels, premature actions, loaded-tool cursors, animations, the five-second reminder and prevention of duplicate pointer/click selection events. Choosing a blank label after a valid selection restores the saved label and displays a translated prompt; this regression was fixed and checked in the final staged run. Unit cases also retain original answers, separate plate seeds and legacy completed results. Final evidence: all 49 Node tests and all 16 browser cases passed, followed by the three-case staged regression run.

## Parenthetical labels, wording and cartoon equipment

Moved the first-page Continue button to the right. The photograph labels place the fungus remark beneath Penicillium, enclose the explanations in parentheses, and raise the horizontal leader ends beside the main names. Structure endpoints and the source photograph remain unchanged. Removed the repeated fungus parenthetical from the historical paragraph. Prediction options omit 的; the confirmed sentence reads X 紙碟的周圍將會出現清晰區.

Generated mint/teal cartoon tool images following the supplied triangular spreader and open forceps shapes. The material, toolbar, cursor and placement-animation forceps face the lower left. The agar plate material symbol shows its sidewall and depth; the disc-set caption includes C = control. Earlier tool files remain available to cached older bundles. The build now versions both stylesheet URLs to refresh changed layouts and tool orientations.

Chinese/English photo labels and desktop/mobile materials were inspected without text/leader collisions, page overflow or JavaScript errors. Direct interface checks verified first-page button alignment, paragraph wording, all option captions and the confirmed prediction sentence. The desktop inquiry/PDF and 360 px workflow checks passed during the wording revision. On final bundle `app.bundle.948ebc3587b7.js`, all four startup cases and three staged-preparation cases passed (7 cases, 41.4 seconds).


## 2026-10-07 — complete spreading, per-disc sterilisation and magnetic ruler

The repeat-count field now offers 1–20 choices. Generic answer prompts no longer request evidence. The spreader width is doubled and all coverage cells must be reached before disc placement unlocks; a single missing cell remains in step 3. A completed coverage overlay displays an even layer. The rotation caption sits beside the curved green handle.

Forceps, a beaker of alcohol and an alcohol lamp appear together in the toolbar and materials list. Every disc pickup requires a new alcohol-then-lamp cycle, with separate animations, state feedback and recorded operations. Incorrect placement retains the held disc so it can be retried. Automatic repeats record their own four cycles. Disc-tray circles are blank with the sample labels alongside them.

All four placement reminder arrows were checked against the actual dashed-circle centres on a rotated plate with a student-selected label arrangement. Once grouped incubation is complete, the ruler controls move above the eight-step list. Dragging the ruler across a zone diameter attracts its zero to the left edge; while attracted, small movements preserve horizontal alignment and allow vertical adjustment. A larger pull releases it so a different zone can be measured. Attraction also follows rotated plates and does not alter results or fill in readings.

Validation: 53 Node tests passed. The complete 16-test browser suite passed; after refining ruler attraction, the three experiment browser cases passed again, including actual pointer snapping, vertical adjustment, release and acquisition of a second zone. Desktop (1440 px) and mobile (360 px) materials, spreading, arrows and measurement views were inspected; neither viewport overflowed or raised a JavaScript error. The alcohol and lamp animations were additionally exercised with normal motion enabled. JavaScript and CSS versions are updated in the page so previously cached files cannot hide these changes.


## 2026-10-08 — no-zone readings recorded as zero

The student heading is now 清晰區的總直徑 / Total clear-zone diameter, without the decimal-place instruction. The observation-notes column and input fields have been removed. The obsolete 6–40 mm warning and the instruction to enter the disc diameter when no zone is present are gone. Inputs, Enter navigation and confirmation accept 0–40 mm; no-zone samples use 0 in generated results, reference checks and PDF/XLSX exports. No-zone accuracy requires exactly 0 with the presence choice “no”; visible-zone readings retain their existing ±1 mm tolerance. Student averages and graph checks continue to use their own readings. Old saved results and notes remain intact; legacy disc-only reference values are interpreted as absence (0) without rewriting stored evidence.

There is no ruler attraction target for samples without a visible zone. Completing an approach toward a larger zone remains attracted; pulling away still releases the ruler. The new zero workflow was checked at 1440 px and 360 px: all four readings confirmed, both no-zone entries remained 0, no validation toast appeared, the notes column was absent, language switching preserved zero, and neither viewport overflowed or raised a JavaScript error.


Final validation for this revision: `npm test` passed all 54 Node cases and `npm run test:browser` passed all 16 browser cases against `app.bundle.f87f6ec0d3bb.js`. The regression coverage includes zero accepted by Enter and confirmation on every plate, zero preserved after language switching, numeric/reference zero in XLSX, exact no-zone grading, three-column headings, absent note inputs and larger-zone ruler release/reacquisition. The mobile table now fits all three columns without sideways scrolling; the updated desktop and mobile views were inspected after the CSS change.


## 2026-10-08 — measurement navigation and mean-entry formatting

The confirmation message now asks students to measure and record any remaining agar plates. Successful confirmation scrolls back to the plate buttons only while another plate has unconfirmed readings; it does not select another plate or change the student's data. When all plates are confirmed, the page remains at the measurement section. The analysis heading is 總直徑的平均值計算 / Mean total diameter calculation, and the former mean instructions are removed. Generated interface, report and rubric text now names the control C（對照） / C (control), without rewriting student free text or stored sample IDs.

Enter in a mean field accepts a valid value in 0–40, rounds it and displays one decimal place (6 → 6.0; 6.25 → 6.3), saves the formatted value and advances to the next input. Empty, negative and out-of-range means remain invalid. Readings and chart-bar precision remain unchanged. Any changed mean still invalidates chart confirmation.


Validation: all 54 Node cases passed; all 12 selected browser cases (eight workflow and four startup cases) passed across the full run and the focused rerun of mean-entry validation. The mean test waits for the existing debounced local save before checking the persisted formatted value. After the final wording update, all ten report/XLSX tests passed again. An additional desktop/360 px review confirmed the scroll-back location, new heading, absence of the old instructions, C labels, 6.0 / 0.0 / 6.3 formatting, stored means and preservation across language switching, with no page overflow or JavaScript errors. Published bundle: `app.bundle.d8d6ea3e2769.js`.

## 2026-10-08 — revised analysis and antibiotic learning points

Removed the student bar chart, optional disc-content extension and former analysis/knowledge questions. Phase 4 now contains five radio-choice questions numbered 1, 2, 4, 5 and 6, with a structured conclusion at 3. The conclusion selects effective X/Y/Z samples and four ranking positions, with Not applicable in positions 3–4; MRSA spelling is corrected. The C (control) question asks specifically about the antibiotic-free comparison without using the growth term. Means remain entered from the student’s own observations; no answer is autofilled. All required choices must be completed, but incorrect answers can be submitted. Enter on the last mean focuses the first MC question.

The Learning points heading is enlarged and the Learning review notes heading removed. The integrated content explains visible inhibition versus complete killing, clear-zone size and diffusion, why the largest zone cannot determine the most suitable patient treatment, antibiotic overuse/misuse, resistance genes and selection of resistant bacteria, and the connection to failure of the antibiotic in the scenario. Figure A uses the teacher’s requested antibiotic-diffusion wording. The text explains decreasing concentration with distance, inhibition thresholds, disc content, susceptibility and test conditions as sources of different zone sizes. The two diagrams stack on phones; desktop Chinese/English SVG bounding-box checks found no clipped labels or page overflow. English diagram labels use ordinary numerals so circled-digit font fallback cannot show missing glyphs.

Current PDF/XLSX exports include the five MC answers and selected conclusion, with no chart or extension section. `analysisVersion: 2` identifies the revised draft rubric: 23 points, with seven manual fields and five one-point MC tasks; it does not penalise removed tasks. Legacy records retain their original answers, chart, extension and 32-point rubric. Mixed-version exports use separate scoring sheets. Rendering and exporting do not rewrite stored records, first/latest readings, original plans or event history.

Validation: all 56 Node tests and the complete 16-case Chromium browser suite passed. After the English diagram-numeral adjustment, the complete student inquiry/bilingual-PDF and new MC/conclusion desktop/mobile checks passed again (2 focused cases). Real XLSX files were inspected, including mixed-version score sheets, pending/manual formulas and retained evidence. Final bundle: `app.bundle.453d7ed437d3.js`. These are local/isolated checks, not a verification of the deployed GitHub Pages site or a live Google collector.


## 2026-12-01 — fresh teacher reports and final-answer cloud confirmation

Reproduced a stale-view defect with an isolated collector: the class list contained the final answer while the open read-only report retained an earlier selected-record clone. Refresh now rebinds that report; View performs a fresh authenticated class read; late older requests cannot replace newer responses. Closing/reopening the teacher session clears old report content. The report identifies its read version, saved time and inquiry ID. No records are merged by email.

Final submission records the version requiring confirmation and separately displays pending/error/confirmed cloud status with retry. Startup/online/page-return recovery requeues the highest unambiguous durable local snapshot without rewriting original/current/backup records. One failed inquiry no longer blocks others. Transport timeout resets its iframe for retry. Primary local-save failure leaves submission editable; secondary current-cache failure cannot prevent enqueue of an already durable record. Active learning time stops at final reflection submission.

Validation on the final build `app.bundle.1796c19aa64b.js`:

- 77 Node tests passed, including durable local recovery, per-record acknowledgments, queue isolation, timeout reconnection and three read-only original-XLSX recovery cases.
- All 25 browser cases passed before the final login-clearing/timing refinements; the final 11-case targeted run passed afterward. It covered fresh selected reports, View without manual refresh, out-of-order replies, teacher relogin, actual offline final submission/reload/resend, desktop/mobile materials, language switching, stale/corrupt materials and no-write demonstration behavior.
- The final offline browser case preserved the exact final answer, original snapshot, design and timing; teacher reads displayed that recovered answer. Every Google request was locally mocked or blocked; no synthetic production writes occurred.
- A final one-case offline workflow rerun also passed with 390 px captures of the final-save notice and refreshed teacher version panel; both were visually inspected with no horizontal overflow.
- Real PDF/DOCX validation passed for all ten generated materials (24 PDF pages): pagination, fonts, identity fields, red/blue styling, physical diagram measurements and checksums. Paper version remains 12; only source fingerprints/file checksums changed because shared application sources changed.
- Real XLSX recalculation checks passed: zero, maximum 29, blank and invalid negative/overflow/fraction/text/numeric-text cases. Existing rubric versions, formulas and scoring are unchanged by this storage/display fix.

The private recovery utility validates original collector payload chunks, indexed metadata and SHA-256, reports newer unindexed batches as candidates, and excludes ambiguous/broken records. Tests prove the source XLSX remains unchanged. No real student spreadsheet or authenticated production class response was available during this verification; these checks do not establish that every real student's final answer is already recovered. See [record recovery](record-recovery.md).


## 2026-12-01 — verified missing-reflection submissions

Added the existing-form choice, registered-mailbox verification, authenticated same-ID reflection patch, score-aware selection and teacher marked-XLSX import. The selected original submission, latest submission time, score coverage, original evidence and existing learning points are shown together; a personal-record checkbox gates reflection editing. Existing completed reflections are read-only. Recovery views omit reference answers/marking indicators. Language switches preserve the draft/confirmation, and recovery does not create a new local inquiry or synchronization queue.

Backend collectors are generated from one selection policy and reflection service by `node scripts/build-collector.mjs` (also part of `npm run build`). Existing module IDs, keys, endpoint, original record/chunk schema, research questions and rubric versions remain unchanged. Public class reads remain teacher-authenticated. Registered-email verification is required for student disclosure; class matching alone never releases peers' data. Older collectors produce an explicit owner-update message rather than an insecure fallback.

Executed evidence:

- 90 Node tests passed, including seven recovery/XLSX cases and six independent preservation cases reviewed using GPT-6.1 Sol with high reasoning.
- All 28 final Chromium browser cases passed (4.1 minutes), including the three new end-to-end recovery cases; desktop/mobile and the existing full inquiry workflow remain passing.
- Recovery browser cases use the actual Bridge.html and generated Apps Script code under isolated service mocks. They cover one mistyped name/class/email, same-class peers, earlier highest score, equal scores, real zero versus unmarked, confirmed all-unmarked, provisional missing scores, no disclosure before verification, owner upgrade required, draft-preserving bilingual switching, mobile layout, actual teacher score import and a fresh one-row completed XLSX export.
- Preservation tests compare complete research sheets before/after lookup/verification, preserve unrelated raw text/unknown fields/images/measurements/original snapshots/timing/events, retain prior chunks and prior reflection drafts, and simulate interrupted writes and stale clients. Retry produces one supplement event and one indexed record. Blank imports cannot erase prior totals/manual marks; historical client-supplied scores cannot become trusted grades. Invalid imports leave existing sheets untouched.
- Actual LibreOffice recalculation passed for ordinary and imported-score XLSX files: genuine zero/prior total retained, and negative, overflow, fractional, text or numeric-text manual pastes rejected by formula guards. Current unimported scoring remains R4/29, with legacy versions separate.
- All ten material checksums and 24 real PDF pages passed again, including Word/PDF pagination, fonts, labels, answer spaces, red/blue styling and physical diameter measurements. Paper content remains version 12; build-source fingerprints are refreshed.

No tests read or write production student records or send real email. Production Google Apps Script owner authentication is unavailable here: GitHub publication does not update its deployed code or grant MailApp scope. Owner authorization and update of the same deployment, followed by authorized real-mail testing and importing the teacher's marked files, remain necessary. Follow [the upgrade and teacher workflow](reflection-recovery.md). Existing downloaded Excel files are never modified automatically.


## 2026-12-01 follow-up — owner-requested one-field recovery, no verification

This follow-up supersedes the earlier email-code recovery instructions. The owner explicitly requested recovery without verified identity: any matching name, class/student number or email is sufficient. The existing form now enables recovery from a single field while retaining all normal new-inquiry requirements. If more fields are supplied, the most matching student-data group is preferred without making those fields mandatory; equally matching people produce simple name/class/masked-email choices before answers. Ranking remains highest score within the selected student's submissions, followed by original submission time, with provisional score coverage retained.

All OTP sending/checking and MailApp usage were removed from both generated collectors and the active interface. The new `reflection-profile-v2` capability prevents accidentally invoking the old code-verification protocol. Matching is explicitly not labelled authenticated identity. The short-lived selected-record session still binds updates to the chosen original ID/profile/version and its confirmation checkbox. Supplement metadata truthfully records `profile-match-no-verification`.

Validation:

- All 91 Node tests passed, including any-single-field lookup, additional-field disambiguation, no mail calls or email-code functions in either collector, shared-class selection, session expiry, highest/tied/zero/unmarked selection, one-row completed Excel and full data-preservation/idempotency cases.
- All 28 browser cases passed (4.0 minutes). A focused three-case rerun also passed (11.2 seconds) after the final best-match preference update. The mobile supplement view was visually inspected without horizontal overflow.
- All ten new material checksums and all 24 actual PDF pages passed. Lesson wording, questions, rubric versions and worksheet material version 12 remain unchanged; generated source fingerprints are refreshed.
- The prior actual XLSX recalculation results still apply: `reports.js`, `rubric.js` and score import/export formulas were not changed in this follow-up. Browser export checks exercise the new selection path using genuine XLSX files.
- GPT-6.1 Sol high reasoning independently reviewed the current data-preservation changes read-only and found no new update/idempotency defect. Additional isolated checks covered switching matched groups and rejected cross-record IDs.

No production records or real email were used. GitHub publication updates the frontend and downloadable collector source, not the already deployed Google project. The owner must publish the revised code to the same existing Apps Script deployment once; no MailApp authorization, password reset, spreadsheet migration or endpoint change is required. Teacher class reads and score imports retain their existing password protection. See [current recovery instructions](reflection-recovery.md).


## 2026-12-01 follow-up — submitted cloud reports, teacher PDF copies and temporary recovery pause

Reproduced the reported View failure against the prior code: holding its redundant second class read kept the report hidden after clicking View. The regression now opens the already loaded submitted cloud record without another request and scrolls to the report/PDF controls. The teacher web list never substitutes local records, and excludes unsubmitted inquiries. Failed refreshes retain the last complete successful cloud snapshot with a clear message; Excel export still requires a new complete successful read and preserves all source records, including drafts.

Unsubmitted reflection drafts are removed only from cloned display/PDF copies. Original cloud/local records, raw Excel evidence, scores, IDs, snapshots, images, timing and events are not rewritten. Submitted inquiry PDFs may be saved by the teacher even if reflection is pending; the original student PDF gate remains unchanged. The button opens the browser print window for Save as PDF, retaining the `VL4_class_name` filename and original report format. No sending service is invoked. Both report and PDF show the submitted-version marker and original timestamps.

New inquiry submissions record `inquirySaveVersion`; final reflections retain `finalSaveVersion`. The large student success heading and receipt require an acknowledgment of that inquiry ID and version. Local-only/pending/failed saves never show success and retain retry. New markers do not migrate or rewrite older records; old records use their saved version as fallback. The isolated complete workflow confirms that the teacher's cloud report has the same ID/submitted version and final answer after an offline retry/reload.

The owner also requested temporarily removing the student recovery entry while Apps Script has not been updated. `ui-config.js` defaults `REFLECTION_RECOVERY_ENABLED=false`; button, hint and click handler are disabled in production. Implementation and records remain present. Only isolated recovery tests replace this flag in mocked bundles; no production query/string/storage override exists.

Final verification:

- All 94 Node tests passed, including source-preserving submitted projections, stable receipts, the teacher print exception and the unchanged student PDF gate.
- All 31 final browser cases passed (4.4 minutes), including full inquiry-to-cloud-to-teacher version checks, immediate View with no second read, refresh failure retention, four real teacher PDFs, bilingual/mobile login recovery hiding, all ten material downloads/previews and actual Excel preservation.
- Four genuine teacher-report PDFs (pending/final reflection in Chinese/English) were generated and read with pdftotext. They include the correct submitted answers, original ID and versions 12/15; pending private drafts are absent, and final submitted reflection is retained.
- All ten current material checksums and 24 worksheet PDF pages passed, including fonts/pagination/labels/physical diameters. Science content, questions and R4/29/WS24 grading are unchanged; build fingerprints refreshed. Existing score formulas and teacher score-import behavior remain unchanged.
- GPT-6.1 Sol high reasoning reviewed the preservation paths read-only and found no blocking mutation or correctness defect. Production student records were not read or written during tests; all collector requests were mocked or blocked.

These changes use the existing save/list collector protocol and require only a website update, no new Apps Script deployment, permission or password change. The separate recovery feature remains hidden until the owner asks to enable it after updating its collector.


## 2026-12-02 — replacement collector, acknowledged saves and cloud progress

The owner’s iPad screenshot showed the configured old `/exec` displaying Google Drive’s “cannot open this file” page. The test account reported pending/failed synchronization, so this was not evidence of a successful save. The owner supplied a replacement `/exec`, now configured in `cloud-config.js`. No student IDs, local keys, answers, original snapshots, cloud schema, passwords or spreadsheet settings are migrated or deleted. The separate reflection-recovery entry stays disabled.

Read the current public `cloud-sync.js` / `cloud-bridge.js` sources (their live Pages bytes match the repository sources) for VL1 (Digestive-System), VL2 (Transpiration) and VL3 (Phototropism). VL4 follows their local-first automatic cloud saving, same-attempt recovery, embedded Google RPC and teacher progress visibility. It retains its own module/protocol, acknowledgment validation and complete paginated class reads; the Google frame remains rendered off screen as in VL2. No changes are made to those other repositories.

Reproduced an additional retry delay: a connection-wide failure retried the same unavailable service for every queued ID. Now the cycle stops at that connection failure and preserves all remaining queue entries/backups; ordinary per-record rejection still permits other IDs to save. Status includes the safe error code, connection/setup/local advice, a non-writing collector check link, a current-inquiry/version receipt and login-page retry. New edits immediately remove the acknowledged-current-answer indication until their own acknowledgment arrives.

At the owner’s latest request, teachers default to all cloud-saved student records, including unsubmitted progress. A submitted-only filter is available. Each draft is clearly labelled with its saved version/time; it never masquerades as a submitted inquiry. View/filter/language changes use loaded cloud copies without new inquiries, local-device reads, cloud writes or evidence changes. Submitted PDF copies and fresh complete-cloud XLSX export retain their existing behavior; filter selection never narrows the export.

Final verification: 105 Node tests passed. The complete browser run passed 32 cases; its one failure was the obsolete submitted-only default expectation. After updating that expectation for the owner-requested saved-progress view, the focused three-case rerun passed, covering all 33 distinct browser cases. This includes the full final-submission/offline-reload/same-ID teacher-report workflow, inaccessible Google error pages, two-answer recovery from login, current-version acknowledgments, authenticated paging, real XLSX exports, bilingual/mobile reports, submitted PDF copies, disabled recovery and all ten material downloads/previews. No product code changed after that complete run.

All ten material checksums and 24 actual PDF pages passed, including Word/PDF pagination, fonts, labels, red/blue styling, answer areas and physical diameters. Paper content remains v12; source/cache fingerprints were rebuilt. Desktop and mobile teacher screenshots were visually inspected. The syllabus interface/procedure notes were updated; learning targets, questions and grading formulas remain unchanged. Tests use only isolated mock collectors; no synthetic students are sent to production. This environment’s network policy does not allow Google Apps Script, so live collector access and recovery of real students remain owner-device checks. A successful Pages deployment proves delivery of the configured frontend, not Google spreadsheet permissions or recovery of every prior answer. Syllabus targets, questions, scoring and XLSX formulas were reviewed and need no changes: current R4/29 and WS24 remain in force.


## 2026-12-02 follow-up — persistent errors while the live save failure is investigated

The owner still reports CLOUD_REQUEST_FAILED after the endpoint update. It is not a successful save and does not identify the underlying Google exception. Actual single-file doGet HTML and the two-file Bridge were executed under isolated RPC tests: BACKEND_NOT_INITIALIZED and VERSION_CONFLICT are returned correctly; unclassified Google errors remain generic without disclosing raw private text. Failed requests leave sheets unchanged; restoring the mock configuration permits a same-ID acknowledgment. No erroneous regex change or other speculative backend fix is included.

Confirmed a separate UI problem: automatic retry hid the error detail shortly after failure. The last safe error now remains visible through pending/retrying states and clears only on acknowledged synchronization. This is memory-only display state; no research record, local key, queue or collector protocol is changed. The recovery entry stays disabled. Investigation of the production failure still requires the original Apps Script saveRecord execution error; Google remains inaccessible from this environment.

Validation: all 107 Node tests passed; five targeted browser cases passed, including visible error retention during automatic retry, disappearance only after acknowledgment, same-ID two-answer recovery, original-storage preservation, disabled recovery and teacher submitted PDF copies. Existing question/scoring/Excel logic is unchanged. The current material fingerprints were rebuilt; their scientific content remains v12.


## 2026-12-02 follow-up — owner-provided collector and editor-only read check

The owner supplied their current single-file collector. Its exact uploaded source parsed successfully, an isolated two-answer inquiry saved/listed the same ID and original answers, and the actual doGet-generated bridge parsed successfully. The upload does not contain private Script Properties or the live exception, so it does not establish the production failure’s cause. The uploaded file is kept outside the public repository; its ten-character setup-password minimum and existing deployment are not changed or reset.

Added a separate `google-apps-script/VL4_Check.gs` editor helper and `cloud-check.html` copy page because the owner could not open execution details. The helper reads only configuration flags and two header rows; it never invokes initialization, save, write, deletion, credential changes or student-row/payload reads. All result fields are fixed statuses; private setting values and raw Google errors are excluded. It explicitly records write/live-deployment checks as NOT_RUN and reports a healthy configuration as READ_CHECKS_PASSED_ONLY. Add it as a separate script and run checkVL4Cloud from the editor; no deployment or replacement of Code.gs is needed.

The copy page pins and verifies the source SHA-256, never loads the student app, reads no student storage and contacts no Google endpoint. Its checksum is rebuilt during npm run build. Tests reject missing or corrupt source before copying. Existing materials stay at v12; their input fingerprints were rebuilt for the updated build command.

Validation: all 117 Node tests passed, including ten read-only/configuration/error-redaction/checksum cases. Eight targeted browser cases passed, including real clipboard copying, mobile layout, rejected corrupt/missing files, all ten material downloads/previews and unchanged records/Excel. All 24 real PDF pages and ten material checksums passed again. No production student data were read or written; current root-cause verification still needs the owner’s private configuration/read-check result or live save exception. The new helper does not itself fix or prove a successful production save.


## 2026-12-02 follow-up — fixed save-stage codes after correct read/access settings

The owner’s actual read-only report passed configuration/header reads. The owner confirmed Execute as Me and Anyone access, then republished the same deployment; the save still returned CLOUD_REQUEST_FAILED. A second uploaded Code.gs was byte-identical to the first. These facts do not identify the native exception or prove write access. No production data or private credentials were obtained.

Both maintained collectors now wrap the same original save operations in fixed stage/reason error codes. The original validation, lock, JSON/checksum/chunk format, existing-ID policy, writes-before-index ordering and acknowledgment-after-flush remain unchanged. Known application codes are retained through a generated allowlist; arbitrary uppercase private text and raw Google messages are excluded. Google RPC string errors are supported, and both real generated bridge forms use the same mapper. Recovery remains hidden in the student UI. No initialization, data cleanup, score/rubric/Excel change or property reset is introduced.

The new cloud-collector-update.html page provides the complete self-contained Code.gs, verified by SHA-256 before copying. The owner must replace the existing Code.gs and publish a New version of that same Google deployment; GitHub publication cannot perform that private owner step. Existing spreadsheet, URL and properties stay in place. The update improves diagnosis and does not by itself establish that the actual Google save problem is resolved. The current deployment URL has also been requested for comparison with the configured frontend.

Validation: all 131 Node tests passed, including native permission/range/quota faults, unchanged prior indexed answers/chunks, successful same-ID retry, interrupted final flush, duplicate acknowledgment and existing ten-character password hashes without resetting properties. All fourteen affected browser cases passed: complete-source clipboard copying and corrupt/missing-source rejection, mobile layout, exact stage-code display, no false acknowledgment, queue preservation, actual Google bridge recovery/score-import flows under isolated mocks, authenticated complete-cloud Excel and teacher PDF reports. An initial new browser assertion captured the pre-debounce record; it was corrected to await the actual typed answer, after which the unchanged product code passed. Existing material checksums remain current. No tests wrote synthetic students to production.


## 2026-12-02 follow-up — rebuild the Google frame after an unclassified RPC failure

Found a concrete retry gap in the frontend: a received CLOUD_REQUEST_FAILED rejected the request but retained the same loaded Google frame. A frame-local expired/stale RPC state could therefore survive every retry. The transport now discards that connection for the generic error and fixed RPC error/service/authorization codes; the next request creates a new frame. Known record-specific errors do not trigger this path. The learned origin/window/channel checks and ID/version acknowledgment rules are unchanged. Pending parallel requests are rejected for safe retry; no queue or backup entry is removed by reconnection.

An isolated frame fixture deliberately keeps returning a failure for the lifetime of its original frame, even after the service is marked restored. The regression confirms a retry replaces that frame without reloading the student page, saves the original ID and typed answer, clears the original queue only after acknowledgment and rejects replies from the discarded source. This demonstrates the retry defect/fix, not the production Google cause. Owners should refresh and retry from the original browser first; the complete Google collector update remains available if stage-level diagnosis is still needed.

All 132 Node tests and fourteen affected browser cases passed. The browser set includes stale-frame recovery, native stage-code display, failed-save preservation, original-browser offline recovery, generated Google RPC recovery/grade import, authenticated cloud paging and genuine XLSX/PDF reports. The standard build refreshed the loaded hashed bundle and material input fingerprints. No production learner record was read or written; real Google saving still requires the original-device acknowledgment and teacher reread.

## 2026-12-02 — VL1-style JSON boundary and deployed-version proof

The owner confirmed that the current /exec exactly matches cloud-config.js, that the complete Code.gs had been replaced, saved and republished as a New version, and that CLOUD_REQUEST_FAILED persisted. The newly supplied working VL1 Code.gs uses a single collectorBridge JSON boundary. VL4 now adopts that boundary while preserving its own module, password hashes, two-sheet schema, IDs, JSON prefix, checksums, chunks, originals, snapshots and scoring. Both request and response cross Google RPC as JSON strings; business errors return sanitized fixed-code envelopes through the normal success channel. Direct legacy save/list functions remain available for cached pages. The browser referrer policy matches the working VL1 default and sends only the public origin.

The shared revision VL4_RPC_JSON_20261202_1 is embedded in both generated collectors, their Google bridge handshake and the independent cloud-live-check page. Its health call does not open sheets; the optional storage check reads only allocation metadata and range edit permissions, never answer values or writes. It explicitly reports saveTest NOT_RUN. Legacy/unreported versions are distinguished from the expected revision, and genuine Google RPC failure still cannot be described as a successful save. The page imports no student application, queue or records. The complete-source copy page remains checksum-pinned.

JSON object-key order can differ between legacy RPC serialization and the string protocol. For the same ID/version only, semantic equality now acknowledges such a duplicate without rewriting the original raw JSON/hash. Arrays retain order; changed answers, types or unknown fields still conflict. Newer versions retain all old and unindexed chunks. An isolated compatibility experiment populated the owner's exact uploaded legacy collector with synthetic evidence plus an unindexed batch, then used the new collector against the same simulated sheets: legacy reads, no-rewrite duplicate handling, preserved original chunks/snapshots/private properties and a one-index-row same-ID update all passed. The uploaded sources remain outside the public repository.

Validation: all **140 Node tests**, **20 affected browser cases**, ten material checksums and **24 actual PDF pages** passed. Coverage includes both real generated RPC bridge forms and a browser JSON two-answer autosave followed by teacher view of the same cloud ID before submission, same-ID retries, retained source pinning, clipboard/version checks on mobile, legacy probe handling, complete authenticated Excel reads, teacher PDF reports and unchanged student data during material access. Word/PDF pagination and physical diagram sizes also passed. Existing R4/29, WS24, syllabus learning targets and XLSX formulas were reviewed and remain applicable; this transport update adds no assessed task. Reflection recovery remains disabled.

No real learner data were read or written. Google domains remain outside this environment's network policy, so these checks do not identify the production exception or establish a recovered real class. Website publication cannot update the private Google deployment: the owner must publish the supplied full source to the same deployment, verify the public revision, then confirm an original-browser acknowledgment and teacher reread. A passing health/editability check is not a write test.
