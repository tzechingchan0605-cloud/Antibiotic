import {readFile,writeFile} from 'node:fs/promises';
import {scoreColumnsFor} from '../rubric.js';
const policy=(await readFile(new URL('../reflection-policy.js',import.meta.url),'utf8')).replaceAll('export function','function');
const service=await readFile(new URL('../google-apps-script/reflection-service.gs',import.meta.url),'utf8');
const specs=Object.fromEntries([1,2,3,4].map(version=>[version,Object.fromEntries(scoreColumnsFor({analysisVersion:version===1?1:2,rubricVersion:version}).filter(c=>c.manual).map(c=>[c.id,c.max]))]));
for(const file of ['Code.gs','VL4-collector-single-file.gs']){const url=new URL('../google-apps-script/'+file,import.meta.url);const base=(await readFile(url,'utf8')).split('// BEGIN GENERATED REFLECTION SERVICE')[0].trimEnd();await writeFile(url,base+'\n\n// BEGIN GENERATED REFLECTION SERVICE\nconst VL4_MANUAL_SPECS='+JSON.stringify(specs)+';\n'+policy+'\n'+service);}
console.log('Built both VL4 collectors from the shared reflection policy and service.');
