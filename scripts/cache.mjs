import {createHash} from 'node:crypto';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const files=['index.html','manifest.webmanifest'];
for(const dir of ['assets','css','data','games','js']){
  const entries=await readdir(resolve(root,dir),{recursive:true,withFileTypes:true});
  for(const item of entries)if(item.isFile()&&!/\.(txt|md)$|LICENSE$/.test(item.name)){
    files.push(resolve(item.parentPath,item.name).slice(root.length).replaceAll('\\','/'));
  }
}
files.sort();
const hash=createHash('sha256');
for(const file of files)hash.update(file).update(await readFile(resolve(root,file)));
const version=hash.digest('hex').slice(0,12);
const template=await readFile(new URL('./sw.template',import.meta.url),'utf8');
await writeFile(resolve(root,'sw.js'),template.replace('__VERSION__',version).replace('__FILES__',JSON.stringify(files,null,2)));
console.log(files.length+' cached resources · '+version);
