> **目前暫停學生入口**：依老師最新要求，登入頁「補交反思」按鈕及提示已隱藏，待現有 Apps Script 更新後再按老師要求開啟。`ui-config.js` 的 `REFLECTION_RECOVERY_ENABLED=false` 控制此入口；功能程式及學生資料保留。下列說明供重新開啟時使用。

# 補交反思／Reflection recovery without verification codes

依擁有人最新要求，學生毋須電郵驗證碼或已驗證登入。沿用原個人資料表單；補交只需姓名、班別學號或電郵任一項與原紀錄相符。開始新探究仍須填妥原有必填資料。

## 更新現有 Google Apps Script 一次

GitHub Pages 發佈不會修改已部署的 Apps Script。網站遇到舊收集端會顯示免驗證碼版本更新提示，不會呼叫舊寄信流程。

1. 先備份目前原始 VL4 試算表（含 `VL4_Records`、`VL4_PayloadChunks`）。**沿用現有專案、試算表、密碼及 /exec，不要另建、清空或搬移學生資料。**
2. 將本 repo 的 [VL4-collector-single-file.gs](../google-apps-script/VL4-collector-single-file.gs) 完整替換現有專案的 `Code.gs`。它已包含共用服務，不要另加 `reflection-service.gs`。兩檔專案則同步更新 `Code.gs` 與 `Bridge.html`。
3. 「部署 → 管理部署 → 編輯原有網頁應用程式 → 新版本 → 部署」，沿用原網址。保留原執行身分、存取設定及所有既有 Script Properties。

**不用執行電郵授權函數、不寄驗證信、不重設密碼。** 新版沒有 MailApp 呼叫。評分分頁在老師首次匯入分數時建立；補交本身不用初始化新分頁。

本工作環境沒有擁有人的 Google Apps Script 登入，不能替擁有人更新部署。GitHub 上的完整程式及網站可直接更新，正式收集端仍需擁有人執行以上步驟。

## 簡化後的學生流程

1. 在原資料表單填寫相同姓名、班別學號或電郵任一項，按「補交反思」。不必另外填舊電郵或收驗證碼。
2. 搜尋以任一項相符為準，統一大小寫、Unicode 字形及首尾空白。只找同一 VL 已遞交的紀錄，未遞交草稿不列入。
3. 若多項資料有填寫，優先取相符項數最多的學生資料組，毋須另外增加必填項目。只對應一位學生時直接顯示其選中提交；多位學生同等相符時，先顯示姓名、班別學號及遮罩電郵讓學生點選本人；選取前不顯示作答或分數，不把全班最高分當成該學生的紀錄。
4. 在選定學生的多次提交中，最高有效數值分數優先，同分用**原始遞交時間**最新的一次。0 是有效分數；空白／待評不是 0。全部已確認未評分時取最新；有任何尚未同步評分的候選時，清楚標示暫時選出，不能確認最高分。
5. 同頁顯示原始時間、分數狀態、是否最新、原答案及原學習重點。學生勾選本人作答確認後，才開放原有反思題及提交。已有反思顯示「已完成」，不覆蓋。
6. 找不到紀錄時返回核對輸入或聯絡老師。返回及重新搜尋不建立新探究。

這是擁有人指定的**資料配對**，不是身份驗證。系統不顯示「身份已驗證」；知道相符個人資料者可能搜尋到對應紀錄。確認方格是學生本人聲明，不是電郵或學校登入證明。姓名、班別學號或電郵不一致的資料組分開列出，不能在無法判定時自動合併不同人的答案。

## 分數及老師工作

原有人工評分先保存在老師下載、評改的 Excel，網站不會自動取得離線檔案。教師儀表板的「匯入已評改 Excel 分數」以原網站匯出的教師評分頁按**原紀錄 ID**配對，仍需教師密碼；學生補交免驗證不會解除教師全班讀取或評分匯入的密碼保護。

匯入後，分數另存在原試算表 `VL4_Grades`，不改學生原文。空白分項不覆蓋先前有效分數；首次匯入的空白／待評明確保留未評分，0 保留已評零分。未知 ID、版本不符、非法分數或未計算公式會拒絕匯入。必要時在 Excel 開啟、重算及儲存，再匯入。分散於多個檔案的評分須由老師核對及匯入，未齊全時維持暫時選取提示。

## 資料保留及 Excel

搜尋和選擇不寫入學生資料表、答案、圖像、事件、計時或本機紀錄。伺服器只使用 15 分鐘暫存補交連線保存候選範圍及選定 ID；它不是身份驗證，不存入 localStorage 或 Excel。

提交只接受該次搜尋所選紀錄的 ID，並在鎖內重讀原紀錄；不接受瀏覽器傳入整份替代答案。姓名、原始遞交時間、原答案、原始／首次／最後快照、量度、模型、圖像、計時、研究 ID 及原分數保留。只更新反思、相關提交／保存時間、版本及完成狀態，另附 `reflectionSupplement` 與補交事件；原反思草稿及舊 payload 批次仍保留。補交 metadata 以 `identityMethod: profile-match-no-verification` 如實標示，不能當成已驗證登入。

重複點擊及重試只更新原索引列。已完成便回傳原已保存反思，不新增另一行，不以重試文字覆寫。原紀錄已被更新則要求重新核對；舊頁面的遲到上傳不能蓋掉已補交內容。

老師按「重新讀取全班並匯出 Excel」產生新版報表，答案及補交反思在同一 ID 的同一行，顯示已完成。其他不同探究 ID 仍保留。已同步分項及有註記的原總分快照保留；公式仍拒絕非法分項。舊下載檔不會自動修改，重新評改仍由老師處理。

補交不自動增加能力分或原活動用時；研究者可依補交 metadata 另行核對研究分析安排，不冒充原 15–20 分鐘內首次作答。

## English

Students can recover a submission by **any one matching name, class/student number or email**, without an email code or verified login. The existing form accepts a single recovery search field while the normal new-inquiry requirements remain unchanged. More supplied matching fields help resolve shared classes without being mandatory. A unique best-matching student group opens directly; equally matching people produce a simple name/class/masked-email choice before any answers are shown. This is unverified profile matching by the owner's instruction, not authentication.

Highest-score selection, original-time tie-breaking, real zero versus unmarked/unknown scores, student confirmation, same-record reflection patching and idempotent retry remain in place. Teacher class reads and marked-Excel score imports still require the teacher password. Re-export Excel to obtain the reflection in the original answer row. Original evidence and grades are preserved; downloaded files do not update automatically.

Update the code in the **same existing Apps Script deployment** once. No MailApp authorization, verification email, new spreadsheet, password reset or endpoint change is needed. GitHub publication cannot update a deployed Google project on the owner's behalf.

## 可重跑的隔離檢查

```sh
npm test
npm run test:browser
npm run test:xlsx
node scripts/check-reflection-xlsx.mjs
```

實際 Excel 重算需要 LibreOffice（或 `SOFFICE_PATH`）；教材重建依賴見 paperwork/README.md。測試不使用正式學生帳戶、密碼或郵件。
