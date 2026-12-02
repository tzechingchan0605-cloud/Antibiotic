# VL4 · 抗生素研究任務 / Antibiotic investigation

Independent, working bilingual inquiry laboratory based on the supplied VL4 brief and VL2 interface reference. The research proposal informs the scaffolding and assessment; it does not prescribe expected research outcomes. No VL2 source, storage keys, student records or production collection endpoint is changed or reused.

繁體中文預設；右上角可自由切換 English。每次重新載入均返回空白中文登入，原有紀錄及待同步資料保留。

## Run

Requires Node.js 20+ and npm. This cloud workspace has Node.js 24 and system Chromium. Rebuilding changed paper materials also needs Noto CJK, Python FontTools and Poppler; see [paper prerequisites](paperwork/README.md).

```sh
npm ci --cache .npm-cache --no-audit --no-fund
npm run build
npm start
```

The static server uses port 4173; set `PORT` to choose another port. Open the server with your hosting platform's normal browser access. In this cloud workspace, `bash scripts/install.sh` uses the shared writable `/workspace/.npm-cache`. The built static files can also be served with `python3 -m http.server 4173` without installing Node. Serve over HTTP(S), rather than double-clicking `index.html`.

For static hosting, deploy `index.html`, `styles.css`, `bench.css`, the `assets/` and `paperwork/generated/` folders and the `app.bundle*.js` files. The repository includes prebuilt files. `npm run build` writes a bundle with a content hash in its filename and updates the matching import in `index.html`; this prevents cached JavaScript from being paired with newer page markup. It also versions the stylesheet URLs from their contents so changed button positions and tool orientations load with the new page. When changing the cloud endpoint or any JavaScript/CSS source, rebuild and commit the updated HTML, versioned bundle, compatibility bundle and source map together. Keep previously published versioned bundles available for cached HTML. `.nojekyll` serves the project as static files on GitHub Pages. If startup fails, the page displays a reload button without clearing saved records. Filesystem setup and a running local server do not publish the site.

## Student workflow

1. **了解情境 / Context:** wound-infection research scenario, a brief MRSA terminology note and the teacher-supplied plate photograph with bilingual labels. Students record their initial observations; this phase has no inference or comparison question. Background concepts appear in the learning points after submission. Fleming’s historical work involved staphylococci, not MRSA. The original photograph is used unchanged; `history-figure.js` places translated labels and a colony definition around it. Include `assets/` when publishing the static site.
2. **設計探究 / Design:** Five numbered VL2-style panels use two inline prediction selectors (samples forming clear zones, then the largest zone with a not-applicable option), seven ordered variable buttons, assumption checkboxes, a written control answer and a drawing/photo/written setup. An agar-diffusion hint supports the reason field. The control prompt asks how to design a control group to investigate whether the samples affect bacterial growth. The original repeat proposal offers 1–20 tests per sample and asks for a reason. Original answers and the original design image are captured once before the first experiment, independently of the shared three-plate classroom arrangement. Wrong but complete answers do not block inquiry.
3. **虛擬實驗 / Experiment:** manually prepare plate 1 by flipping it to label its bottom, collecting diluted suspension with the dropper, spreading vertically while rotating the plate, using the alcohol beaker and lamp before picking up each disc with forceps and placing it in its matching labelled area, and covering and inverting it. Plate 2 unlocks after plate 1 is ready; plate 3 unlocks after plate 2 is ready. Plates 2–3 allow optional automatic preparation or assisted spreading. All three plates must be ready before selecting the virtual 30°C and 24-hour settings and incubating them together. The results then become available for measurement with a movable ruler, with magnification for phones. The ruler controls move above the procedure after incubation. Dragging near a clear-zone diameter holds the ruler at that height while allowing free horizontal movement; a larger vertical pull releases it for the next zone. This never fills in a reading. After confirming readings, the page returns to the plate buttons only if another plate still needs confirmed readings. Each plate retains its own seed, operations, fixed outcome and readings. A toolbar beneath the plate provides tool selection, a tool cursor and operation animations. The numbered procedure highlights the current step; a reminder arrow appears after five seconds without progress.
4. **分析與結論 / Analysis:** enter your own three-reading means, answer five multiple-choice questions about clear zones, diameter, independent repeats, variable results and C (control), and select the effective samples and their order in a structured conclusion. The third and fourth ranking positions offer “Not applicable”. Complete answers can be submitted even when incorrect; no chart or extension is required.
5. **Submission and reflection:** confirmation locks inquiry answers, reveals an enlarged learning-points heading with the revised antibiotic-diffusion diagram and notes about zone-size differences, treatment choice, antibiotic overuse/misuse and selection of resistant bacteria, and asks students to revisit their original ideas. The stage-04 button reads “觀看學習重點以回答反思題目 →” (with “回答反思題目” in red); it retains the same confirmation and inquiry lock before revealing learning points. Reflection submission is a second lock and enables the bilingual print/save-as-PDF report. Student reports never display scores.

