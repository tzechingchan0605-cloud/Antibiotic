// SAVE_PIPELINE_STAGES_V1
// Shared by both collectors and their generated Google RPC pages.
// Fixed codes only: never include a student answer, ID, email or raw Google error.
function saveFailureCode_(error, stage) {
  const raw = typeof error === 'string' ? error : String(error && typeof error.message === 'string' ? error.message : error || '');
  const known = /* GENERATED_KNOWN_CODES */ [];
  const words = raw.match(/\b[A-Z][A-Z0-9_]{4,79}\b/g) || [];
  const stages = ['ENTRY','VALIDATE','LOCK','READ_INDEX','READ_EXISTING','DIGEST','OPEN_SHEETS','BATCH','CHUNKS_GROW','CHUNKS_RANGE','CHUNKS_FORMAT','CHUNKS_WRITE','CHUNKS_FLUSH','INDEX_GROW','INDEX_RANGE','INDEX_FORMAT','INDEX_WRITE','INDEX_FLUSH','RPC','STORAGE'];
  for (const word of words) {
    if (known.includes(word)) return word;
    for (const name of stages) if (['AUTH_REQUIRED','PERMISSION','LIMIT','RANGE','ACCESS','SERVICE','ERROR'].some(reason=>word==='SAVE_'+name+'_'+reason)) return word;
  }
  if (!stages.includes(stage)) stage = 'RPC';
  const reason = /authorization is required|permission to call|not authorized|required permissions|需要授權/i.test(raw) ? 'AUTH_REQUIRED' :
    /permission|protected|read.only|not allowed to edit|沒有權限|無權/i.test(raw) ? 'PERMISSION' :
    /quota|\blimit\b|too many|maximum/i.test(raw) ? 'LIMIT' :
    /out of bounds|outside.*range|number of (rows|columns)|invalid (argument|range)|parameters.*signature|範圍/i.test(raw) ? 'RANGE' :
    /openById|not found|does not exist/i.test(raw) ? 'ACCESS' :
    /service error|internal error|temporar|timed? out|try again/i.test(raw) ? 'SERVICE' : 'ERROR';
  return 'SAVE_' + stage + '_' + reason;
}
function saveStep_(stage, action) {
  try { return action(); }
  catch (error) { throw new Error(saveFailureCode_(error, stage)); }
}
