import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url));
const args=process.argv.slice(2);
const port=Number(process.env.PORT||args.find(arg=>/^\d+$/.test(arg))||4173);
const prefix=process.env.RAJAGALA_PREFIX||'';
const mime={'.mjs':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(prefix&&!pathname.startsWith(prefix))throw new Error('Unexpected preview path');
    const relative=pathname.slice(prefix.length).replace(/^\/+/, '').replace(/\/$/,'/index.html') || 'index.html';
    const path=resolve(root,relative);
    if(!path.startsWith(resolve(root)+sep))throw new Error('Outside preview');
    const info=await stat(path);if(!info.isFile())throw new Error('Expected a file');
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-cache','Content-Length':info.size});
    if(req.method==='HEAD')res.end();else createReadStream(path).pipe(res);
  }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('File not found');}
}).listen(port,'0.0.0.0',()=>console.log('Rajagala Play preview: http://localhost:'+port+prefix+'/'));