Both groups target the same 15–20-minute activity window, subject to pilot feasibility. See [design rationale](docs/design-rationale.md) for the proposed teaching sequence and candidate English glossary terms. English terminology has no unapproved Chinese parenthetical additions.

The design-phase materials match the virtual procedure: three nutrient-containing agar plates; one marker, dropper, diluted bacterial suspension and sterile spreader; four forceps, a beaker of alcohol and an alcohol lamp; three X/Y/Z/C disc sets; one incubator and ruler. C is labelled as the control. The agar plate illustration shows its sidewall and depth. The spreader and forceps use mint/teal cartoon illustrations based on the teacher's reference photographs; the forceps opening faces the lower left. See [asset notes](assets/README.md).

## Scientific model and measurement rules

- All preparation and growth are virtual teaching representations. Students choose the requested virtual 30°C and 24-hour settings; a short animation represents this interval. The model assigns no physical inoculum quantities, antibiotic concentrations or clinical laboratory protocol. Its growth results are generated from fixed plate seeds, rather than calculated from real bacterial growth rates. The spreading interaction simplifies lawn preparation.
- Coded samples remain X/Y/Z. No real antibiotic identity, concentration, patient dose or clinical susceptibility breakpoint is assigned. The model has small stable plate-to-plate differences; it is not clinically calibrated.
- X and Z produce different visible zones in this particular model; Y and the carrier control have no zone outside the disc. These outcomes are withheld in the student interface until all three plates have completed the common virtual incubation. Client-side code is inspectable; this is not a secure examination system.
- A 6 mm disc is drawn using 2 SVG units per mm. The **total zone diameter includes the disc**, measured through its centre. No external visible zone is recorded categorically as “no” and numerically as **0 mm**. Users enter their own readings; the program does not replace them with model answers.
- Visible-zone reading tolerance is ±1 mm; no-zone readings must be exactly 0. Reading inputs accept at most one decimal place. Pressing Enter in a mean field rounds and formats the entered value to one decimal place, preserving the formatted value in the record. Means are checked within ±0.1 mm of the student's own readings. Arithmetic is checked against the student’s own readings to avoid penalising a reading error again.
- A clear region supports inhibited **visible growth**, not proof of death, mechanism, the best treatment or a claim about all MRSA. Different diffusion and disc preparation can affect zones. Three repeats help examine consistency but do not guarantee reliability or form a universal best number.

## Records, accounts and language

`VL_BIO_ANTIBIOTICS` records use independent `vl4.antibiotics.*` keys. Each student login creates a unique inquiry ID; repeated use of one email does not merge inquiries. Original/latest answers, original replicate proposal, actual plate count, images, plate orientation and labels, preparation operations, virtual incubation settings, fixed results, first/latest readings, revisions, MC choices, selected conclusion, reflection and phase-specific active time are retained. Compatible older VL4 plate records retain their saved results when upgraded to the new preparation workflow. Background-tab time is excluded. Language switching translates the view without changing IDs, options, answers, drawings, results, versions, events or synchronization queues. Student free text remains in its original language.

