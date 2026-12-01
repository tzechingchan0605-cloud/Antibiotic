// Read-only recovery of VL4's original collector workbook. Never calls Google.
import ExcelJS from 'exceljs';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isStudentRecord} from '../cloud-sync.js';
import {canonicalRecord} from '../model.js';
import {buildWorkbook} from '../reports.js';
const sha=value=>createHash('sha256').update(value).digest('hex');
export function recoverCloudWorkbook(workbook){
 const index=workbook.getWorksheet('VL4_Records'),chunks=workbook.getWorksheet('VL4_PayloadChunks');
 if(!index||!chunks)throw Error('Use the original collector spreadsheet with VL4_Records and VL4_PayloadChunks; the website report alone has no payload history.');
 const warnings=[],batches=new Map(),references=new Map();
 index.eachRow((row,i)=>{if(i===1||row.getCell(1).value!=='VL_BIO_ANTIBIOTICS')return;const batch=row.getCell(10).value;if(typeof batch!=='string')return;const refs=references.get(batch)||[];refs.push({id:row.getCell(2).value,version:Number(row.getCell(3).value),count:Number(row.getCell(8).value),sha256:row.getCell(9).value});references.set(batch,refs);});
 chunks.eachRow((row,i)=>{
  if(i===1)return;const batch=row.getCell(1).value,number=row.getCell(2).value,text=row.getCell(3).value;
  if(typeof batch!=='string'||!batch)return;
  if(!batches.has(batch))batches.set(batch,{parts:new Map(),invalid:false});const group=batches.get(batch),n=Number(number);
  if(number===null||number===''||!Number.isSafeInteger(n)||n<0||n>100000||typeof text!=='string'||!text.startsWith('json:')||group.parts.has(n)){group.invalid=true;return;}
  group.parts.set(n,text.slice(5));
 });
 const candidates=[];
 for(const [batch,group] of batches){
  if(group.invalid||!group.parts.size||Math.max(...group.parts.keys())!==group.parts.size-1){warnings.push({batch,reason:'Incomplete, duplicate or invalid chunks; original data retained.'});continue;}
  const json=Array.from({length:group.parts.size},(_,i)=>group.parts.get(i)).join('');let record;
  try{record=JSON.parse(json);}catch{warnings.push({batch,reason:'Payload is not complete JSON.'});continue;}
  if(!isStudentRecord(record)||!canonicalRecord(record)){warnings.push({batch,reason:'Not a compatible VL4 student record.'});continue;}
  const hash=sha(json),refs=references.get(batch)||[];
  if(refs.length&&(!refs.every(r=>r.id===record.id&&r.version===record.version&&r.count===group.parts.size&&r.sha256===hash))){warnings.push({batch,id:record.id,reason:'Indexed checksum or metadata mismatch; excluded from recovery.'});continue;}
  candidates.push({record,batch,sha256:hash,indexed:refs.length>0});
 }
 function newest(rows){
  const byId=new Map();for(const c of rows){const old=byId.get(c.record.id)||[];if(!old.length||c.record.version>old[0].record.version)byId.set(c.record.id,[c]);else if(c.record.version===old[0].record.version)old.push(c);}
  const result=[];for(const [id,versions] of byId){if(new Set(versions.map(c=>JSON.stringify(c.record))).size>1){warnings.push({id,version:versions[0].record.version,reason:'Conflicting answers at the same version; manual review required.'});continue;}result.push(versions.find(c=>c.indexed)||versions[0]);}return result;
 }
 const committed=newest(candidates.filter(c=>c.indexed)),latest=newest(candidates);
 const summary=latest.map(c=>({id:c.record.id,name:c.record.profile.name,email:c.record.profile.email,cloudIndexedVersion:committed.find(x=>x.record.id===c.record.id)?.record.version??null,recoverableVersion:c.record.version,submittedAt:c.record.submittedAt??null,reflectionSubmittedAt:c.record.reflectionSubmittedAt??null,source:c.indexed?'Indexed cloud record':'Unindexed candidate: verify before restoring',batch:c.batch,sha256:c.sha256}));
 return {committed:committed.map(c=>c.record),latest:latest.map(c=>c.record),summary,warnings,batchCount:batches.size};
}
export async function recoverFile(input,out=resolve('artifacts','private-cloud-recovery-'+new Date().toISOString().replace(/[:.]/g,'-'))){
 const bytes=await readFile(input),originalHash=sha(bytes),workbook=new ExcelJS.Workbook();await workbook.xlsx.load(bytes);const result=recoverCloudWorkbook(workbook);await mkdir(out,{recursive:true});
 await writeFile(resolve(out,'indexed-cloud-records.json'),JSON.stringify(result.committed,null,2));await writeFile(resolve(out,'recoverable-candidates.json'),JSON.stringify(result.latest,null,2));await writeFile(resolve(out,'recovery-summary.json'),JSON.stringify({inputSHA256:originalHash,...result,committed:undefined,latest:undefined},null,2));
 const report=await buildWorkbook(result.latest),sheet=report.addWorksheet('恢復核對');sheet.addRow(['紀錄ID','姓名','電郵','已索引雲端版本','可恢復版本','探究提交','反思提交','來源／確認狀態','來源批次','SHA256']);for(const r of result.summary)sheet.addRow([r.id,r.name,r.email,r.cloudIndexedVersion,r.recoverableVersion,r.submittedAt,r.reflectionSubmittedAt,r.source,r.batch,r.sha256]);sheet.views=[{state:'frozen',ySplit:1}];sheet.columns.forEach(c=>c.width=25);
 const warningSheet=report.addWorksheet('恢復警示');warningSheet.addRow(['紀錄ID','批次','版本','警示']);for(const w of result.warnings)warningSheet.addRow([w.id||'',w.batch||'',w.version??'',w.reason]);await report.xlsx.writeFile(resolve(out,'VL4_recovery_review.xlsx'));
 if(sha(await readFile(input))!==originalHash)throw Error('Original file changed during recovery');return {out,records:result.latest.length,indexed:result.committed.length,warnings:result.warnings.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const input=process.argv[2];if(!input)throw Error('Usage: node scripts/recover-cloud-records.mjs ORIGINAL_COLLECTOR.xlsx [PRIVATE_OUTPUT_DIRECTORY]');console.log(await recoverFile(resolve(input),process.argv[3]?resolve(process.argv[3]):undefined));}
