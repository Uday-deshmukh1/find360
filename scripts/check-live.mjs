import { readFileSync } from 'node:fs';
const config=readFileSync(new URL('../frontend/assets/js/supabase-config.js',import.meta.url),'utf8');
const url=config.match(/SUPABASE_URL\s*=\s*["']([^"']+)/)[1];
const key=config.match(/SUPABASE_ANON_KEY\s*=\s*["']([^"']+)/)[1];
for(const path of ['/auth/v1/settings','/rest/v1/properties?select=id&limit=1']) {
 try {
  const response=await fetch(url+path,{headers:{apikey:key},signal:AbortSignal.timeout(15000)});
  console.log(path+': HTTP '+response.status);
  if(!response.ok)process.exitCode=1;
 }catch(error){console.error(path+': '+(error.cause?.code || error.message));process.exitCode=1;}
}