Phase timing values are stored in seconds. Account changes discard tools/animations/current form state and clear in-memory teacher credentials. Async image and class-read callbacks are guarded against account changes. Browser-native leave confirmation is requested for student work; browser/device rules may prevent it from appearing. Corrupt local storage is preserved and reported instead of being silently overwritten. Retain site data until a cloud save or teacher export has been confirmed.

Existing compatible **VL4** records remain readable; VL2 transpiration data and teacher/demo records are excluded from student data. The dashboard has no JSON import or local-only Excel export. Class Excel always rereads the cloud.

## Teacher workflow and assessment

The supplied teacher email opens the dashboard only. Access to cloud class records additionally requires a password validated by the backend on every page of the read. Teacher demonstrations have a complete student workflow and PDF capability but are excluded from student persistence, telemetry, synchronization, exports and scoring.

The teacher overview follows the VL2 seven-column layout: student name/email, class/student number, progress, observation accuracy, total active time, Hong Kong update time, and read-only learning report. Accuracy counts correct confirmed presence/diameter pairs using VL4’s existing ±1 mm rule (no zone requires 0 mm), up to twelve items for a complete inquiry; it is not an SPS total. Unconfirmed edits do not count. Active time is the saved sum across phases. Displaying, translating and opening records does not change stored answers or assessment. The teacher web table shows all cloud-saved student inquiries, including unsubmitted progress, with a submitted-only filter. It never falls back to local records. Opening a report uses the already loaded version immediately, scrolls to its PDF control and hides unsubmitted reflection drafts. A failed refresh retains the last complete successful cloud read with a clear status; class Excel still requires a fresh complete read.

The dashboard provides class-cloud Excel export only; local Excel export and JSON import have been removed. Existing local records and automatic cloud queues are retained. Class export reloads all cloud pages first. A failed read blocks class export rather than substituting partial/local records. Genuine `.xlsx` files always use Traditional Chinese and include six worksheets for current records: student answers; readings/calculations; teacher scoring; rubric; operation events; design images. Mixed-version exports add separate R2/R3/R4 scoring sheets and retain legacy chart and question evidence. Images, original/latest evidence, formulas, validation, category colours, frozen headings and filters are included.

The current R4 rubric totals **29 points** (reflection has 8 marks and no longer requires a reading/data citation); R3 retains 29 points with its citation criterion; R2 retains **23 points**, with five MC questions at 1 point each and six manual marking cells. Removed chart and question tasks no longer contribute to the current score. Legacy records retain their original **32-point** rubric; totals from the two versions are not directly comparable. Required manual scores remain blank/待評 until assessed; entering 0 is different from leaving a blank. The total is gated by all required manual scores and reflection submission. Hypothesis outcome, choosing three repeats, operation speed/count, time and completion are not automatic ability scores. The rubric requires trial teaching and cross-module calibration; see [rubric](docs/rubric.md).

## Latest cloud records and recovery

Teacher View opens the last successfully loaded cloud record without a second network request. Refresh alone fetches updates and rebinds an open report; late replies cannot restore older data. The default view includes cloud-saved unsubmitted inquiries; the submitted-only filter hides them. No live local student records are read. Unsubmitted reflection drafts are removed from display copies only, and source data remain unchanged. The report and PDF identify the submitted version, timestamps and inquiry ID. Teacher PDF saving works for submitted inquiries even while reflection is pending; the student PDF gate still requires a submitted reflection. Use the browser print window’s Save as PDF option, following the same filename and layout as the student report.

Inquiry submissions carry `inquirySaveVersion`, and final reflection records carry `finalSaveVersion`. The large completion heading says successfully submitted only after cloud acknowledgment of that inquiry/version; an unacknowledged local save is labelled pending and can be retried. The final-answer cloud notice requires a matching inquiry/version acknowledgment; completing the learning task alone does not establish a cloud save. Local retry recovery checks existing records/current/backups/queue without rewriting original answers. Separate failed records no longer block each other; timed-out transports reconnect. A failed secondary cache does not prevent queuing an already durable record, and submission does not lock as successful when primary local saving fails.

