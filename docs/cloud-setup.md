> **2026-12-02 連線更新：** 擁有人已提供替代 VL4 `/exec`（見 `cloud-config.js`）。舊網址在測試裝置顯示 Google Drive 無法開啟，並非有效保存確認。現有安裝保留原 Apps Script 專案、原試算表及密碼；不要依下方「首次安裝」步驟另建或清空資料。新網址仍須指向原 VL4 資料，執行身分為擁有人、存取為任何人、允許網站來源 `https://tzechingchan0605-cloud.github.io`。本環境的 Google 網域連線受限；未聲稱已驗證正式 Google 儲存。
>
> **Connection update:** the owner supplied a replacement collector URL. Existing installations must keep the original project, spreadsheet and password; new-installation instructions below are not migration instructions. Verify owner execution, Anyone access and the exact website origin. Real Google storage remains unverified from this network-restricted environment.

> **補交反思最新版本**：按擁有人要求，姓名／班別學號／電郵任一項配對即可補交，不需電郵驗證。沿用原試算表、專案、密碼及 /exec，依[更新指引](reflection-recovery.md)更新原部署即可，毋須 MailApp 授權。以下新建專案步驟只適用首次安裝，不用來搬移或清空現有學生資料。

# VL4 專用 Google 雲端設定 / Dedicated VL4 Google cloud setup

**目前狀態 / Current status:** `cloud-config.js` 的 VL4 `/exec` 已與擁有人最新部署網址核對相同。擁有人已完成編輯器只讀檢查（通過）、Execute as: Me、Who has access: Anyone 及重新發佈，但保存仍失敗。現有專案不需重新初始化。正式 Google 儲存及跨裝置讀取尚未驗證。完整答案及圖片會保存本機，未收到後端保存確認的資料會保留在待傳佇列。自動測試攔截 Google 請求，不會傳送測試學生資料至正式收集端。

The configured endpoint matches the owner's deployed URL. Editor read checks and owner/Anyone deployment settings passed, but saves still fail; do not reinitialize the existing installation. Live Google storage and cross-device reading remain unverified. Complete answers and images stay backed up locally; unacknowledged records remain queued. Browser tests intercept Google requests and never submit synthetic student records to production.

## 現有安裝：VL1 式 JSON 呼叫更新

本版標記為 **`VL4_RPC_JSON_20261202_1`**。參照擁有人提供的 VL1 `collectorBridge`，改用單一 JSON 字串入口／回覆，避免把業務錯誤只交給 Google 失敗回呼。保留原 VL4 的工作表、驗證、研究 ID、題目及評分；不搬入 VL1 的資料結構。既有直接 `saveRecord`／`listRecords` 入口仍供快取頁面使用。

