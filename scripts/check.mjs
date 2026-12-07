import { readdirSync,readFileSync,existsSync,statSync } from 'node:fs';
import { resolve,dirname,extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../frontend');
function walk(dir) {return readdirSync(dir,{withFileTypes:true}).flatMap(e=>statSync(resolve(dir,e.name)).isDirectory()?walk(resolve(dir,e.name)):[resolve(dir,e.name)]);}
let count=0;
function reference(value,file) {
 value=value.split(/[?#]/)[0];
 if(!value || /^(https?:|data:|mailto:|tel:|javascript:|\/\/)/.test(value) || value.includes('${')) return;
 const target=value.startsWith('/')?resolve(root,'.'+value):resolve(dirname(file),value);
 if(!existsSync(target)) throw Error('Missing reference '+value+' in '+file);
}
for(const file of walk(root)) {
 const ext=extname(file);
 if(ext==='.js') {new vm.Script(readFileSync(file,'utf8'),{filename:file});count++;}
 if(ext==='.html') {
  const text=readFileSync(file,'utf8');
  for(const m of text.matchAll(/(?:src|href)=["']([^"']*)["']/g))reference(m[1],file);
  for(const m of text.matchAll(/url\(['"]?([^)'"]+)['"]?\)/g))reference(m[1],file);
 }
 if(ext==='.css')for(const m of readFileSync(file,'utf8').matchAll(/url\(['"]?([^)'"]+)['"]?\)/g))reference(m[1],file);
}
const manifest=JSON.parse(readFileSync(resolve(root,'manifest.json'),'utf8'));
reference(manifest.start_url,resolve(root,'manifest.json'));
for(const icon of manifest.icons)reference(icon.src,resolve(root,'manifest.json'));
console.log('Validated '+count+' JavaScript files, HTML/CSS asset references and manifest.');
