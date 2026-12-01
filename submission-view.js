import {MODULE_ID,TEACHER_EMAIL} from './model.js';
// Derive a display copy only. Never persist this projection over the research record.
export function isSubmittedRecord(record){return Boolean(record?.submittedAt&&record.moduleId===MODULE_ID&&!record.demo&&record.role!=='teacher'&&record.profile?.email?.trim().toLowerCase()!==TEACHER_EMAIL);}
export function submittedRecordView(record){
 if(!isSubmittedRecord(record))return null;
 const view=structuredClone(record);
 if(!view.reflectionSubmittedAt&&view.answers)delete view.answers.reflection;
 return view;
}
export function submittedRecordViews(records){return (records||[]).map(submittedRecordView).filter(Boolean);}
export function submittedRecordVersion(record){
 const version=record?.reflectionSubmittedAt?record.finalSaveVersion:record?.inquirySaveVersion;
 return Number.isSafeInteger(version)&&version>0?version:record?.version??0;
}
