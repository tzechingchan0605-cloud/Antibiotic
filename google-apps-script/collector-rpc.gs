/** VL1-style single RPC boundary. Both request and response are JSON strings. */
function collectorBridge(raw) {
  try {
    if(typeof raw!=='string'||!raw||raw.length>VL4_MAX_PAYLOAD+100000)throw Error('RPC_REQUEST_INVALID');
    let request;try{request=JSON.parse(raw);}catch(error){throw Error('RPC_REQUEST_INVALID');}
    if(!request||request.moduleId!==VL4_MODULE)throw Error('RPC_MODULE_MISMATCH');
    const p=request.payload||{};if(!p||typeof p!=='object'||Array.isArray(p))throw Error('RPC_REQUEST_INVALID');
    let result;
    switch(request.action){
      case 'health':result={ok:true,moduleId:VL4_MODULE,revision:VL4_COLLECTOR_REVISION,protocol:'json-rpc-v1',writeTest:'NOT_RUN'};break;
      case 'storageHealth':result=collectorStorageHealth_();break;
      case 'save':result=saveRecord(p.record);break;
      case 'list':result=listRecords(p.password,p.cursor||'',p.limit||25);break;
      case 'recoveryLookup':result=lookupReflectionRecovery(p.profile);break;
      case 'recoveryChoose':result=chooseReflectionRecovery(p.token,p.key);break;
      case 'recoverySubmit':result=submitReflectionRecovery(p.token,p.id,p.version,p.text,p.confirmed,p.requestId);break;
      case 'gradesImport':result=importTeacherAssessments(p.password,p.entries);break;
      default:throw Error('RPC_ACTION_UNSUPPORTED');
    }
    return JSON.stringify({ok:true,result:result});
  }catch(error){return JSON.stringify({ok:false,code:saveFailureCode_(error,'RPC')});}
}
// Compare JSON semantics only for duplicate-version checks. Never rewrite the
// original stored JSON/hash. Arrays retain order and every unknown field counts.
function stableRecordJSON_(value){
  if(Array.isArray(value))return '['+value.map(stableRecordJSON_).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+stableRecordJSON_(value[key])).join(',')+'}';
  return JSON.stringify(value);
}

// Only allocation metadata and edit permissions; never reads answer/payload cells.
function collectorStorageHealth_(){
  try{
    const sheets=sheets_(),book=sheets.records.getParent();
    const appendEditable=(sheet,width)=>sheet.getRange(Math.min(sheet.getMaxRows(),sheet.getLastRow()+1),1,1,width).canEdit();
    const used=sheets.records.getLastRow();
    const existing=used>1?sheets.records.getRange(2,1,used-1,10).canEdit():null;
    const cells=book.getSheets().reduce((sum,sheet)=>sum+sheet.getMaxRows()*sheet.getMaxColumns(),0);
    return {ok:true,indexAppendEditable:appendEditable(sheets.records,10),indexExistingEditable:existing,payloadAppendEditable:appendEditable(sheets.chunks,3),capacityBand:cells>=10000000?'AT_LEAST_10M_CELLS':cells>=9900000?'NEAR_10M_CELLS':'BELOW_10M_CELLS',writeTest:'NOT_RUN',answerCellsRead:false};
  }catch(error){return {ok:false,code:saveFailureCode_(error,'STORAGE'),writeTest:'NOT_RUN',answerCellsRead:false};}
}