1. 開啟[完整 Code.gs 更新頁](https://tzechingchan0605-cloud.github.io/Antibiotic/cloud-collector-update.html)，按 **Copy updated Code.gs**，在原專案 **Editor → Code.gs → 全選替換 → Save**。
2. **Deploy → Manage deployments → Edit → New version → Deploy**，沿用目前 `/exec`、原試算表、私人屬性及密碼。毋須 Run、setupCollector、密碼重設或資料清理。
3. 開啟[線上版本核對](https://tzechingchan0605-cloud.github.io/Antibiotic/cloud-live-check.html)。`reportedRevision` 須等於上述標記；`rpc: PASS` 表示實際 Google JSON 入口已回覆。`storage` 只核對範圍可編輯狀態及配置容量分級，不讀學生答案、不寫入、不更改佇列。`NOT_SUPPORTED`／`unreported` 表示無法確認這個新版入口。
4. 在原學生裝置、同一瀏覽器重新整理後按 **重試同步 / Retry sync**；再由教師重新讀取同一 ID／最新版本。健康檢查通過不等於保存已成功。

同版本補傳若只是 JSON 物件欄位次序不同，可確認為同一內容；任何答案、陣列次序、型別或其他欄位的差異仍屬衝突。此比較不改寫原 JSON／SHA256；更新後舊分塊及未索引候選仍保留。恢復核對期間不要執行 `pruneOrphanChunks_`。Google 私人部署必須由擁有人完成；GitHub 發佈只更新網站及可複製來源。

## 繁體中文設定步驟

1. 使用你自己的 Google 帳戶建立一份**新的 VL4 Google 試算表**及**新的獨立 Apps Script 專案**。不要沿用 VL2 試算表、正式 `/exec` 網址或學生資料。試算表不需公開共用。
2. 可將 `google-apps-script/VL4-collector-single-file.gs` 貼入 `Code.gs`，無需另建 HTML。也可使用原有兩檔版本：`google-apps-script/Code.gs` 加上名為 **Bridge** 的 `google-apps-script/Bridge.html`。
3. 開啟 Apps Script 的「專案設定」→「指令碼屬性」，新增以下私人屬性。**不要在聊天、前端、Git 或試算表儲存教師密碼。**

   | 屬性 | 內容 |
   | --- | --- |
   | `SPREADSHEET_ID` | 新試算表的 ID；單檔版本亦接受完整試算表網址，若由試算表開啟 Apps Script，可自動偵測而省略此屬性。 |
   | `SETUP_TEACHER_PASSWORD` | 密碼管理器產生的隨機密碼，程式最低接受 12 個字元。 |
   | `ALLOWED_APP_ORIGINS` | VL4 網站的完整來源，例如 `https://yourname.github.io`。多個來源以逗號分隔，不含路徑、結尾斜線或萬用字元。開發時可另加 `http://localhost:4173`（應與實際伺服器埠號一致）。 |

4. 單檔版本在 Apps Script 編輯器選取 **`setupCollector`** 並執行；兩檔版本執行 **`initializeVL4_`**。首次執行時，使用擁有者帳戶授權試算表存取。此函數使用 `SpreadsheetApp.openById()`，不使用 `SpreadsheetApp.getUi()`。尾端 `_` 令初始化函數無法經 `google.script.run` 公開呼叫。
5. 初始化完成後，確認試算表出現 `VL4_Records` 及 `VL4_PayloadChunks`。私人屬性會新增 `TEACHER_PASSWORD_SALT`、`TEACHER_PASSWORD_HASH` 和 `CURSOR_SECRET`，並刪除明文 `SETUP_TEACHER_PASSWORD`。保留其餘屬性。請自行保存原始教師密碼，日後在教師儀表板輸入。
6. 選擇「部署」→「新增部署」→ 類型「網頁應用程式」。**執行身分選「我」（擁有者）；誰可以存取選「任何人」**。部署並完成 Google 授權，複製以 **`/exec`** 結尾的網址。不是 `/dev`、試算表網址或編輯器網址。部分學校 Workspace 管理政策不容許「任何人」；這種情況需由管理員允許，或使用可公開部署的自有帳戶。
7. 將該 **VL4 新網址**填入 `cloud-config.js` 的 `CLOUD_ENDPOINT`。前端沒有教師密碼。網站必須以 HTTP(S) 伺服器開啟，不能直接使用 `file://`。請直接開啟 VL4 網站；嵌在另一網站的 iframe 中運行尚未驗證。
8. 更新程式碼後，使用「部署」→「管理部署」→ 編輯現有部署 →「新版本」→「部署」。保留同一部署網址；只儲存編輯器內容不會更新已發布版本。若建立了新部署，需更新前端網址，並重新部署前端網站。

教師密碼重設：在私人指令碼屬性加入新的 `SETUP_TEACHER_PASSWORD`，由擁有者從編輯器再次執行 `initializeVL4_`。新密碼會取代舊雜湊，明文屬性再次被刪除。不要刪除 `SPREADSHEET_ID` 或公開屬性值。

## English setup steps

1. With your own Google account, create a **new VL4 Google spreadsheet** and a **new standalone Apps Script project**. Keep the spreadsheet private. Do not reuse the VL2 spreadsheet, production `/exec` URL or student data.
2. Paste `google-apps-script/VL4-collector-single-file.gs` into `Code.gs` with no separate HTML file. Alternatively use the original two-file version: `google-apps-script/Code.gs` and an HTML file named **Bridge** containing `google-apps-script/Bridge.html`.
3. Open Apps Script **Project Settings → Script Properties** and add the private properties below. Never place the teacher password in chat, frontend code, Git or a spreadsheet.

   | Property | Value |
   | --- | --- |
   | `SPREADSHEET_ID` | The new spreadsheet ID. The single-file version also accepts its full URL; spreadsheet-bound projects detect the ID automatically and may omit this property. |
   | `SETUP_TEACHER_PASSWORD` | A random password generated by a password manager; the code requires at least 12 characters. |
   | `ALLOWED_APP_ORIGINS` | Exact VL4 website origins, comma-separated. Example: `https://yourname.github.io`. No path, trailing slash or wildcard. For development optionally add `http://localhost:4173`, using your actual server port. |

4. For the single-file version, select and run **`setupCollector`**. For the two-file version, run **`initializeVL4_`**. Authorize spreadsheet access as the project owner. Initialization uses `SpreadsheetApp.openById()` and does not need a spreadsheet UI. The trailing underscore prevents public invocation through `google.script.run`.
5. Verify that the spreadsheet now has **`VL4_Records`** and **`VL4_PayloadChunks`**. Initialization creates private `TEACHER_PASSWORD_SALT`, `TEACHER_PASSWORD_HASH` and `CURSOR_SECRET` properties and deletes the plaintext setup password. Keep these properties. Retain the original teacher password privately for entering into the dashboard.
6. Choose **Deploy → New deployment → Web app**. Set **Execute as: Me (the owner)** and **Who has access: Anyone**. Authorize and deploy, then copy the URL ending in **`/exec`**. Do not use `/dev`, a spreadsheet URL or the script editor URL. School Workspace policies may prohibit anonymous web apps; the administrator must permit this, or the owner must use an account that allows it.
7. Set the **new VL4 URL** as `CLOUD_ENDPOINT` in `cloud-config.js`. The frontend never contains the teacher password. Serve the website over HTTP(S); `file://` is unsupported. Open VL4 directly in the browser; running the whole application inside another website's iframe has not been validated.
8. To publish later backend changes, choose **Deploy → Manage deployments → Edit → New version → Deploy**. Keep the existing deployment URL. Saving files in the editor alone does not update the deployed version. A newly created deployment requires updating the frontend endpoint and republishing the frontend website.

To reset the password, set a new private `SETUP_TEACHER_PASSWORD` property and run `initializeVL4_` from the owner's script editor. This replaces the hash and removes the new plaintext property. Keep `SPREADSHEET_ID` and other private properties intact.

## 運作及安全範圍 / Behavior and security scope

- **獨立命名空間 / Isolation:** 模組為 `VL_BIO_ANTIBIOTICS`；本機佇列、完整備份和確認鍵均以 `vl4.antibiotics.cloud.` 開頭。工作表獨立命名為 `VL4_Records` 和 `VL4_PayloadChunks`。切換帳戶不能刪除舊探究或待傳佇列。
- **本機優先 / Local first:** 每次 `enqueue(record)` 先序列化完整快照並寫入本機備份及待傳佇列，再開始網路請求。同一 ID 的高版本取代低版本；同版本內容不可更改。應用每次修改快照均增加 `version`。離線錯誤保留資料並以延遲重試；恢復網路及重試按鈕均可補傳。
- **真實確認 / Real acknowledgment:** `iframe load`、橋接握手、健康頁及請求發出不代表已保存。只有後端回傳 `saved:true`、正確模組、正確探究 ID 及足夠新的 `acceptedVersion` 才清除該佇列項目。確認同時與使用的 VL4 網址綁定；空佇列但沒有保存確認不會宣稱已同步。狀態只描述本機待傳資料。
- **完整圖片 / Complete images:** 完整 JSON 拆成最多 40,000 字元的片段，以固定 `json:` 文字前綴保存，避免單一儲存格超過限制及學生文字變成公式。清單讀取時依順序重組，再驗證 SHA-256。保存先寫入片段，再更新該探究的唯一索引列，最後執行 `SpreadsheetApp.flush()` 才確認。重試不新增第二份探究；亂序舊版本不覆蓋新版本。試算表配額、Apps Script 執行時間、瀏覽器儲存配額和可用容量仍適用。
- **教師存取 / Teacher access:** 指定教師電郵只控制介面路由，不能讀取資料。每一頁清單都驗證密碼，游標經 HMAC 簽署及限時有效；前端取得全部頁及正確總筆數後才回傳完整陣列。任何頁失敗均拒絕整次讀取，不以部分資料代替全班紀錄。清單以首頁開始時的筆數為快照邊界；讀取期間新加入的探究會於下次重新整理出現。
- **密碼 / Password:** 密碼只在目前頁面的輸入及傳輸中使用，不寫入本機、答案、操作事件、Excel 或日誌。後端保存隨機鹽值與 SHA-256 雜湊，採恒定迴圈比較。SHA-256 並非慢速密碼衍生函數，故須使用高熵隨機長密碼；此服務不是學校身分認證或通用帳戶系統。
- **來源驗證 / Message validation:** 後端橋接頁只服務 `ALLOWED_APP_ORIGINS` 中的完整來源。兩端檢查來源、來源視窗、模組、隨機通道及請求識別碼；前端驗證 Google 來源及自己 iframe 的子視窗後，固定該來源及視窗。後续傳訊不使用 `'*'`。Google HtmlService 的內層沙盒 iframe 能透過此方式連線，但正式 Google 網頁仍需實際瀏覽器驗證。
- **示範排除 / Demonstration exclusion:** 前端和後端均拒絕 `demo:true`、非 VL4 模組、教師角色及教師電郵的學生保存請求。教師示範不應傳入 `enqueue`。學生寫入端是匿名教學收集端：姓名、班別和電郵是學生自報，不能證明其身分。請保護部署網址及按學校政策管理資料。
- **維護 / Maintenance:** 每次新版保存會留下不再使用的舊片段；它們不是額外的探究紀錄。擁有者可在備份後從編輯器執行私人 **`pruneOrphanChunks_`** 清理孤立片段。不要手動修改資料索引或片段；格式或校驗失敗會阻止清單讀取。

## 隔離測試與正式驗證 / Isolated tests and live validation

Run `node --test tests/cloud-sync.test.mjs`. These tests cover local-first persistence, immutable snapshots, offline preservation, retry, acknowledgment validation, concurrent newer edits, teacher/demo exclusion, full paging, authentication failure, origin/window/channel/request-ID checks, server idempotency, stale requests, large images, chunk checksums and secret initialization. All transports and Google APIs are mocked. No live endpoint is contacted.

正式驗證尚未完成。取得新的 VL4 `/exec` 後，先建立一個**另外的測試試算表和部署**，用非學生的測試資料驗證以下情況；正式收集端不要接收自動測試資料。

Live validation remains outstanding. After obtaining a new VL4 `/exec`, use a **separate staging spreadsheet and deployment** with non-student test records. Do not send automated test fixtures to a production collection service.

1. 在兩個獨立瀏覽器或裝置登入學生與教師；學生完成探究及圖片，確認後端保存後出現「已確認同步」，教師密碼驗證後能讀取同一完整資料。 / Use separate student and teacher browsers/devices, submit answers and an image, verify a confirmed save and the matching complete teacher record.
2. 測試離線、重新上線、重新整理和重新傳送同 ID/version；後端不應產生重複探究，較低版本不應覆蓋較高版本。 / Verify offline recovery, refresh, retry, idempotency and stale-version protection.
3. 用超過 25 筆測試紀錄驗證全頁讀取和全班 Excel；錯誤密碼或任一頁失敗須阻止全班匯出。 / Verify more than 25 staging records, complete paging, workbook export, incorrect-password rejection and blocking export after a page failure.
4. 檢查教師示範不在學生表格或 Excel，設計圖片及原始研究計劃完整，且新登入不刪除其他探究。 / Verify demo exclusion, complete designs and original plans, and preservation of other inquiries on new login.
5. 驗證網站網域已加入允許來源，瀏覽器沒有 Google Cookie、學校政策或沙盒限制所造成的連線錯誤。 / Verify allowed origins and any Google cookie, school policy or sandbox limitations in the actual browser.

本文件不要求分享教師密碼。正式部署只能由擁有者在 Google 帳戶內完成；此交付沒有代為部署或宣稱跨裝置 Google 收集已成功。

No sharing of the teacher password is required. The owner must complete deployment within their own Google account; this delivery does not claim that live cross-device Google collection has already succeeded.


## 最後版本／報告仍舊時

先參照[紀錄恢復流程](record-recovery.md)。2026-12-01修正已開啟報告未隨重新讀取更新、讀取回覆次序及離開教師介面仍留舊報告的問題。網站會顯示本次讀取的資料版本；查看紀錄會重新讀取。沿用現有save/list收集介面及既有密碼，不需重設試算表才能套用網站修正。若真的缺少雲端 payload，才按原瀏覽器補傳及原始試算表核對處理。


<a id="read-only-check"></a>
## 執行清單無法打開時：只讀檢查 / Read-only check

1. 開啟 [VL4 檢查複製頁](https://tzechingchan0605-cloud.github.io/Antibiotic/cloud-check.html)，按 **Copy diagnostic**。
2. 在原 Apps Script 專案按 **Editor**，在 **Files** 旁按 **＋ → Script**，命名 **VL4Check**。在新檔案貼上程式，**保留原 Code.gs**。
3. **Save** 後，頂部函數選單選 **checkVL4Cloud → Run**。若 Google 要求授權，使用擁有人帳戶授權原有試算表存取。
4. 從 **Execution log** 複製 **VL4_CHECK_RESULT** 那行。檢查結果沒有密碼、試算表 ID、電郵或學生答案。**此檢查不用 Deploy，不用重跑 setupCollector。**

The helper is a separate file, not a collector replacement. It reads private setting-presence flags and the two header rows, never student rows or payloads. It does not initialize sheets, write a test submission, change Script Properties, reset credentials, create/delete files or deploy. The pasted owner-supplied legacy collector was separately exercised with an isolated two-answer inquiry: save/list round-tripped the same ID and answers, and its generated bridge parsed successfully. This does not verify the real private configuration or Google permissions.

| 結果代碼 | 下一步 |
| --- | --- |
| SPREADSHEET_ID_MISSING / SPREADSHEET_ID_INVALID_FORMAT | 在原專案的 Script Properties 核對原 VL4 試算表 ID；不要建立替代空表。 |
| SPREADSHEET_PROPERTY_CONTAINS_URL | 原屬性是完整網址；核對同一份原表，使用網址 `/d/` 與下一個 `/` 之間的 ID。檢查本身不會修改屬性。 |
| GOOGLE_AUTHORIZATION_REQUIRED | 使用專案擁有人帳戶完成 Google 要求的試算表授權，再重試；不要傳密碼。 |
| SPREADSHEET_ACCESS_DENIED / SPREADSHEET_ID_OR_ACCESS_ERROR | 核對原 ID 是否有效及擁有人是否可存取原表；不需公開試算表。 |
| RECORD_SHEET_HEADER_PROBLEM / PAYLOAD_SHEET_HEADER_PROBLEM | 保留原表，核對 VL4_Records、VL4_PayloadChunks 名稱及原標題，不自行清空或改原答。 |
| READ_CHECKS_PASSED_ONLY | 只證明編輯器下的只讀檢查通過。仍需核對實際部署版本／Execute as 身分及原學生裝置的同 ID 保存確認；沒有執行寫入測試。 |

The page checks a pinned SHA-256 of `google-apps-script/VL4_Check.gs` before copying. Rebuild with `node scripts/build-cloud-check.mjs` (also in `npm run build`) after editing that source. It never loads the student bundle, examines browser records or contacts Google. No changes are made to worksheet questions, assessment, Excel formulas or cloud records by viewing/copying this helper.


## 只讀通過而保存仍失敗：固定階段代碼

擁有人已回報 READ_CHECKS_PASSED_ONLY，並確認 Execute as: Me、Who has access: Anyone；重新發佈舊碼仍回傳 CLOUD_REQUEST_FAILED。這些結果沒有執行寫入，不能證明原範圍可編輯或原實際保存已成功。

網站已修正通用 Google RPC 錯誤後一直重用舊連線的問題，但擁有人仍回報失敗；這不是已確認正式根因的證據。請使用上方本次 JSON 更新及線上版本核對流程，避免只依編輯器 Save／Deploy 推斷實際載入版本。獨立 VL4Check 檔案仍可保留。

- SAVE_READ_INDEX_* / SAVE_READ_EXISTING_*：讀取原索引或原快照的階段。
- SAVE_CHUNKS_FORMAT_* / SAVE_CHUNKS_WRITE_* / SAVE_CHUNKS_FLUSH_*：新內容分塊的格式、寫入或確認階段。
- SAVE_INDEX_FORMAT_* / SAVE_INDEX_WRITE_* / SAVE_INDEX_FLUSH_*：原 ID 索引的格式、寫入或確認階段。
- SAVE_RPC_*：Google 呼叫尚未取得可分類的保存結果；需核對實際執行版本及呼叫層。
- 後綴 PERMISSION / AUTH_REQUIRED / LIMIT / RANGE / ACCESS / SERVICE / ERROR 是固定分類，不包含原始私人訊息，亦不是自動判定根因的證據。

VERSION_CONFLICT、RECORD_PROTECTED 等既有保護碼照舊保留。失敗仍不回傳保存成功，不移除待傳紀錄、不刪原分塊；原索引可能仍指向舊可讀版本。若最後 flush 已寫入但回覆失敗，原 ID／版本的相同重試仍可取得重複確認。**不要執行 pruneOrphanChunks_**；尚未被索引的新分塊可能包含待核對的最後作答。

The complete update keeps the same module, storage schema, JSON prefix, checksums, original evidence and update order. The mapper is generated from the application’s literal error-code allowlist and fixed stage/reason values; raw messages and arbitrary uppercase private text never become public error codes. Both Google RPC page forms share it. Existing password hashes, including earlier ten-character setup passwords, remain valid without reset. The teacher report, XLSX format, questions and rubric are unchanged. Student reflection recovery remains hidden.
