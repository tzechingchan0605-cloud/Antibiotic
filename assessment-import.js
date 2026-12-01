import ExcelJS from 'exceljs';
import {scoreColumnsFor,validManualScore} from './rubric.js';
const valueOf=cell=>cell.value&&typeof cell.value==='object'&&('formula'in cell.value||'sharedFormula'in cell.value)?cell.value.result:cell.value;
const blank=value=>value===null||value===undefined||value==='';
export async function readTeacherAssessments(bytes,records){
 const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(bytes);const byId=new Map(records.map(r=>[r.id,r])),entries=[],seen=new Set();
 for(const sheet of workbook.worksheets.filter(s=>s.name.startsWith('教師評分'))){
  if(sheet.getCell('A1').value!=='紀錄識別碼')throw Error('GRADE_WORKBOOK_INVALID');
  for(let n=2;n<=sheet.rowCount;n++){
   const row=sheet.getRow(n),id=valueOf(row.getCell(1));if(blank(id))continue;
   const record=byId.get(id);if(!record||seen.has(id))throw Error('GRADE_RECORD_ID_INVALID');seen.add(id);
   const columns=scoreColumnsFor(record),manual={},version=record.analysisVersion===2?record.rubricVersion||2:1;
   for(let i=0;i<columns.length;i++){
    const col=columns[i],expected=col.label+(col.max!==undefined?`（0–${col.max}）`:'');if(sheet.getRow(1).getCell(i+5).value!==expected)throw Error('GRADE_RUBRIC_MISMATCH');
    if(col.manual){const v=valueOf(row.getCell(i+5));if(!blank(v)&&!validManualScore(v,col,record))throw Error('GRADE_VALUE_INVALID');manual[col.id]=blank(v)?null:v;}
   }
   const overallIndex=columns.findIndex(c=>c.id==='overall'),cell=row.getCell(overallIndex+5),total=valueOf(cell),max=columns[overallIndex].max;
   if(cell.value&&typeof cell.value==='object'&&('formula'in cell.value||'sharedFormula'in cell.value)&&total===undefined)throw Error('GRADE_RECALCULATE_REQUIRED');
   const pending=blank(total)||['待評','待評／未完成','待教師評分／學生未完成'].includes(total);
   if(!pending&&(typeof total!=='number'||!Number.isFinite(total)||total<0||total>max))throw Error('GRADE_VALUE_INVALID');
   entries.push({id,rubricVersion:version,state:pending?'ungraded':'graded',total:pending?null:total,manual});
  }
 }
 if(!entries.length)throw Error('GRADE_WORKBOOK_INVALID');return entries;
}
