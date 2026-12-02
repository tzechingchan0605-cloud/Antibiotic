// Only bounded machine codes are shown; never echo backend messages or payloads.
export function publicSyncError(value){return typeof value==='string'&&/^[A-Z][A-Z0-9_]{4,79}$/.test(value)?value:'CLOUD_REQUEST_FAILED';}
export function syncErrorMessageKey(value){
 const code=publicSyncError(value);
 if(['CLOUD_BRIDGE_TIMEOUT','CLOUD_BRIDGE_LOAD_FAILED','CLOUD_SEND_FAILED','CLOUD_BRIDGE_RECONNECTED'].includes(code))return 'cloudConnectionAdvice';
 if(['CLOUD_REQUEST_TIMEOUT','BACKEND_BUSY'].includes(code))return 'cloudServerTimeoutAdvice';
 if(code.startsWith('LOCAL_'))return 'cloudLocalAdvice';
 if(['BACKEND_NOT_INITIALIZED','SPREADSHEET_ID_REQUIRED','SPREADSHEET_ID_REQUIRED_OR_INVALID','VL4_SHEET_SCHEMA_MISMATCH','ALLOWED_APP_ORIGINS_REQUIRED','ALLOWED_APP_ORIGINS_INVALID'].includes(code))return 'cloudSetupAdvice';
 if(['VERSION_CONFLICT','RECORD_PROTECTED'].includes(code))return 'cloudVersionAdvice';
 if(code==='SAVE_ACK_INVALID')return 'cloudAckAdvice';
 return 'cloudGeneralAdvice';
}
