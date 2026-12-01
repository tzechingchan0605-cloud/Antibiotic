# 補交反思／Verified reflection recovery

本功能沿用 VL4 原紀錄，不建立第二次探究。學生填寫姓名、班別及電郵後，可選「開始探究」或「補交反思」。已登記電郵的擁有者才可查看其紀錄；表單本身不是經驗證登入。

## 現有 Google Apps Script 必須由擁有人更新一次

GitHub Pages 部署不會改動 Google Apps Script。網站遇到舊收集端時，會顯示需要老師更新的訊息，不會改用不安全的公開搜尋或本機身份代替驗證。

1. 先備份目前原始 VL4 試算表（含 `VL4_Records`、`VL4_PayloadChunks`）。**沿用目前 Apps Script 專案及 SPREADSHEET_ID；不要另建試算表或清除舊資料。**
2. 從本 repo 的 [VL4-collector-single-file.gs](../google-apps-script/VL4-collector-single-file.gs) 取得完整新版，替換現有專案的 `Code.gs`。它已包含共用補交服務，不要再加入 `reflection-service.gs` 作第二份程式。若沿用兩檔專案，則同步更新 `Code.gs` 與 `Bridge.html`。
3. 保留既有 Script Properties：`SPREADSHEET_ID`、`ALLOWED_APP_ORIGINS`、密碼 salt/hash 及 `CURSOR_SECRET`。**毋須重設密碼、重跑初始設定或更換收集網址。**
4. 擁有人在編輯器執行 `authorizeReflectionRecovery_`，授權寄信及試算表存取。此步驟建立 `VL4_Grades`，不發驗證信、不改原答案。寄信限額及學校郵件政策仍可能限制寄送。
5. 「部署 → 管理部署 → 編輯原有網頁應用程式 → 新版本 → 部署」，沿用原 `/exec`。保留原有執行身分與存取設定。
6. 用授權的測試帳戶核對收信及完整流程；不要把老師密碼或驗證碼放入聊天、GitHub 或公開截圖。

本工作環境沒有登入擁有人的 Google Apps Script，所以不能代替擁有人授權、更新部署或宣稱正式驗證信已寄出。網站及後端原始碼可先部署至 GitHub。

## 驗證及紀錄選擇

- 搜尋採姓名、班別、電郵任何一項相符；清除頭尾空白、統一大小寫及 Unicode 字形。
- 學生須另外確認舊紀錄已登記的電郵；若資料表單電郵填錯，可在驗證步驟改填原電郵。驗證碼只寄到實際紀錄上的電郵，不能轉寄到任意新地址。
- 驗證前不回傳紀錄 ID、答案、分數、同班名單或候選數量。班別相符不等於紀錄屬於本人。無法驗證時聯絡老師核對；不設繞過驗證的補交通道。
- 驗證碼 10 分鐘有效、最多五次嘗試，寄送有間隔、每電郵及全服務的限制；驗證成功後使用 15 分鐘短期記憶體權限。碼及權限不存入學生答案、Excel、事件或 localStorage。
- 驗證後只在同一已驗證電郵的候選紀錄內選擇：最高數值分數優先，同分按**原始遞交時間**最新；0 是有效分數，空白／待評不是 0。
- 全部候選均已確認未評分時取最新。只要有一筆缺少同步狀態，便顯示「評分資料未齊／暫時選出」，不宣稱已確定最高分。匯入只涵蓋部分紀錄時仍不宣稱資料齊全。
- 顯示原始時間、分數或未評分、原有答案及原學習重點。若選中的是較早一次，另顯示最新遞交時間。核對及勾選本人確認後才開放反思。已有反思則顯示已完成，不覆寫。

## 分數存放位置及老師工作

原有人工評分先保存在老師下載、評改的 Excel，**網站不會自動知道離線檔案的分數**。教師儀表板新增「匯入已評改 Excel 分數」，以原網站匯出的「教師評分」頁按紀錄 ID 對應。不同題目／rubric 版本分開檢查，不按姓名、電郵或班別猜測配對。

成功匯入後，分數及人工分項另外保存在原試算表的 `VL4_Grades`，不塞入或改寫學生原文。空白分項不覆蓋先前已同步的有效分數；首次匯入的空白／待評紀錄明確記為未評分。數字 0 保留為已評零分。已知分數的修正須匯入明確數值。未知 ID、版本不符、非法分數或未計算公式會拒絕匯入。必要時先在 Excel 開啟、重算及儲存，再匯入。

選取工作紙不會把老師電腦上所有其他 Excel 自動掃描或上傳；老師需主動選擇已評檔。若曾有多份分散的評分檔，須先核對並匯入所有適用紀錄。尚無法核對的紀錄維持評分資料未齊。

## 更新、重試及 Excel

補交 API 只接受驗證權限綁定的原紀錄 ID，不接受瀏覽器傳入整份替代答案。伺服器重讀原紀錄，保留姓名、原答案、原始提交時間、原始／首次／最後快照、量度、模型結果、圖片、計時、研究 ID 及原分數；只更新反思、反思時間、版本、保存時間與完成狀態，另附 `reflectionSupplement` 及一項補交事件。原本已存在的反思草稿也保留在補交 metadata；舊 payload 批次保留，不自動清理。

提交及重試均在同一鎖內更新原索引列。已完成時回傳原已保存反思，不新增第二行或以重試文字覆蓋。學生補交前若原紀錄版本已改，要求重新核對。補交完成後，舊頁面的遲到上傳不得還原／覆蓋補交內容。

網站沒有直接修改老師已下載的 Excel。老師使用「重新讀取全班並匯出 Excel」重新產生報表；答案與補交反思在原 ID 的同一行，狀態為「已完成」。其他真正不同的探究 ID 仍各自保留，不能按學生姓名合併刪除。先前同步的分項及總分保留；已匯入的原總分明確註記為教師評分快照，其公式仍拒絕非法分項。若需重新評補交反思，老師在新 Excel 評改後再次同步。

反思補交不自動增加能力分，不把補交通訊用時加入原活動時間。研究者可依 `reflectionSupplement` 辨認補交資料，另行決定研究分析安排；不冒充原 15–20 分鐘內首次作答。

## English operational notes

The owner must replace the existing collector code, run `authorizeReflectionRecovery_` to authorize verification mail, and publish a new version of the **same deployment**, retaining the same spreadsheet, properties and endpoint. GitHub publication alone cannot authorize Google mail or update a deployed Apps Script.

Candidate matching is tolerant, but disclosure is restricted to the verified registered mailbox. Selection prefers the highest synchronized score, with original submission time as tie-breaker. Zero is graded; missing scores are unknown, and explicitly unmarked scores remain unmarked. Incomplete coverage is always labelled provisional. Teacher-marked Excel files must be imported by original record ID. Scores are stored separately in `VL4_Grades`.

Supplement submission patches only the selected original record’s reflection and related completion metadata. Existing answers, evidence, original timestamps, scores and old payloads are retained. Repeated clicks/retries return the same completed record. Re-export the class Excel to obtain one updated answer row for that ID. Existing downloaded files do not update themselves. Re-marking a late reflection remains a teacher decision, not an automatic score increase.

## 可重跑的隔離檢查

```sh
npm test
npm run test:browser
npm run test:xlsx
node scripts/check-reflection-xlsx.mjs
```

實際 Excel 重算需要 LibreOffice（或設定 `SOFFICE_PATH`）；教材重建依賴見 paperwork/README.md。測試不使用正式學生帳戶、密碼或郵件。
