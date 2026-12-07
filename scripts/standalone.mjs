import {readFile,readdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const {build}=require(process.env.RAJAGALA_ESBUILD||'esbuild');
const root=fileURLToPath(new URL('../',import.meta.url));
const output=resolve(process.argv[2]||'Rajagala_Play_V3_Standalone.html');
const assetRoot=resolve(root,'assets');
const mime={svg:'image/svg+xml',png:'image/png',webp:'image/webp',woff2:'font/woff2'};
const assets={};
for(const item of await readdir(assetRoot,{recursive:true,withFileTypes:true})){
  if(!item.isFile())continue;
  const kind=mime[item.name.split('.').at(-1)];
  if(!kind)continue;
  const path=resolve(item.parentPath,item.name);
  const key=path.slice(assetRoot.length+1).replaceAll('\\','/');
  assets[key]='data:'+kind+';base64,'+(await readFile(path)).toString('base64');
}
const bundle=await build({absWorkingDir:root,entryPoints:['js/app.js'],bundle:true,format:'iife',minify:true,target:'es2023',
  define:{__RAJAGALA_STANDALONE__:JSON.stringify(assets)},write:false,legalComments:'inline'});
const svg=documentSafe(await readFile(resolve(root,'assets/vendor/qrcode.js'),'utf8'));
const css=(await Promise.all(['main','games'].map(file=>readFile(resolve(root,'css',file+'.css'),'utf8')))).join('\n')
  .replace(/url\(\.\.\/assets\/([^)]*)\)/g,(_match,file)=>'url("'+assets[file]+'")');
const legal=(await Promise.all(['fonts/Cinzel-OFL.txt','fonts/DM-Sans-OFL.txt','fonts/Noto-Sans-Brahmi-OFL.txt','fonts/Noto-Sans-Sinhala-OFL.txt','vendor/qrcode-LICENSE'].map(f=>readFile(resolve(assetRoot,f),'utf8')))).join('\n\n');
const html=(await readFile(resolve(root,'scripts/index.template.html'),'utf8'))
  .replace(/\s*<link rel="manifest"[^>]*>/,'').replace(/\s*<link rel="stylesheet"[^>]*>/g,'')
  .replaceAll('./assets/icons/crest.svg',assets['icons/crest.svg'])
  .replaceAll('./assets/icons/icon-192.png',assets['icons/icon-192.png'])
  .replace('</head>',()=>'<style>'+css+'</style></head>')
  .replace('<script type="module" src="./js/app.js"></script>',()=>'<script>'+svg+'</script><script>'+documentSafe(bundle.outputFiles[0].text)+'</script>')
  .replace('</body>',()=>'<script type="text/plain" id="asset-licenses">'+documentSafe(legal)+'</script></body>');
await writeFile(output,html);
console.log(output+' · '+Buffer.byteLength(html)+' bytes');
function documentSafe(text){return text.replace(/<\/script/gi,'<\\/script');}
