import { cpSync, mkdirSync, rmSync, readdirSync, lstatSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=resolve(root,'frontend'), output=resolve(root,'dist');
function verify(dir) { for (const entry of readdirSync(dir)) { const p=resolve(dir,entry); if(lstatSync(p).isSymbolicLink()) throw Error('Symlinks are not deployable: '+p); if(lstatSync(p).isDirectory())verify(p); } }
verify(source);
if (output!==resolve(root,'dist')) throw Error('Invalid build destination');
rmSync(output,{recursive:true,force:true}); mkdirSync(output);
cpSync(source,output,{recursive:true});
console.log('Built frontend into dist/ (public files only).');
