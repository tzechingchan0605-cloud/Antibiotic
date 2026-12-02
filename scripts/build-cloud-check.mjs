import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
for(const [page,sourcePath] of [['cloud-check.html','google-apps-script/VL4_Check.gs'],['cloud-collector-update.html','google-apps-script/VL4-collector-single-file.gs']]){
 const file=new URL(page,root),source=await readFile(new URL(sourcePath,root));
 const sha=createHash('sha256').update(source).digest('hex'),html=await readFile(file,'utf8');
 if(!/data-code-sha256="(?:[a-f0-9]{64}|BUILD_REQUIRED)"/.test(html))throw Error('Missing source checksum placeholder');
 await writeFile(file,html.replace(/data-code-sha256="(?:[a-f0-9]{64}|BUILD_REQUIRED)"/,`data-code-sha256="${sha}"`));
}
console.log('Built read-only check and full collector update pages with verified source checksums.');