See [record recovery](docs/record-recovery.md) for safe original-browser retry and a read-only XLSX recovery tool. Actual student recovery requires the real cloud data or original collector workbook; test fixtures are not recovered student records.

## Collector connection update — 2 December 2026

The owner’s screenshot showed the old `/exec` opening a Google Drive “cannot open this file” error page; the test device reported pending/failed synchronization. `cloud-config.js` now uses the replacement `/exec` supplied by the owner. This changes only the collector URL, never the VL4 module, storage keys, original answer records, spreadsheet configuration or passwords. Existing device backups are retried by their original inquiry IDs; acknowledgments from the previous URL do not establish a save at the new URL.

The save/read workflow follows the inspected current VL1/VL2/VL3 reference sources: automatic local backup and cloud saving, Google’s embedded RPC transport, retry from the login page, and teacher visibility of saved progress before submission. The Google bootstrap frame remains rendered outside the viewport as in VL2, rather than using `display:none`. VL4 retains its own compatible collector protocol and complete paginated teacher reads. Connection-wide failures stop one retry cycle promptly rather than repeating a 45-second timeout for every queued inquiry. Record-specific conflicts still allow other records to save.

Student status now identifies the current inquiry/version and distinguishes new edits from acknowledged saves. Errors show a safe error code and specific connection/setup/storage advice, never payloads or passwords. A read-only link opens the configured collector for checking. At login, **重試同步 / Retry sync** recovers existing queued answers without creating a new inquiry or requiring answers again. Teachers can inspect **all cloud-saved records** (default) or **submitted inquiries only**; drafts are labelled and include their saved version/time. Submitted report PDF and fresh full-class XLSX workflows remain available.

The syllabus workflow notes are updated. No question, syllabus learning target, rubric, XLSX formula or grading maximum changes are needed for this connection/display repair. R4 remains 29 points and WS remains 24 points. Recovery stays disabled. Automated tests never write synthetic records to production. The current environment cannot connect to Google Apps Script because of its network policy, so successful live Google saving must still be checked on the original test device. Retain browser site data until its same-ID upload is acknowledged and reread by the teacher.

### VL1-style JSON collector update

The owner supplied the working VL1 collector after confirming that the current VL4 URL, owner execution, Anyone access and editor read checks were correct, but saves still failed. The updated VL4 bridge now uses one `collectorBridge` entry with JSON-string requests and responses. Application exceptions return a fixed-code JSON envelope through Google's normal success callback. It keeps VL4's existing two-sheet storage, authentication, IDs and complete answers; VL1's storage/module settings are not imported. Object-key order alone no longer makes a same-version retry conflict: the original raw JSON, checksum and archived chunks remain untouched.

