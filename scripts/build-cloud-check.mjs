import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),file=new URL('cloud-check.html',root);
const source=await readFile(new URL('google-apps-script/VL4_Check.gs',root));
const sha=createHash('sha256').update(source).digest('hex');
const html=await readFile(file,'utf8');
if(!/data-code-sha256="(?:[a-f0-9]{64}|BUILD_REQUIRED)"/.test(html))throw Error('Missing diagnostic checksum placeholder');
await writeFile(file,html.replace(/data-code-sha256="(?:[a-f0-9]{64}|BUILD_REQUIRED)"/,`data-code-sha256="${sha}"`));
console.log('Built read-only cloud check with verified source checksum.');
