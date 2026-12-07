import http from 'node:http';
import { createReadStream, existsSync, statSync, realpathSync } from 'node:fs';
import { extname, resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
export function createServer(root = resolve(project, 'frontend')) {
 root = realpathSync(root);
 return http.createServer((req,res)=>{
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405,{Allow:'GET, HEAD'}).end(); return; }
  let pathname;
  try { pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }
  if (pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').some(s=>s.startsWith('.'))) { res.writeHead(403).end('Forbidden'); return; }
  if (pathname.endsWith('/')) pathname+='index.html';
  const file=resolve(root,'.'+pathname);
  if (!file.startsWith(root+sep)) { res.writeHead(403).end('Forbidden'); return; }
  if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end('Not found'); return; }
  if (!realpathSync(file).startsWith(root+sep)) { res.writeHead(403).end('Forbidden'); return; }
  res.writeHead(200,{'Content-Type':mime[extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});
  if (req.method==='HEAD') { res.end(); return; }
  createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 });
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const root=resolve(project,process.env.SERVE_DIST==='1'?'dist':'frontend');
 const port=Number(process.env.PORT||3000), host=process.env.HOST||'127.0.0.1';
 createServer(root).listen(port,host,()=>console.log('Find360 preview at http://'+host+':'+port));
}