Use the [complete Code.gs update page](https://tzechingchan0605-cloud.github.io/Antibiotic/cloud-collector-update.html) to replace the existing Code.gs, Save and publish a **New version of the same deployment**. Keep the existing Script Properties, password and spreadsheet; no setup, migration or cleanup is required. Website publication cannot update this private Google deployment. Then open the [live version check](https://tzechingchan0605-cloud.github.io/Antibiotic/cloud-live-check.html): it must report **`VL4_RPC_JSON_20261202_1`**. This separate page reads only the public revision, allocated grid size and edit permissions; it never reads student answers, writes records or loads the student application. A passing probe is not a successful save. Retry from the original student browser and confirm the same inquiry ID/version in the teacher cloud view.

## Missing-reflection submission without verification codes

**Temporarily hidden:** the login recovery button and its hint are disabled by `REFLECTION_RECOVERY_ENABLED=false` in `ui-config.js`, at the owner’s request until Apps Script is updated. Start inquiry is unchanged. The implementation and all saved records are retained; re-enable only when the owner requests it. Recovery browser tests enable this flag only in isolated mocked bundles.

By the owner's latest instruction, students can choose 補交反思 using any one matching name, class/student number or email, without verified login or an email code. The existing form allows one-field recovery while Start inquiry retains its original requirements. A unique best-matching student group opens directly; equally matching people produce a name/class/masked-email choice before answers are shown. This is profile matching, not identity verification.

The selected student's submissions retain highest-score and original-time tie-breaking, unknown-score warnings, confirmation before reflection editing, and same-ID updates. Original evidence/grades remain preserved and retry does not create a second inquiry. The backend labels these supplements `profile-match-no-verification` rather than claiming verified ownership.

Teacher-marked XLSX import still requires the teacher password and uses original record IDs. Grades are stored separately in `VL4_Grades`; blank imports cannot erase earlier marks. Re-export combines the supplemented reflection and prior scores with the original answer row. Downloaded files do not update automatically.

**Owner action:** update the existing Apps Script deployment to the new code. No MailApp/email authorization, password reset, new spreadsheet or endpoint change is needed. GitHub publication cannot update the deployed Google project. Follow [the current upgrade guide](docs/reflection-recovery.md). Both collectors are generated by `npm run build`; automated checks use isolated records only.

## Read-only check when execution details cannot be opened

Open [the copy page](https://tzechingchan0605-cloud.github.io/Antibiotic/cloud-check.html) and use **Copy diagnostic**. In the existing Apps Script project, add a new Script named **VL4Check**, paste the code, save, select **checkVL4Cloud**, and **Run**. Do not replace Code.gs or redeploy for this check. Copy the **VL4_CHECK_RESULT** line from the editor’s **Execution log**. The diagnostic reads configuration and header rows only; it never calls save/setup, resets a password, reads student answer rows or changes sheets. Results contain no spreadsheet ID, email, password or answer. A passed read check does not establish write permission, the live deployment identity or successful submission.

The copy page verifies the diagnostic’s SHA-256 before enabling copying, makes no Google requests, and does not load the student app or read its storage. Its pinned checksum is rebuilt by `node scripts/build-cloud-check.mjs` during `npm run build`. See [diagnostic instructions](docs/cloud-setup.md#read-only-check).

## Saving still fails after the read-only check

First refresh the original student browser and retry: an unclassified Google RPC failure now discards that loaded Google frame, so retry starts a fresh connection while retaining the original inquiry. If saving still fails after a passed read check and Me / Anyone deployment settings, use [the full Code.gs update page](https://tzechingchan0605-cloud.github.io/Antibiotic/cloud-collector-update.html). Copy the verified full collector into the existing Code.gs, Save, and publish a New version of the same deployment. Retain the original spreadsheet, private properties, password and endpoint; no setup rerun or cleanup is needed. Then retry from the original student browser and record the resulting acknowledgment or exact error code.

The update preserves the original write order and acknowledgment rules. Unclassified native errors are converted to fixed codes for entry, index reading, chunk growth/format/write/flush, and index format/write/flush. Known compatibility/protection errors remain unchanged. Both the inline and two-file Google bridges use the same generated mapper, including string-valued RPC errors. No raw Google error, student answer or private setting is returned. This improves failure diagnosis; it does not establish that the production failure has been fixed.

## Google collection backend

**The frontend uses its own VL4 Apps Script deployment in `cloud-config.js`.** Cloud class reads still require the teacher password and a complete paginated read. Automated tests substitute an isolated collector and never write to the live student endpoint; this is not a claim that live collector permissions or existing student data have been audited.

Follow the [Chinese/English deployment instructions](docs/cloud-setup.md). Existing installations must retain the original VL4 spreadsheet and project. For first installation only, privately set `SPREADSHEET_ID`, `SETUP_TEACHER_PASSWORD` and exact `ALLOWED_APP_ORIGINS`, run initialization, and put the new `/exec` URL in `cloud-config.js`. Never send the teacher password in chat or put it in frontend code. **Production deployment permissions and real cross-device collection require the owner’s separate verification; isolated tests do not establish their health.**

## Tests and evidence

```sh
npm test
npm run test:browser
```

Browser tests use system Chromium at `/usr/bin/chromium`, or the `CHROMIUM_PATH` override. They prepare complete inquiries through the actual interface, exercise student/teacher/mobile state and generate actual bilingual A4 PDFs. Backend tests use isolated Apps Script/service substitutes for credentials, paging, full-image storage, duplicate/older writes, failures and acknowledgements. XLSX tests inspect actual ZIP contents and round-trip worksheet formulas/images rather than accepting a renamed text file.

See [validation record](docs/validation.md) for the executed results and practical limitations. Test-generated learner identities and data are fixtures, not actual student research data.

The five supplied scientific/history references could not be accessed through the current proxy (HTTP 403). Their exact URLs and access results are documented in [design rationale](docs/design-rationale.md); this delivery does not claim live verification of those pages.

## WS4 教師教材（v12）

完整學生PDF／Word、完整連答案PDF／Word、D教師指引PDF，中英文各五檔。按目前VL語言下載，三PDF可預覽；學生沒有教材入口。兩語學生及答案版均四頁，Word正文、選項、表格及作答區可編輯。12pt正文與選項、11pt提示、深灰1pt作答線、青綠標題、紅色概念及藍色答案。

現行analysisVersion2沒有棒形圖或含量延伸，不恢復。紙本只選取原有變量（完整三列剔選選項）、假設、對照、重複安排及理由、三板12項判讀／量度、均值、五MC、結論及原有證據反思。沒有舊WS額外假說評估、排序程序或延伸練習。第一次答案保存後才派完整答案版，安排見D。

VL仍先探究，提交後揭示學習重點／反思，反思提交才解鎖學生報告。WS的課題需知前置不改VL流程。比較組無課前講授、不操作VL；兩組共同15–20分鐘目標須試教核對。

新探究保留analysisVersion2，使用rubricVersion4及taskVersion VL4-reflection-no-citation-6；最後題刪除引用讀數／數據要求，首範疇改評樣本判斷，其餘選擇、繁殖、遺傳及比例／效果機制不變。反思8分、總29分不變。舊R3／29、R2／23及歷史32分保留當時規準與獨立評分表。R3／R4六人工欄只接受整數，公式拒絕無效貼入；空白待評、0已評零分。紙本有作答機會的24分不能直接與VL29分換算。**舊下載Excel不會自動更新，須重新匯出**，先保存已評版本。

<!-- paper-summary:start -->
WS4 v12 · b0e59ed6d392

| 教材 | 頁數（中／英） | 繁中 | English |
| --- | ---: | --- | --- |
| 完整學生 PDF | 4 | [下載](paperwork/generated/VL4_studentPDF_zh_v12_b0e59ed6d392.pdf) | [Download](paperwork/generated/VL4_studentPDF_en_v12_b0e59ed6d392.pdf) |
| 完整學生 Word | 4 | [下載](paperwork/generated/VL4_studentWord_zh_v12_b0e59ed6d392.docx) | [Download](paperwork/generated/VL4_studentWord_en_v12_b0e59ed6d392.docx) |
| 完整連答案 PDF | 4 | [下載](paperwork/generated/VL4_answersPDF_zh_v12_b0e59ed6d392.pdf) | [Download](paperwork/generated/VL4_answersPDF_en_v12_b0e59ed6d392.pdf) |
| 完整連答案 Word | 4 | [下載](paperwork/generated/VL4_answersWord_zh_v12_b0e59ed6d392.docx) | [Download](paperwork/generated/VL4_answersWord_en_v12_b0e59ed6d392.docx) |
| D 教師指引、配對及評分 | 4 | [下載](paperwork/generated/VL4_D_zh_v12_b0e59ed6d392.pdf) | [Download](paperwork/generated/VL4_D_en_v12_b0e59ed6d392.pdf) |
<!-- paper-summary:end -->

見[生成與部署](paperwork/README.md)、[教學大綱](SYLLABUS.md)、[評分與版本](docs/rubric.md)。教材預覽／下載不改學生答案、圖像、事件、計時、雲端佇列或Excel。不新增Apps Script。
