/**
 * Add as a separate VL4StorageCheck Script file; keep Code.gs unchanged.
 * Select checkVL4Storage and Run once in the owner's editor. No deployment.
 * Creates one NEW diagnostic sheet with dummy data. Never writes student sheets,
 * reads student answer cells, changes properties or initializes the collector.
 */
function checkVL4Storage() {
  const report={check:'VL4_STORAGE_CHECK_1',stage:'OWNER',owner:'NOT_CHECKED',spreadsheetRead:'NOT_CHECKED',
    headers:{records:'NOT_CHECKED',payload:'NOT_CHECKED'},appendRanges:{},capacityBand:'NOT_CHECKED',
    emptyFlush:'NOT_RUN',diagnosticSheetCreated:false,writeTest:'NOT_RUN',studentDataRead:false,studentDataWritten:false};
  let spreadsheetId='';
  function safeMessage(error){
    let message=String(error&&error.message||error||'UNKNOWN_ERROR');
    if(['OWNER_EDITOR_REQUIRED','SPREADSHEET_ID_MISSING','STUDENT_SHEETS_NOT_READY','DIAGNOSTIC_NAME_COLLISION','DIAGNOSTIC_READ_BACK_MISMATCH'].includes(message))return message;
    if(spreadsheetId)message=message.split(spreadsheetId).join('[spreadsheet]');
    return message.replace(/https?:\/\/[^\s]+/g,'[url]').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig,'[email]').replace(/\b[A-Za-z0-9_-]{25,}\b/g,'[identifier]').slice(0,1200);
  }
  function inspectAppend(sheet,width){
    const row=Math.min(sheet.getMaxRows(),sheet.getLastRow()+1),range=sheet.getRange(row,1,1,width),rules=range.getDataValidations()[0];
    return {editable:range.canEdit(),merged:range.isPartOfMerge(),hasValidation:rules.some(Boolean),
      rejectsInvalid:rules.some(rule=>rule&&!rule.getAllowInvalid())};
  }
  try{
    if(String(Session.getActiveUser().getEmail()||'').trim().toLowerCase()!=='tzechingchan0605@gmail.com')throw Error('OWNER_EDITOR_REQUIRED');
    report.owner='PASS';report.stage='OPEN_ORIGINAL';
    spreadsheetId=String(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')||'').trim();
    if(!spreadsheetId)throw Error('SPREADSHEET_ID_MISSING');
    report.spreadsheetSetting=spreadsheetId.startsWith('https:')?'FULL_URL':'ID_PRESENT';
    const book=SpreadsheetApp.openById(spreadsheetId);report.spreadsheetRead='PASS';report.stage='READ_HEADERS';
    const index=book.getSheetByName('VL4_Records'),payload=book.getSheetByName('VL4_PayloadChunks');
    const specs=[[index,'records',['Module','ID','Version','SavedAt','Email','Name','Class','Chunks','SHA256','Batch']],
      [payload,'payload',['Batch','Index','Payload']]];
    for(const spec of specs){
      report.headers[spec[1]]=!spec[0]?'MISSING':!spec[0].getLastRow()?'EMPTY':JSON.stringify(spec[0].getRange(1,1,1,spec[2].length).getValues()[0])===JSON.stringify(spec[2])?'PASS':'MISMATCH';
    }
    if(report.headers.records!=='PASS'||report.headers.payload!=='PASS')throw Error('STUDENT_SHEETS_NOT_READY');
    report.stage='READ_RANGE_METADATA';
    report.appendRanges.records=inspectAppend(index,10);report.appendRanges.payload=inspectAppend(payload,3);
    const cells=book.getSheets().reduce((sum,sheet)=>sum+sheet.getMaxRows()*sheet.getMaxColumns(),0);
    report.capacityBand=cells>=10000000?'AT_LEAST_10M_CELLS':cells>=9900000?'NEAR_10M_CELLS':'BELOW_10M_CELLS';
    report.stage='EMPTY_FLUSH';SpreadsheetApp.flush();report.emptyFlush='PASS';
    report.stage='CREATE_DIAGNOSTIC';
    let name='';for(let attempt=0;attempt<3;attempt++){name='VL4_WriteCheck_'+Utilities.getUuid().replace(/-/g,'').slice(0,12);if(!book.getSheetByName(name))break;name='';}
    if(!name)throw Error('DIAGNOSTIC_NAME_COLLISION');
    const sheet=book.insertSheet(name);report.diagnosticSheetCreated=true;report.diagnosticSheetName=name;
    const prefix='{"diagnostic":true,"studentRecord":false,"padding":"';
    const dummy='json:'+prefix+'測'.repeat(40000-prefix.length-2)+'"}';
    report.diagnosticPayloadCharacters=dummy.length;
    const values=[['VL4_DIAGNOSTIC_ONLY',0,dummy]];
    report.stage='DIAGNOSTIC_RANGE';const range=sheet.getRange(1,1,1,3);
    report.stage='DIAGNOSTIC_FORMAT';range.setNumberFormat('@');
    report.stage='DIAGNOSTIC_WRITE';range.setValues(values);
    report.stage='DIAGNOSTIC_FLUSH';SpreadsheetApp.flush();
    report.stage='DIAGNOSTIC_READ_BACK';
    const stored=range.getValues();
    if(stored.length!==1||stored[0][0]!==values[0][0]||Number(stored[0][1])!==0||stored[0][2]!==values[0][2])throw Error('DIAGNOSTIC_READ_BACK_MISMATCH');
    report.writeTest='PASS';report.stage='COMPLETE';
    report.summary=Object.values(report.appendRanges).some(r=>!r.editable||r.merged||r.rejectsInvalid)?'STUDENT_APPEND_RANGE_NEEDS_REVIEW':'DIAGNOSTIC_WRITE_PASSED_STUDENT_SAVE_NOT_TESTED';
  }catch(error){
    if(report.stage==='EMPTY_FLUSH')report.emptyFlush='FAIL';
    if(report.diagnosticSheetCreated)report.writeTest='FAIL';
    report.nativeError=safeMessage(error);report.summary='NEEDS_REVIEW';
  }
  Logger.log('VL4_STORAGE_RESULT '+JSON.stringify(report));
  return report;
}
