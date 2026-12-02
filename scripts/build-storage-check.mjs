import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),file=new URL('cloud-storage-check.html',root);
const bytes=await readFile(new URL('google-apps-script/VL4_StorageCheck.gs',root));
const digest=createHash('sha256').update(bytes).digest('hex'),html=await readFile(file,'utf8');
if(!/data-code-sha256="(?:[a-f0-9]{64}|BUILD_REQUIRED)"/.test(html))throw Error('Missing checksum placeholder');
await writeFile(file,html.replace(/data-code-sha256="(?:[a-f0-9]{64}|BUILD_REQUIRED)"/,`data-code-sha256="${digest}"`));
console.log('Pinned the standalone owner storage diagnostic; student sources are unchanged.');
