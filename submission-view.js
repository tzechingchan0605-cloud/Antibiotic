import {MODULE_ID,TEACHER_EMAIL} from './model.js';
// Derive a display copy only. Never persist this projection over the research record.
export function isCloudStudentRecord(record){return Boolean(record&&record.moduleId===MODULE_ID&&!record.demo&&record.role!=='teacher'&&record.profile?.email?.trim().toLowerCase()!==TEACHER_EMAIL);}
export function isSubmittedRecord(record){return Boolean(record?.submittedAt&&isCloudStudentRecord(record));}
export function cloudRecordView(record){
 if(!isCloudStudentRecord(record))return null;
 const view=structuredClone(record);
 if(!view.reflectionSubmittedAt&&view.answers)delete view.answers.reflection;
 return view;
}
export function submittedRecordView(record){return isSubmittedRecord(record)?cloudRecordView(record):null;}
export function submittedRecordViews(records){return (records||[]).map(submittedRecordView).filter(Boolean);}
export function submittedRecordVersion(record){
 const version=record?.reflectionSubmittedAt?record.finalSaveVersion:record?.inquirySaveVersion;
 return Number.isSafeInteger(version)&&version>0?version:record?.version??0;
}
