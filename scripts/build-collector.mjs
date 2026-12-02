import {COLLECTOR_REVISION} from '../collector-version.js';
import {readFile,writeFile} from 'node:fs/promises';
import {scoreColumnsFor} from '../rubric.js';
const policy=(await readFile(new URL('../reflection-policy.js',import.meta.url),'utf8')).replaceAll('export function','function');
const saveErrorsTemplate=await readFile(new URL('../google-apps-script/save-errors.gs',import.meta.url),'utf8');
const rpc=await readFile(new URL('../google-apps-script/collector-rpc.gs',import.meta.url),'utf8');
const service=await readFile(new URL('../google-apps-script/reflection-service.gs',import.meta.url),'utf8');
const baseSources=await Promise.all(['Code.gs','VL4-collector-single-file.gs'].map(async file=>(await readFile(new URL('../google-apps-script/'+file,import.meta.url),'utf8')).split('// BEGIN GENERATED COLLECTOR RPC')[0].split('// BEGIN GENERATED SAVE ERRORS')[0].split('// BEGIN GENERATED REFLECTION SERVICE')[0]));
const known=[...new Set([...baseSources,policy,service,rpc].flatMap(source=>[...source.matchAll(/\bError\(\s*['"]([A-Z][A-Z0-9_]{4,79})['"]/g)].map(match=>match[1])))].sort();
known.push('RPC_RESPONSE_INVALID');
const saveErrors=saveErrorsTemplate.replace('/* GENERATED_KNOWN_CODES */ []',JSON.stringify(known));
const specs=Object.fromEntries([1,2,3,4].map(version=>[version,Object.fromEntries(scoreColumnsFor({analysisVersion:version===1?1:2,rubricVersion:version}).filter(c=>c.manual).map(c=>[c.id,c.max]))]));
for(const file of ['Code.gs','VL4-collector-single-file.gs']){const url=new URL('../google-apps-script/'+file,import.meta.url);let base=(await readFile(url,'utf8')).split('// BEGIN GENERATED COLLECTOR RPC')[0].split('// BEGIN GENERATED SAVE ERRORS')[0].split('// BEGIN GENERATED REFLECTION SERVICE')[0].trimEnd();base=base.replace(/^const VL4_COLLECTOR_REVISION = .*;\n/m,'').replace("const VL4_MODULE = 'VL_BIO_ANTIBIOTICS';","const VL4_MODULE = 'VL_BIO_ANTIBIOTICS';\nconst VL4_COLLECTOR_REVISION = "+JSON.stringify(COLLECTOR_REVISION)+";");await writeFile(url,base+'\n\n// BEGIN GENERATED COLLECTOR RPC\n'+rpc+'\n// BEGIN GENERATED SAVE ERRORS\n'+saveErrors+'\n// BEGIN GENERATED REFLECTION SERVICE\nconst VL4_MANUAL_SPECS='+JSON.stringify(specs)+';\n'+policy+'\n'+service);}
console.log('Built both VL4 collectors from the shared reflection policy and service.');
