/**
 * Add this as a NEW Script file named VL4Check in the existing VL4 project.
 * Select checkVL4Cloud and Run from the editor. No deployment is needed.
 * Reads settings and sheet headers only. Never saves, initializes or deletes.
 * Output contains no password, spreadsheet ID, email, answer or payload.
 */
function checkVL4Cloud() {
  const report = {
    check: 'VL4_READ_ONLY_CHECK_1',
    collectorModule: 'NOT_CHECKED',
    saveFunction: typeof saveRecord === 'function' ? 'FOUND' : 'MISSING',
    spreadsheetSetting: 'NOT_CHECKED',
    spreadsheetRead: 'NOT_CHECKED',
    recordsHeader: 'NOT_CHECKED',
    chunksHeader: 'NOT_CHECKED',
    allowedWebsite: 'NOT_CHECKED',
    teacherReadSetup: 'NOT_CHECKED',
    cursorSetup: 'NOT_CHECKED',
    issues: [],
    writeTest: 'NOT_RUN',
    liveDeploymentTest: 'NOT_RUN'
  };
  function issue(code) { if (!report.issues.includes(code)) report.issues.push(code); }
  function safeReadError(error) {
    const message = String(error && error.message || '');
    if (/Authorization is required|not authorized|permission to call|Required permissions|需要授權/i.test(message)) return 'GOOGLE_AUTHORIZATION_REQUIRED';
    if (/permission|access denied|無權|沒有權限/i.test(message)) return 'SPREADSHEET_ACCESS_DENIED';
    if (/quota|limit exceeded|invoked too many|too many simultaneous/i.test(message)) return 'GOOGLE_SERVICE_LIMIT';
    if (/openById|invalid (argument|id)|not found|does not exist|找不到/i.test(message)) return 'SPREADSHEET_ID_OR_ACCESS_ERROR';
    return 'GOOGLE_READ_ERROR';
  }
  try {
    report.collectorModule = typeof VL4_MODULE === 'undefined' ? 'MISSING' : VL4_MODULE === 'VL_BIO_ANTIBIOTICS' ? 'VL4' : 'OTHER_MODULE';
    if (report.collectorModule !== 'VL4') issue('VL4_COLLECTOR_NOT_FOUND');
    if (report.saveFunction !== 'FOUND') issue('SAVE_FUNCTION_MISSING');
    const props = PropertiesService.getScriptProperties();
    const raw = String(props.getProperty('SPREADSHEET_ID') || '').trim();
    const url = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]+)(?:[/?#]|$)/.exec(raw);
    const id = url ? url[1] : raw;
    report.spreadsheetSetting = !raw ? 'MISSING' : url ? 'FULL_URL_FOUND' : /^[A-Za-z0-9_-]{1,200}$/.test(raw) ? 'ID_PRESENT' : 'INVALID_FORMAT';
    if (!raw) issue('SPREADSHEET_ID_MISSING');
    else if (url) issue('SPREADSHEET_PROPERTY_CONTAINS_URL');
    else if (report.spreadsheetSetting === 'INVALID_FORMAT') issue('SPREADSHEET_ID_INVALID_FORMAT');
    const origins = String(props.getProperty('ALLOWED_APP_ORIGINS') || '').split(',').map(s => s.trim());
    report.allowedWebsite = origins.includes('https://tzechingchan0605-cloud.github.io') ? 'PASS' : 'NOT_ALLOWED';
    if (report.allowedWebsite !== 'PASS') issue('VL4_WEBSITE_ORIGIN_NOT_ALLOWED');
    report.teacherReadSetup = Boolean(props.getProperty('TEACHER_PASSWORD_SALT') && /^[a-f0-9]{64}$/.test(props.getProperty('TEACHER_PASSWORD_HASH') || '')) ? 'CONFIGURED' : 'INCOMPLETE';
    if (report.teacherReadSetup !== 'CONFIGURED') issue('TEACHER_READ_SETUP_INCOMPLETE');
    report.cursorSetup = props.getProperty('CURSOR_SECRET') ? 'CONFIGURED' : 'MISSING';
    if (report.cursorSetup !== 'CONFIGURED') issue('CLASS_READ_CURSOR_NOT_CONFIGURED');
    if (raw && /^[A-Za-z0-9_-]{1,200}$/.test(id)) {
      try {
        const ss = SpreadsheetApp.openById(id);
        report.spreadsheetRead = 'PASS';
        for (const spec of [
          ['VL4_Records', 'recordsHeader', ['Module','ID','Version','SavedAt','Email','Name','Class','Chunks','SHA256','Batch']],
          ['VL4_PayloadChunks', 'chunksHeader', ['Batch','Index','Payload']]
        ]) {
          const sheet = ss.getSheetByName(spec[0]);
          report[spec[1]] = !sheet ? 'MISSING' : !sheet.getLastRow() ? 'EMPTY' : JSON.stringify(sheet.getRange(1,1,1,spec[2].length).getValues()[0]) === JSON.stringify(spec[2]) ? 'PASS' : 'MISMATCH';
          if (report[spec[1]] !== 'PASS') issue(spec[1] === 'recordsHeader' ? 'RECORD_SHEET_HEADER_PROBLEM' : 'PAYLOAD_SHEET_HEADER_PROBLEM');
        }
      } catch (error) {
        report.spreadsheetRead = safeReadError(error);
        issue(report.spreadsheetRead);
      }
    }
  } catch (error) {
    issue(safeReadError(error));
  }
  report.summary = report.issues.length ? 'NEEDS_REVIEW' : 'READ_CHECKS_PASSED_ONLY';
  Logger.log('VL4_CHECK_RESULT ' + JSON.stringify(report));
  return report;
}
